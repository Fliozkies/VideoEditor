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
  }, [playing, currentTime, duration, setCurrentTime, setPlaying]);
}

/**
 * Hook for keyboard shortcuts
 */
export function useKeyboardShortcuts() {
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const canUndo = useEditorStore((s) => s.canUndo());
  const canRedo = useEditorStore((s) => s.canRedo());
  const removeClip = useEditorStore((s) => s.removeClip);
  const selectedClipIds = useEditorStore((s) => s.selectedClipIds);
  const selectClips = useEditorStore((s) => s.selectClips);
  const setTool = useEditorStore((s) => s.setTool);
  const togglePlay = useEditorStore((s) => s.togglePlay);
  const duplicateClip = useEditorStore((s) => s.duplicateClip);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in inputs
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // Undo: Ctrl/Cmd+Z
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        if (canUndo) undo();
      }
      
      // Redo: Ctrl/Cmd+Shift+Z or Ctrl/Cmd+Y
      if ((e.metaKey || e.ctrlKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        if (canRedo) redo();
      }
      
      // Delete/Backspace: Remove selected clips
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        selectedClipIds.forEach((id) => removeClip(id));
        selectClips([]);
      }
      
      // Space: Toggle play/pause
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      }
      
      // Tool shortcuts
      if (e.key === 'v' || e.key === 'V') {
        setTool('select');
      }
      if (e.key === 'c' || e.key === 'C') {
        setTool('cut');
      }
      if (e.key === 't' || e.key === 'T') {
        setTool('text');
      }
      
      // Duplicate: Ctrl/Cmd+D
      if ((e.metaKey || e.ctrlKey) && e.key === 'd') {
        e.preventDefault();
        if (selectedClipIds.length === 1) {
          duplicateClip(selectedClipIds[0]);
        }
      }
    };
    
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo, canUndo, canRedo, removeClip, selectedClipIds, selectClips, setTool, togglePlay, duplicateClip]);
}
