import { Award } from 'lucide-react';
import type { CampusEvent, EventRegistration } from '../../types';
import { prettyDate, prettyDateTime } from '../../utils/date';

/** On-screen demo certificate. Real PDF generation, signatures and verification need a backend. */
export function CertificateView({ event, reg }: { event: CampusEvent; reg: EventRegistration }) {
  return (
    <div>
      <div className="rounded-lg border-4 border-double border-navy p-6 text-center">
        <Award className="mx-auto mb-2 h-10 w-10 text-teal" />
        <p className="text-xs uppercase tracking-widest text-slate-500">Certificate of Participation</p>
        <p className="mt-4 text-sm">This is to certify that</p>
        <p className="my-2 text-2xl font-semibold text-navy">{reg.name}</p>
        <p className="text-sm">
          participated in <strong>{event.title}</strong> organised by the Department of {event.department} on {prettyDate(event.date)}
          {reg.teamName ? ` as a member of team “${reg.teamName}”` : ''}.
        </p>
        <p className="mt-5 text-xs text-slate-500">
          Certificate ID: <span className="font-mono">{reg.certificateId}</span>
          {reg.certificateIssuedAt && <> · Issued {prettyDateTime(reg.certificateIssuedAt)}</>}
        </p>
      </div>
      <p className="mt-3 text-xs text-warning">Demo certificate record. It has no signature or verification, and PDF download needs backend support.</p>
    </div>
  );
}
