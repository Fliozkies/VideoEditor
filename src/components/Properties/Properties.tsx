import React from 'react';
import { useEditorStore } from '../../store/editorStore';
import styles from './Properties.module.css';

export function Properties() {
  const selectedIds  = useEditorStore((s) => s.selectedClipIds);
  const clips        = useEditorStore((s) => s.clips);
  const assets       = useEditorStore((s) => s.assets);
  const updateClip   = useEditorStore((s) => s.updateClip);
  const removeClip   = useEditorStore((s) => s.removeClip);
  const selectClips  = useEditorStore((s) => s.selectClips);

  if (selectedIds.length === 0) {
    return (
      <div className={styles.bar}>
        <span className={styles.hint}>No clip selected — click a clip or drag media onto the timeline</span>
      </div>
    );
  }

  if (selectedIds.length > 1) {
    return (
      <div className={styles.bar}>
        <span className={styles.hint}>{selectedIds.length} clips selected</span>
        <button
          className={styles.deleteBtn}
          onClick={() => { selectedIds.forEach((id) => removeClip(id)); selectClips([]); }}
        >
          <span className="ti ti-trash" aria-hidden="true" /> Delete all
        </button>
      </div>
    );
  }

  const clip  = clips.find((c) => c.id === selectedIds[0]);
  if (!clip) return null;
  const asset = assets.find((a) => a.id === clip.assetId);

  return (
    <div className={styles.bar}>
      <span className={styles.clipName}>{asset?.name ?? 'Clip'}</span>

      <div className={styles.chips}>
        <Chip label="Start">
          <NumInput
            value={clip.start}
            step={0.1}
            min={0}
            onChange={(v) => updateClip(clip.id, { start: v })}
          />
          <span className={styles.unit}>s</span>
        </Chip>

        <Chip label="Duration">
          <NumInput
            value={clip.duration}
            step={0.1}
            min={0.1}
            onChange={(v) => updateClip(clip.id, { duration: v })}
          />
          <span className={styles.unit}>s</span>
        </Chip>

        <Chip label="Track">
          <NumInput
            value={clip.trackIndex}
            step={1}
            min={0}
            onChange={(v) => updateClip(clip.id, { trackIndex: Math.round(v) })}
          />
        </Chip>
      </div>

      <button
        className={styles.deleteBtn}
        onClick={() => { removeClip(clip.id); selectClips([]); }}
        title="Delete clip (Delete key)"
      >
        <span className="ti ti-trash" aria-hidden="true" />
      </button>
    </div>
  );
}

function Chip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={styles.chip}>
      <span className={styles.chipLabel}>{label}</span>
      {children}
    </div>
  );
}

function NumInput({
  value, step, min, onChange,
}: {
  value: number; step: number; min: number; onChange: (v: number) => void;
}) {
  return (
    <input
      type="number"
      className={styles.numInput}
      value={Number(value.toFixed(2))}
      step={step}
      min={min}
      onChange={(e) => onChange(parseFloat(e.target.value) || min)}
    />
  );
}
