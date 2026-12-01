import type { VerifyResult } from '../../types';
import { Badge } from '../ui/ui';

const TONE = { valid: 'success', invalid: 'danger', expired: 'warning', used: 'neutral' } as const;

export function ResultBadge({ result }: { result: VerifyResult }) {
  return <Badge tone={TONE[result]}>{result.charAt(0).toUpperCase() + result.slice(1)}</Badge>;
}
