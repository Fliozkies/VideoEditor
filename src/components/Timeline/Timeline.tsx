import React, { useRef, useCallback, useEffect } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { clamp } from '../../utils';
import type { Clip } from '../../types';
import styles from './Timeline.module.css';

const BASE_PPS = 40; // pixels per second at zoom=1

const CLIP_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  video: { bg: '#1e3a5f', border: '#3b82f6', text: '#93c5fd' },
  audio: { bg: '#14291f', border: '#22c55e', text: '#86efac' },
  image: { bg: '#2d1f0a', border: '#f59e0b', text: '#fcd34d' },
  text:  { bg: '#2d1254', border: '#a855f7', text: '#d8b4fe' },
};

function formatRulerTime(t: number) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function Timeline() {
  const tracks        = useEditorStore((s) => s.tracks);
  const clips         = useEditorStore((s) => s.clips);
  const assets        = useEditorStore((s) => s.assets);
  const duration      = useEditorStore((s) => s.settings.duration);
  const currentTime   = useEditorStore((s) => s.currentTime);
  const zoom          = useEditorStore((s) => s.zoom);
  const selectedIds   = useEditorStore((s) => s.selectedClipIds);
  const tool          = useEditorStore((s) => s.selectedTool);
  const setCurrentTime = useEditorStore((s) => s.setCurrentTime);
  const selectClips   = useEditorStore((s) => s.selectClips);
  const addClip       = useEditorStore((s) => s.addClip);
  const updateClip    = useEditorStore((s) => s.updateClip);
  const splitClip     = useEditorStore((s) => s.splitClip);
  const setZoom       = useEditorStore((s) => s.setZoom);
  const addTrack      = useEditorStore((s) => s.addTrack);
  const toggleMute    = useEditorStore((s) => s.toggleMute);
  const undo          = useEditorStore((s) => s.undo);
  const redo          = useEditorStore((s) => s.redo);
  const canUndo       = useEditorStore((s) => s.canUndo());
  const canRedo       = useEditorStore((s) => s.canRedo());

  const scrollRef  = useRef<HTMLDivElement>(null);
  const tracksRef  = useRef<HTMLDivElement>(null);

  const pps = BASE_PPS * zoom;
  const timelineWidth = Math.max(duration * pps + 400, 800);

  // ── Ruler ticks ─────────────────────────────────────────────────────────
  const rulerStep = zoom >= 4 ? 1 : zoom >= 2 ? 2 : zoom >= 1 ? 5 : 10;
  const ticks: number[] = [];
  for (let t = 0; t <= duration + rulerStep; t += rulerStep) ticks.push(t);

  // ── Ruler click → seek ───────────────────────────────────────────────────
  const handleRulerClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x    = e.clientX - rect.left + (scrollRef.current?.scrollLeft ?? 0);
    setCurrentTime(clamp(x / pps, 0, duration));
  }, [pps, duration, setCurrentTime]);

  // ── Drop from media bin ──────────────────────────────────────────────────
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>, trackIndex: number) => {
    e.preventDefault();
    const assetId = e.dataTransfer.getData('application/x-asset-id');
    if (!assetId) return;
    const asset = assets.find((a) => a.id === assetId);
    if (!asset) return;
    const rect  = tracksRef.current?.getBoundingClientRect();
    if (!rect)  return;
    const scrollLeft = scrollRef.current?.scrollLeft ?? 0;
    const x     = e.clientX - rect.left + scrollLeft;
    const start = clamp(x / pps, 0, duration - 1);
    addClip({
      assetId: asset.id,
      trackIndex,
      start,
      duration: asset.type === 'image' ? 5 : asset.duration,
      trimStart: 0,
      trimEnd: 0,
    });
  }, [assets, pps, duration, addClip]);

  // ── Clip drag (move) ─────────────────────────────────────────────────────
  const startDragMove = useCallback((
    e: React.MouseEvent,
    clip: Clip,
    trackIndex: number,
  ) => {
    if (tool === 'cut') { splitClip(clip.id, currentTime); return; }
    e.stopPropagation();
    const startX     = e.clientX;
    const origStart  = clip.start;
    const origTrack  = trackIndex;

    const onMove = (ev: MouseEvent) => {
      const dx    = ev.clientX - startX;
      const newStart  = clamp(origStart + dx / pps, 0, duration - clip.duration);
      const rect  = tracksRef.current?.getBoundingClientRect();
      let newTrack = origTrack;
      if (rect) {
        const relY = ev.clientY - rect.top;
        const ti   = clamp(Math.floor(relY / 56), 0, tracks.length - 1);
        newTrack   = ti;
      }
      updateClip(clip.id, { start: newStart, trackIndex: newTrack });
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup',   onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup',   onUp);
  }, [tool, pps, duration, tracks.length, currentTime, splitClip, updateClip]);

  // ── Clip resize ───────────────────────────────────────────────────────────
  const startDragResize = useCallback((e: React.MouseEvent, clip: Clip) => {
    e.stopPropagation();
    const startX   = e.clientX;
    const origDur  = clip.duration;
    const onMove   = (ev: MouseEvent) => {
      const dx  = ev.clientX - startX;
      const dur = clamp(origDur + dx / pps, 0.25, duration - clip.start);
      updateClip(clip.id, { duration: dur });
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup',   onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup',   onUp);
  }, [pps, duration, updateClip]);

  // Sync scroll between labels and tracks
  useEffect(() => {
    const scrollEl = scrollRef.current;
    if (!scrollEl) return;
    
    const handleScroll = () => {
      const labelsEl = scrollEl.querySelector('.' + styles.labels);
      if (labelsEl) {
        labelsEl.scrollLeft = scrollEl.scrollLeft;
      }
    };
    
    scrollEl.addEventListener('scroll', handleScroll);
    return () => scrollEl.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className={styles.timeline}>
      {/* top bar */}
      <div className={styles.topBar}>
        <span className="ti ti-timeline" aria-hidden="true" style={{ fontSize: 13, color: '#475569' }} />
        <span className={styles.topLabel}>Timeline</span>
        <div className={styles.historyGroup}>
          <button 
            onClick={undo} 
            className={styles.zoomBtn} 
            title={`Undo (Ctrl+Z)${!canUndo ? ' (nothing to undo)' : ''}`}
            disabled={!canUndo}
            style={{ opacity: canUndo ? 1 : 0.5, cursor: canUndo ? 'pointer' : 'not-allowed' }}
          >
            ↶
          </button>
          <button 
            onClick={redo} 
            className={styles.zoomBtn} 
            title={`Redo (Ctrl+Y)${!canRedo ? ' (nothing to redo)' : ''}`}
            disabled={!canRedo}
            style={{ opacity: canRedo ? 1 : 0.5, cursor: canRedo ? 'pointer' : 'not-allowed' }}
          >
            ↷
          </button>
        </div>
        <div className={styles.zoomGroup}>
          <button onClick={() => setZoom(zoom / 2)} className={styles.zoomBtn} title="Zoom out">−</button>
          <span className={styles.zoomLevel}>{zoom < 1 ? `1/${Math.round(1/zoom)}` : `${zoom}×`}</span>
          <button onClick={() => setZoom(zoom * 2)} className={styles.zoomBtn} title="Zoom in">+</button>
        </div>
      </div>

      {/* scrollable area */}
      <div className={styles.scroll} ref={scrollRef}>
        {/* track labels */}
        <div className={styles.labels}>
          <div className={styles.rulerSpacer} />
          {tracks.map((track) => (
            <div key={track.id} className={styles.trackLabel}>
              <span
                className={`ti ti-${
                  track.type === 'video' ? 'video' :
                  track.type === 'audio' ? 'music' :
                  track.type === 'image' ? 'photo' : 'letter-t'
                }`}
                aria-hidden="true"
                style={{ fontSize: 13, color: '#475569' }}
              />
              <span className={styles.trackName}>{track.label}</span>
              {track.type === 'audio' && (
                <button
                  className={`${styles.muteBtn} ${track.muted ? styles.muted : ''}`}
                  onClick={(e) => { e.stopPropagation(); toggleMute(track.id); }}
                  title={track.muted ? 'Unmute' : 'Mute'}
                >
                  M
                </button>
              )}
            </div>
          ))}
          <div
            className={styles.addTrackLabel}
            onClick={() => addTrack({ label: `Track ${tracks.length + 1}`, type: 'video', muted: false, locked: false, height: 56 })}
          >
            <span className="ti ti-plus" aria-hidden="true" style={{ fontSize: 12 }} />
          </div>
        </div>

        {/* tracks + ruler */}
        <div className={styles.tracksOuter} ref={tracksRef} style={{ width: timelineWidth }}>
          {/* ruler */}
          <div className={styles.ruler} style={{ width: timelineWidth }} onClick={handleRulerClick}>
            {ticks.map((t) => (
              <div
                key={t}
                className={styles.rulerTick}
                style={{ left: t * pps }}
              >
                <span className={styles.rulerLabel}>{formatRulerTime(t)}</span>
                <div className={styles.rulerLine} />
              </div>
            ))}
            {/* sub-ticks */}
            {ticks.flatMap((t, i) => {
              if (i === ticks.length - 1) return [];
              const subs = [];
              for (let s = 1; s < 5; s++) {
                subs.push(
                  <div
                    key={`${t}-${s}`}
                    className={styles.rulerSubTick}
                    style={{ left: (t + (rulerStep / 5) * s) * pps }}
                  />
                );
              }
              return subs;
            })}
            {/* playhead triangle */}
            <div className={styles.playheadHead} style={{ left: currentTime * pps }} />
          </div>

          {/* track rows */}
          <div className={styles.tracks}>
            {tracks.map((track, ti) => (
              <div
                key={track.id}
                className={`${styles.track} ${track.muted ? styles.trackMuted : ''}`}
                style={{ width: timelineWidth }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDrop(e, ti)}
                onClick={() => selectClips([])}
              >
                {clips
                  .filter((c) => c.trackIndex === ti)
                  .map((clip) => {
                    const asset  = assets.find((a) => a.id === clip.assetId);
                    const type   = asset?.type ?? 'video';
                    const colors = CLIP_COLORS[type] ?? CLIP_COLORS.video;
                    const isSelected = selectedIds.includes(clip.id);
                    return (
                      <div
                        key={clip.id}
                        className={`${styles.clip} ${isSelected ? styles.clipSelected : ''}`}
                        style={{
                          left:  clip.start    * pps,
                          width: Math.max(clip.duration * pps, 8),
                          background: colors.bg,
                          borderColor: isSelected ? '#fff' : colors.border,
                          color: colors.text,
                        }}
                        onMouseDown={(e) => {
                          selectClips([clip.id]);
                          startDragMove(e, clip, ti);
                        }}
                        onDoubleClick={() => selectClips([clip.id])}
                      >
                        {asset?.thumbnailUrl && type === 'video' && (
                          <img
                            src={asset.thumbnailUrl}
                            alt=""
                            className={styles.clipThumb}
                          />
                        )}
                        <span className={styles.clipLabel}>
                          {asset?.name ?? clip.assetId}
                        </span>
                        {/* resize handle */}
                        <div
                          className={styles.resizeHandle}
                          onMouseDown={(e) => { e.stopPropagation(); startDragResize(e, clip); }}
                        />
                      </div>
                    );
                  })}
              </div>
            ))}
          </div>

          {/* playhead line */}
          <div
            className={styles.playhead}
            style={{ left: currentTime * pps, height: 28 + tracks.length * 56 }}
          />
        </div>
      </div>
    </div>
  );
}
