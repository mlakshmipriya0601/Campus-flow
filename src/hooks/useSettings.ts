import { useEffect, useState } from 'react';
import { settingsApi } from '../services/settings';

export function useSettings() {
  const [settings, setSettings] = useState(settingsApi.get());
  useEffect(() => {
    const h = () => setSettings(settingsApi.get());
    window.addEventListener('cf:settings', h);
    return () => window.removeEventListener('cf:settings', h);
  }, []);
  return settings;
}
