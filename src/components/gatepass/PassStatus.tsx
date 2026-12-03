import type { GatePass } from '../../types';
import { Badge, StatusBadge } from '../ui/ui';

/** Status badge that also shows "Expired" for approved passes whose return window has ended. */
export function PassStatus({ pass }: { pass: GatePass }) {
  if (pass.status === 'approved' && new Date() > new Date(pass.expectedReturn)) return <Badge tone="warning">Expired</Badge>;
  return <StatusBadge status={pass.status} />;
}
