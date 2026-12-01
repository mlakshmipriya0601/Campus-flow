import { useCallback, useEffect, useState } from 'react';
import type { Collection } from '../services/collection';

/** Loads a collection and refreshes automatically whenever any component changes it. */
export function useCollection<T extends { id: string }>(api: Collection<T>) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setItems(await api.list());
    setLoading(false);
  }, [api]);

  useEffect(() => {
    refresh();
    const handler = (e: Event) => {
      if ((e as CustomEvent).detail === api.name) refresh();
    };
    window.addEventListener('cf:change', handler);
    return () => window.removeEventListener('cf:change', handler);
  }, [api, refresh]);

  return { items, loading, refresh };
}
