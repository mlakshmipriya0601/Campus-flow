import { useEffect, useState, type FormEvent } from 'react';
import { MapPin, ShieldAlert } from 'lucide-react';
import { distanceMetres } from '../../utils/geo';
import { Badge, Button, Card, CardHeader, DemoNote, Field, inputCls } from '../ui/ui';

type Permission = 'unknown' | 'prompt' | 'granted' | 'denied' | 'unsupported';
type Reading = { lat: number; lon: number; accuracy: number; at: Date };

const KEY = 'campusflow:geofence'; // demo only: stored in this browser, not on any server
interface Fence { lat: number; lon: number; radius: number }

const loadFence = (): Fence | null => {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Fence) : null;
  } catch {
    return null;
  }
};

const PERM_TONE = { unknown: 'neutral', prompt: 'warning', granted: 'success', denied: 'danger', unsupported: 'danger' } as const;
const PERM_LABEL = {
  unknown: 'Not requested', prompt: 'Not yet asked', granted: 'Granted', denied: 'Denied', unsupported: 'Not supported',
} as const;

/**
 * Demo geo-fencing interface.
 * - Location is requested ONLY when the user presses the button, once per press (getCurrentPosition, never watchPosition).
 * - No campus boundary is configured by default. The user may type test coordinates; those are NOT an official boundary.
 * - Readings are kept in component state only and are never stored or sent anywhere.
 */
export function GeoFencePanel() {
  const [permission, setPermission] = useState<Permission>('unknown');
  const [reading, setReading] = useState<Reading | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [fence, setFence] = useState<Fence | null>(loadFence);
  const [form, setForm] = useState({ lat: '', lon: '', radius: '300' });
  const [formError, setFormError] = useState('');

  // Reading the permission state does not prompt the user.
  useEffect(() => {
    if (!('geolocation' in navigator)) { setPermission('unsupported'); return; }
    let status: PermissionStatus | undefined;
    const sync = () => status && setPermission(status.state as Permission);
    navigator.permissions?.query({ name: 'geolocation' as PermissionName }).then((s) => {
      status = s;
      sync();
      s.onchange = sync;
    }).catch(() => { /* permission query not supported: stay on "unknown" */ });
    return () => { if (status) status.onchange = null; };
  }, []);

  const requestLocation = () => {
    if (!('geolocation' in navigator)) {
      setPermission('unsupported');
      setMessage('This browser does not support location services.');
      return;
    }
    setBusy(true);
    setMessage('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPermission('granted');
        setReading({ lat: pos.coords.latitude, lon: pos.coords.longitude, accuracy: pos.coords.accuracy, at: new Date() });
        setBusy(false);
      },
      (err) => {
        setBusy(false);
        setReading(null);
        if (err.code === err.PERMISSION_DENIED) {
          setPermission('denied');
          setMessage('Location permission was denied. Allow location for this site in your browser settings, then try again.');
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setMessage('Your location is unavailable right now (no GPS or network position). Try again later.');
        } else {
          setMessage('Finding your location took too long. Try again.');
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 0 },
    );
  };

  const saveFence = (ev: FormEvent) => {
    ev.preventDefault();
    const lat = Number(form.lat), lon = Number(form.lon), radius = Number(form.radius);
    if (form.lat === '' || form.lon === '' || !Number.isFinite(lat) || lat < -90 || lat > 90) { setFormError('Latitude must be between -90 and 90.'); return; }
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) { setFormError('Longitude must be between -180 and 180.'); return; }
    if (!Number.isFinite(radius) || radius < 20 || radius > 5000) { setFormError('Radius must be between 20 and 5000 metres.'); return; }
    const next = { lat, lon, radius };
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage unavailable: keep in memory */ }
    setFence(next);
    setFormError('');
  };

  const clearFence = () => {
    try { localStorage.removeItem(KEY); } catch { /* ignore */ }
    setFence(null);
  };

  const distance = reading && fence ? distanceMetres(reading.lat, reading.lon, fence.lat, fence.lon) : null;

  return (
    <Card>
      <CardHeader title="Campus geo-fencing (demo)" action={<Badge tone={PERM_TONE[permission]}>Location: {PERM_LABEL[permission]}</Badge>} />
      <div className="space-y-4 p-4 text-sm">
        <DemoNote>
          Demo functionality. No real campus boundary is configured and your position is not tracked. Real geo-fencing needs an administrator-defined campus boundary and backend or device integration. Nothing here is used to approve or block a gate pass.
        </DemoNote>

        <div>
          <p className="mb-2 text-slate-600">
            Your browser asks for permission only when you press the button. Location is read once per press, kept on this screen only, and never sent or saved.
          </p>
          <Button variant="outline" icon={MapPin} disabled={busy || permission === 'unsupported'} onClick={requestLocation}>
            {busy ? 'Finding location…' : 'Check my location once'}
          </Button>
        </div>

        {message && (
          <div className="flex gap-2 rounded-md border border-danger/30 bg-danger/5 p-3 text-danger" role="alert">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" /> <span>{message}</span>
          </div>
        )}

        {reading && (
          <div className="rounded-md bg-slate-50 p-3">
            <p className="font-medium">Browser reading at {reading.at.toLocaleTimeString()}</p>
            <p className="text-slate-600">Latitude {reading.lat.toFixed(5)}, longitude {reading.lon.toFixed(5)} (accuracy about {Math.round(reading.accuracy)} m)</p>
            {fence && distance !== null ? (
              <p className="mt-1">
                {distance <= fence.radius ? 'Inside' : 'Outside'} the test area you entered ({Math.round(distance)} m from its centre, radius {fence.radius} m).
                <span className="text-slate-500"> This is a demo comparison with your own test values, not a campus boundary.</span>
              </p>
            ) : (
              <p className="mt-1 text-slate-500">No campus boundary is configured, so no inside/outside result is shown.</p>
            )}
          </div>
        )}

        <div className="border-t border-line pt-4">
          <p className="mb-2 font-medium text-navy">Optional: test area for this demo</p>
          <form onSubmit={saveFence} className="grid gap-3 sm:grid-cols-4 sm:items-end" noValidate>
            <Field label="Latitude"><input className={inputCls} inputMode="decimal" value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} /></Field>
            <Field label="Longitude"><input className={inputCls} inputMode="decimal" value={form.lon} onChange={(e) => setForm({ ...form, lon: e.target.value })} /></Field>
            <Field label="Radius (m)"><input className={inputCls} inputMode="numeric" value={form.radius} onChange={(e) => setForm({ ...form, radius: e.target.value })} /></Field>
            <Button type="submit" variant="accent">Save test area</Button>
          </form>
          {formError && <p className="mt-1 text-xs text-danger">{formError}</p>}
          {fence && (
            <p className="mt-2 text-xs text-slate-500">
              Test area saved in this browser: {fence.lat}, {fence.lon}, {fence.radius} m.{' '}
              <button className="font-medium text-teal" onClick={clearFence}>Remove</button>
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
