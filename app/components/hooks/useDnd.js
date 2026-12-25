import { useEffect, useState } from 'react';
import { getOcearoCoreDnd, setOcearoCoreDnd, isOcearoCoreEnabled } from '../utils/OcearoCoreUtils';

// Do-not-disturb cycle: normal -> safety announcements only -> full silence
const DND_MODES = ['off', 'safety', 'all'];

/** Do not disturb of ocearo-core's voice: [mode, go to the next one] */
const useDnd = () => {
  const [dndMode, setDndMode] = useState('off');

  // Sync DND state with ocearo-core (it can also be toggled via API, e.g. auto cinema mode)
  useEffect(() => {
    if (!isOcearoCoreEnabled()) return undefined;
    let cancelled = false;
    const refresh = async () => {
      try {
        const status = await getOcearoCoreDnd();
        if (!cancelled && status?.mode) setDndMode(status.mode);
      } catch (_) {
        // ocearo-core unreachable: keep last known state
      }
    };
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const cycleDnd = async () => {
    const next = DND_MODES[(DND_MODES.indexOf(dndMode) + 1) % DND_MODES.length];
    setDndMode(next);
    try {
      await setOcearoCoreDnd(next);
    } catch (error) {
      console.warn('Failed to set DND mode:', error);
      setDndMode(dndMode);
    }
  };

  return [dndMode, cycleDnd];
};

export default useDnd;
