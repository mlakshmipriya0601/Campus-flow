import { QRCodeSVG } from 'qrcode.react';
import type { GatePass } from '../../types';
import { fmtLocal } from '../../utils/gatePass';
import { StatusBadge } from '../ui/ui';

interface Props {
  pass: GatePass;
  /** Show the QR code (only for the owning student and administrators). */
  showQr: boolean;
}

export function GatePassDetails({ pass, showQr }: Props) {
  const qrActive = pass.status === 'approved' || pass.status === 'exited';
  return (
    <div className="space-y-4 text-sm">
      <div className="flex items-center justify-between">
        <p className="font-mono text-base font-semibold text-navy">{pass.qrCode}</p>
        <StatusBadge status={pass.status} />
      </div>

      <dl className="grid grid-cols-2 gap-3">
        <div><dt className="text-xs text-slate-500">Student</dt><dd>{pass.studentName}</dd></div>
        <div><dt className="text-xs text-slate-500">Student ID</dt><dd>{pass.rollNo}</dd></div>
        <div><dt className="text-xs text-slate-500">Department</dt><dd>{pass.department}</dd></div>
        <div><dt className="text-xs text-slate-500">Requested</dt><dd>{fmtLocal(pass.createdAt)}</dd></div>
        <div className="col-span-2"><dt className="text-xs text-slate-500">Reason</dt><dd>{pass.reason}</dd></div>
        <div><dt className="text-xs text-slate-500">Expected exit</dt><dd>{fmtLocal(pass.expectedExit)}</dd></div>
        <div><dt className="text-xs text-slate-500">Expected return</dt><dd>{fmtLocal(pass.expectedReturn)}</dd></div>
        <div><dt className="text-xs text-slate-500">Actual exit</dt><dd>{fmtLocal(pass.actualExit)}</dd></div>
        <div><dt className="text-xs text-slate-500">Actual return</dt><dd>{fmtLocal(pass.actualReturn)}</dd></div>
      </dl>

      {pass.status === 'rejected' && pass.remarks && (
        <div className="rounded-md border border-danger/30 bg-danger/5 p-3 text-danger">Rejection reason: {pass.remarks}</div>
      )}

      {showQr && qrActive && (
        <div className="flex flex-col items-center gap-2 rounded-md border border-line p-4">
          <QRCodeSVG value={pass.qrCode} size={160} />
          <p className="font-mono text-sm">{pass.qrCode}</p>
          <p className="max-w-xs text-center text-xs text-slate-500">
            Demo QR code. It only contains the pass ID and is checked against data in this browser. It is not secure authentication.
          </p>
        </div>
      )}
      {showQr && pass.status === 'returned' && (
        <p className="rounded-md bg-slate-50 p-3 text-xs text-slate-500">This pass has been used (exit and return recorded), so its QR code is no longer shown.</p>
      )}
    </div>
  );
}
