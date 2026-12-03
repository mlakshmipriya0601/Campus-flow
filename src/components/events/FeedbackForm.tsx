import { useState, type FormEvent } from 'react';
import { Star } from 'lucide-react';
import { Button, Field, inputCls } from '../ui/ui';

interface Props {
  onSubmit: (rating: number, comment: string) => Promise<void>;
  onCancel: () => void;
}

export function FeedbackForm({ onSubmit, onCancel }: Props) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (rating < 1) { setError('Select a rating from 1 to 5'); return; }
    setError('');
    setSaving(true);
    try {
      await onSubmit(rating, comment);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <p className="mb-1 text-sm font-medium">Rating</p>
        <div className="flex gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)}>
              <Star className={`h-7 w-7 ${n <= rating ? 'fill-warning text-warning' : 'text-slate-300'}`} />
            </button>
          ))}
        </div>
        {error && <p className="mt-1 text-xs text-danger">{error}</p>}
      </div>
      <Field label="Comments (optional)">
        <textarea className={inputCls} rows={3} value={comment} onChange={(e) => setComment(e.target.value)} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="accent" disabled={saving}>Submit feedback</Button>
      </div>
    </form>
  );
}
