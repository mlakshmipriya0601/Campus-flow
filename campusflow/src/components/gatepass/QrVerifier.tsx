import { useEffect, useState, type FormEvent } from 'react';
import { LogIn, LogOut, ScanLine } from 'lucide-react';
import type { GatePass } from '../../types';
import { evaluatePass, fmtLocal } from '../../utils/gatePass';
import { Button, Card, CardHeader, DemoNote, Field, inputCls } from '../ui/ui';
import { ResultBadge } from './ResultBadge';

export interface Lookup {
  code: string;
  passId?: string;
}

interface Props {
  passes: GatePass[];
  lookup: Lookup | null;
  onLookup: (code: string) => Promise<void>;
  onExit: (pass: GatePass) => Promise<void>;
  onReturn: (pass: GatePass) => Promise<void>;
}

const BORDER = {
  valid: 'border-success/40 bg-success/5',
  invalid: 'border-danger/40 bg-danger/5',
  expired: 'border-warning/40 bg-warning/5',
  used: 'border-slate-300 bg-slate-50',
} as const;

/** Demo QR verification. Camera scanning is not available: the code is typed or pasted. */
export function QrVerifier({ passes, lookup, onLookup, onExit, onReturn }: Props) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // When a row in the list loads a pass into the verifier, mirror its code in the input.
  useEffect(() => {
    if (lookup) setCode(lookup.code);
  }, [lookup]);

  const pass = lookup?.passId ? passes.find((p) => p.id === lookup.passId) : undefined;
  const evaluation = lookup ? evaluatePass(pass) : null;

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (code.trim().length < 3) { setError('Enter the pass code shown under the QR code (for example CF-GP-0001)'); return; }
    setError('');
    setBusy(true);
    try {
      await onLookup(code);
    } finally {
      setBusy(false);
    }
  };

  const act = async (fn: (p: GatePass) => Promise<void>) => {
    if (!pass) return;
    setBusy(true);
    try {
      await fn(pass);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader title="QR verification (demo)" />
      <div className="space-y-4 p-4">
        <DemoNote>
          Demo only: this checks the code against records stored in this browser. Camera scanning needs device integration, so type or paste the code instead. It is not real-world security verification.
        </DemoNote>
        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row sm:items-end" noValidate>
          <div className="flex-1">
            <Field label="Pass code" error={error}>
              <input className={inputCls} placeholder="CF-GP-0001" value={code} onChange={(e) => setCode(e.target.value)} />
            </Field>
          </div>
          <Button type="submit" variant="accent" icon={ScanLine} disabled={busy}>Verify pass</Button>
        </form>

        {lookup && evaluation && (
          <div className={`rounded-md border p-4 ${BORDER[evaluation.result]}`} role="status">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-sm font-semibold">{lookup.code}</p>
              <ResultBadge result={evaluation.result} />
            </div>
            <p className="mt-1 text-sm">{evaluation.message}</p>

            {pass && (
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                <div><dt className="text-xs text-slate-500">Student</dt><dd>{pass.studentName}</dd></div>
                <div><dt className="text-xs text-slate-500">Student ID</dt><dd>{pass.rollNo}</dd></div>
                <div><dt className="text-xs text-slate-500">Allowed window</dt><dd>{fmtLocal(pass.expectedExit)} – {fmtLocal(pass.expectedReturn)}</dd></div>
                <div><dt className="text-xs text-slate-500">Reason</dt><dd>{pass.reason}</dd></div>
              </dl>
            )}

            {pass && evaluation.next === 'exit' && (
              <Button className="mt-3" variant="primary" icon={LogOut} disabled={busy} onClick={() => act(onExit)}>Record exit</Button>
            )}
            {pass && evaluation.next === 'return' && (
              <Button className="mt-3" variant="primary" icon={LogIn} disabled={busy} onClick={() => act(onReturn)}>Record return</Button>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
