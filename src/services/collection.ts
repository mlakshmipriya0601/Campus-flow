/**
 * Generic collection service backed by localStorage (DEMO ONLY).
 *
 * Every method returns a Promise on purpose: when the Python backend exists, only the body of
 * these functions has to change (e.g. fetch(`${API_BASE_URL}/${name}`)). Pages and hooks stay as they are.
 */
const NAMESPACE = 'campusflow:v1:';
export const SESSION_KEY = 'campusflow:session';

export interface Collection<T extends { id: string }> {
  name: string;
  list(): Promise<T[]>;
  get(id: string): Promise<T | undefined>;
  create(data: Omit<T, 'id'>): Promise<T>;
  update(id: string, patch: Partial<T>): Promise<T>;
  remove(id: string): Promise<void>;
}

export const newId = (prefix = 'id') => `${prefix}_${Math.random().toString(36).slice(2, 9)}`;

const emit = (name: string) => window.dispatchEvent(new CustomEvent('cf:change', { detail: name }));

export function createCollection<T extends { id: string }>(name: string, seed: () => T[]): Collection<T> {
  const key = NAMESPACE + name;

  const write = (items: T[], notify = true) => {
    localStorage.setItem(key, JSON.stringify(items));
    if (notify) emit(name);
  };

  const read = (): T[] => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as T[];
    } catch {
      /* fall through to seed data */
    }
    const initial = seed();
    write(initial, false);
    return initial;
  };

  return {
    name,
    list: () => Promise.resolve(read()),
    get: (id) => Promise.resolve(read().find((i) => i.id === id)),
    create: async (data) => {
      const item = { ...data, id: newId(name.slice(0, 3)) } as unknown as T;
      write([item, ...read()]);
      return item;
    },
    update: async (id, patch) => {
      const all = read();
      const idx = all.findIndex((i) => i.id === id);
      if (idx < 0) throw new Error('Record not found');
      all[idx] = { ...all[idx], ...patch };
      write(all);
      return all[idx];
    },
    remove: async (id) => {
      write(read().filter((i) => i.id !== id));
    },
  };
}

export function resetDemoData() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith('campusflow:'))
    .forEach((k) => localStorage.removeItem(k));
}
