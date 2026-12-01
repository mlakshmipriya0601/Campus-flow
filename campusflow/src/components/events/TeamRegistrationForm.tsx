import { useState, type FormEvent } from 'react';
import type { User } from '../../types';
import { TEAM_MAX, TEAM_MIN } from '../../utils/events';
import { Button, Field, inputCls } from '../ui/ui';

interface Props {
  lead: User;
  candidates: User[]; // students not yet registered for this event
  onSubmit: (teamName: string, memberIds: string[]) => Promise<void>;
  onCancel: () => void;
}

export function TeamRegistrationForm({ lead, candidates, onSubmit, onCancel }: Props) {
  const [name, setName] = useState('');
  const [members, setMembers] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const toggle = (id: string) => setMembers((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (name.trim().length < 2) { setError('Enter a team name (at least 2 characters)'); return; }
    const size = members.length + 1;
    if (size < TEAM_MIN || size > TEAM_MAX) { setError(`A team needs ${TEAM_MIN} to ${TEAM_MAX} members including you`); return; }
    setError('');
    setSaving(true);
    try {
      await onSubmit(name.trim(), members);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Team name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <div>
        <p className="mb-1 text-sm font-medium">Team members <span className="font-normal text-slate-500">({members.length + 1} of {TEAM_MAX} including you)</span></p>
        <p className="mb-2 text-xs text-slate-500">You ({lead.name}) are the team leader. Members are added directly in this demo; a backend would send them an invitation to accept.</p>
        <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border border-line p-2 text-sm">
          {candidates.length === 0 && <p className="p-2 text-slate-500">No other students are available to add.</p>}
          {candidates.map((c) => (
            <label key={c.id} className="flex items-center gap-2 rounded px-2 py-1 hover:bg-slate-50">
              <input type="checkbox" checked={members.includes(c.id)} disabled={!members.includes(c.id) && members.length + 1 >= TEAM_MAX} onChange={() => toggle(c.id)} />
              {c.name} <span className="text-xs text-slate-500">{c.studentId} · {c.department}</span>
            </label>
          ))}
        </div>
      </div>
      {error && <p className="text-xs text-danger" role="alert">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="accent" disabled={saving}>Register team</Button>
      </div>
    </form>
  );
}
