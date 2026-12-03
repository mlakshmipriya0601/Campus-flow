import { useState, type FormEvent } from 'react';
import { useToast } from '../context/ToastContext';
import { useSettings } from '../hooks/useSettings';
import { settingsApi } from '../services/settings';
import { resetDemoData } from '../services/collection';
import { Button, Card, CardHeader, DemoNote, Field, PageHeader, inputCls } from '../components/ui/ui';
import { ConfirmDialog } from '../components/ui/Modal';

export default function SettingsPage() {
  const toast = useToast();
  const current = useSettings();
  const [f, setF] = useState({ campusName: current.campusName, lateAfterTime: current.lateAfterTime, repeatThreshold: String(current.repeatThreshold) });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmReset, setConfirmReset] = useState(false);

  const save = (ev: FormEvent) => {
    ev.preventDefault();
    const e: Record<string, string> = {};
    if (f.campusName.trim().length < 3) e.campusName = 'Enter the campus name';
    if (!f.lateAfterTime) e.lateAfterTime = 'Select the cut-off time';
    const n = Number(f.repeatThreshold);
    if (!Number.isInteger(n) || n < 2 || n > 20) e.repeatThreshold = 'Enter a whole number between 2 and 20';
    setErrors(e);
    if (Object.keys(e).length) return;
    settingsApi.save({ campusName: f.campusName.trim(), lateAfterTime: f.lateAfterTime, repeatThreshold: n });
    toast.success('Settings saved');
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Campus-wide settings (Super Admin)" />
      <DemoNote>Settings are stored in this browser only. A Python backend would store them centrally.</DemoNote>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Campus settings" />
          <form onSubmit={save} className="space-y-4 p-4" noValidate>
            <Field label="Campus name" error={errors.campusName}><input className={inputCls} value={f.campusName} onChange={(e) => setF({ ...f, campusName: e.target.value })} /></Field>
            <Field label="Late arrival cut-off time" error={errors.lateAfterTime} hint="Arrivals after this time are recorded as late"><input type="time" className={inputCls} value={f.lateAfterTime} onChange={(e) => setF({ ...f, lateAfterTime: e.target.value })} /></Field>
            <Field label="Repeat latecomer threshold" error={errors.repeatThreshold} hint="Late arrivals needed to be flagged as a repeat latecomer"><input type="number" className={inputCls} value={f.repeatThreshold} onChange={(e) => setF({ ...f, repeatThreshold: e.target.value })} /></Field>
            <Button type="submit" variant="accent">Save settings</Button>
          </form>
        </Card>
        <Card>
          <CardHeader title="Demo data" />
          <div className="space-y-3 p-4 text-sm">
            <p>Restore all demo records, users and settings to their original state and sign out. Use this if the demo data gets messy.</p>
            <Button variant="danger" onClick={() => setConfirmReset(true)}>Reset demo data</Button>
          </div>
        </Card>
      </div>
      {confirmReset && (
        <ConfirmDialog
          danger
          title="Reset demo data?"
          message="All changes you made in this browser will be lost and demo data will be restored."
          confirmLabel="Reset"
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => { resetDemoData(); window.location.href = '/login'; }}
        />
      )}
    </>
  );
}
