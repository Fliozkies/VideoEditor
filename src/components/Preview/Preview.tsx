import React, { useRef, useEffect, useCallback } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { formatTimecode } from '../../utils';
import styles from './Preview.module.css';

export function Preview() {
  const currentTime  = useEditorStore((s) => s.currentTime);
  const playing      = useEditorStore((s) => s.playing);
  const settings     = useEditorStore((s) => s.settings);
  const clips        = useEditorStore((s) => s.clips);
  const assets       = useEditorStore((s) => s.assets);
  const setPlaying   = useEditorStore((s) => s.setPlaying);
  const setCurrentTime = useEditorStore((s) => s.setCurrentTime);

  const canvasRef    = useRef<HTMLCanvasElement>(null);
  const videoRefs    = useRef<Map<string, HTMLVideoElement>>(new Map());

  // Keep hidden video elements in sync with currentTime
  useEffect(() => {
    clips.forEach((clip) => {
      const asset = assets.find((a) => a.id === clip.assetId);
      if (!asset || asset.type !== 'video') return;

      let vid = videoRefs.current.get(asset.id);
      if (!vid) {
        vid = document.createElement('video');
        vid.src    = asset.url;
        vid.muted  = false;
        vid.preload = 'auto';
        vid.crossOrigin = 'anonymous';
        videoRefs.current.set(asset.id, vid);
      }

      const clipOffset = currentTime - clip.start;
      if (clipOffset < 0 || clipOffset > clip.duration) return;
      const videoTime  = clip.trimStart + clipOffset;
      if (Math.abs(vid.currentTime - videoTime) > 0.15) {
        vid.currentTime = videoTime;
      }
      if (playing) vid.play().catch(() => {});
      else vid.pause();
    });
  }, [currentTime, playing, clips, assets]);

  // Draw canvas frame
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width  = settings.width;
    canvas.height = settings.height;

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Get clips active at currentTime, sorted by track (lower = below)
    const activeClips = clips
      .filter((c) => currentTime >= c.start && currentTime <= c.start + c.duration)
      .sort((a, b) => b.trackIndex - a.trackIndex);

    for (const clip of activeClips) {
      const asset = assets.find((a) => a.id === clip.assetId);
      if (!asset) continue;

      if (asset.type === 'video') {
        const vid = videoRefs.current.get(asset.id);
        if (vid && vid.readyState >= 2) {
          ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
        }
      } else if (asset.type === 'image') {
        const img = new Image();
        img.src = asset.url;
        if (img.complete) {
          const scale = Math.min(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
          const w = img.naturalWidth  * scale;
          const h = img.naturalHeight * scale;
          ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
        }
      }
    }
  }, [currentTime, clips, assets, settings]);

  const togglePlay = useCallback(() => setPlaying(!playing), [playing, setPlaying]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
  }, [togglePlay]);

  return (
    <div className={styles.panel} onKeyDown={handleKeyDown} tabIndex={0}>
      <div className={styles.screen}>
        <canvas ref={canvasRef} className={styles.canvas} />
        <div className={styles.timecode}>
          {formatTimecode(currentTime, settings.fps)}
        </div>
      </div>

      <div className={styles.controls}>
        <button className={styles.ctrlBtn} onClick={() => setCurrentTime(0)} title="Go to start">
          <span className="ti ti-player-skip-back" aria-hidden="true" />
        </button>
        <button className={styles.ctrlBtn} onClick={() => setCurrentTime(Math.max(0, currentTime - 1/settings.fps))} title="Step back">
          <span className="ti ti-player-track-prev" aria-hidden="true" />
        </button>
        <button className={`${styles.ctrlBtn} ${styles.playBtn}`} onClick={togglePlay} title="Play / Pause (Space)">
          <span
            className={`ti ti-${playing ? 'player-pause' : 'player-play'}`}
            aria-hidden="true"
          />
        </button>
        <button className={styles.ctrlBtn} onClick={() => setCurrentTime(Math.min(useEditorStore.getState().settings.duration, currentTime + 1/settings.fps))} title="Step forward">
          <span className="ti ti-player-track-next" aria-hidden="true" />
        </button>
        <button className={styles.ctrlBtn} onClick={() => setCurrentTime(useEditorStore.getState().settings.duration)} title="Go to end">
          <span className="ti ti-player-skip-forward" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
