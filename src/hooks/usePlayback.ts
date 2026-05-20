import { useEffect, useRef } from 'react';
import { useEditorStore } from '../store/editorStore';

/**
 * Drives the playhead forward using rAF when `playing` is true.
 * Must be mounted once at the top of the app.
 */
export function usePlayback() {
  const playing      = useEditorStore((s) => s.playing);
  const currentTime  = useEditorStore((s) => s.currentTime);
  const duration     = useEditorStore((s) => s.settings.duration);
  const setCurrentTime = useEditorStore((s) => s.setCurrentTime);
  const setPlaying   = useEditorStore((s) => s.setPlaying);

  const rafRef  = useRef<number>(0);
  const lastRef = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) {
      lastRef.current = null;
      cancelAnimationFrame(rafRef.current);
      return;
    }

    const tick = (now: number) => {
      if (lastRef.current === null) {
        lastRef.current = now;
      }
      const dt = (now - lastRef.current) / 1000;
      lastRef.current = now;

      const next = currentTime + dt;
      if (next >= duration) {
        setCurrentTime(duration);
        setPlaying(false);
        return;
      }
      setCurrentTime(next);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [playing]); // eslint-disable-line react-hooks/exhaustive-deps
}
