import type { Settings } from '../types';

const KEY = 'campusflow:settings';
const DEFAULTS: Settings = { campusName: 'CampusFlow Demo Campus', lateAfterTime: '09:00', repeatThreshold: 3 };

/** Future: GET/PUT /api/settings */
export const settingsApi = {
  get(): Settings {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
    } catch {
      /* use defaults */
    }
    return DEFAULTS;
  },
  save(s: Settings) {
    localStorage.setItem(KEY, JSON.stringify(s));
    window.dispatchEvent(new Event('cf:settings'));
  },
};
