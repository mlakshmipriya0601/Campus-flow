import { useRef, useState, type ChangeEvent } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { MAX_PHOTOS, MAX_PHOTO_BYTES, compressImage, validateImageFile } from '../../utils/image';
import { Button } from '../ui/ui';

interface Props {
  value: string[];
  onChange: (photos: string[]) => void;
}

/** Image selection with preview. Photos are resized and kept in this browser only (nothing is uploaded). */
export function PhotoPicker({ value, onChange }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const pick = async (ev: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from<File>(ev.target.files ?? []);
    ev.target.value = ''; // allow picking the same file again
    if (!files.length) return;
    const problems: string[] = [];
    const room = MAX_PHOTOS - value.length;
    if (files.length > room) problems.push(`Only ${MAX_PHOTOS} photos are allowed. ${room > 0 ? `The first ${room} were used.` : 'Remove one first.'}`);
    setBusy(true);
    const added: string[] = [];
    for (const file of files.slice(0, Math.max(0, room))) {
      const bad = validateImageFile(file);
      if (bad) { problems.push(bad); continue; }
      try {
        added.push(await compressImage(file));
      } catch (e) {
        problems.push((e as Error).message);
      }
    }
    setBusy(false);
    setErrors(problems);
    if (added.length) onChange([...value, ...added]);
  };

  return (
    <div>
      <p className="mb-1 text-sm font-medium">Photos (optional)</p>
      <div className="flex flex-wrap gap-2">
        {value.map((src, i) => (
          <div key={i} className="relative h-20 w-20 overflow-hidden rounded-md border border-line">
            <img src={src} alt={`Complaint photo ${i + 1}`} className="h-full w-full object-cover" />
            <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))}
              className="absolute right-0.5 top-0.5 rounded-full bg-white/90 p-0.5 text-danger shadow">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {value.length < MAX_PHOTOS && (
          <Button type="button" variant="outline" icon={ImagePlus} disabled={busy} onClick={() => input.current?.click()} className="h-20 w-20 flex-col text-xs">
            {busy ? 'Adding…' : 'Add'}
          </Button>
        )}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={pick} aria-label="Choose photos" />
      <p className="mt-1 text-xs text-slate-500">
        Up to {MAX_PHOTOS} photos (JPG, PNG or WebP, max {MAX_PHOTO_BYTES / (1024 * 1024)} MB each). Photos are shrunk and saved in this browser only — they are not uploaded to any server.
      </p>
      {errors.map((e) => <p key={e} className="mt-1 text-xs text-danger" role="alert">{e}</p>)}
    </div>
  );
}
