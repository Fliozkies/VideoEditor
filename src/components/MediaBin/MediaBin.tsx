import React, { useRef } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { useMediaImport } from '../../hooks/useMediaImport';
import { formatDuration } from '../../utils';
import type { MediaAsset } from '../../types';
import styles from './MediaBin.module.css';

const TYPE_ICON: Record<string, string> = {
  video: 'video',
  audio: 'music',
  image: 'photo',
  text:  'letter-t',
};

const TYPE_COLOR: Record<string, string> = {
  video: '#3b82f6',
  audio: '#22c55e',
  image: '#f59e0b',
  text:  '#a855f7',
};

function AssetItem({ asset }: { asset: MediaAsset }) {
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.effectAllowed = 'copy';
    e.dataTransfer.setData('application/x-asset-id', asset.id);
  };

  return (
    <div className={styles.item} draggable onDragStart={handleDragStart} title={asset.name}>
      <div className={styles.thumb} style={{ background: '#1a1a22' }}>
        {asset.thumbnailUrl ? (
          <img src={asset.thumbnailUrl} alt="" className={styles.thumbImg} />
        ) : (
          <span
            className={`ti ti-${TYPE_ICON[asset.type]}`}
            style={{ color: TYPE_COLOR[asset.type], fontSize: 16 }}
            aria-hidden="true"
          />
        )}
        {asset.type === 'audio' && (
          <div className={styles.audioWave}>
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className={styles.bar}
                style={{ height: `${30 + Math.sin(i * 1.3) * 20}%` }}
              />
            ))}
          </div>
        )}
      </div>
      <div className={styles.info}>
        <div className={styles.name}>{asset.name}</div>
        <div className={styles.meta}>
          {asset.type === 'image'
            ? `${asset.width ?? '?'} × ${asset.height ?? '?'}`
            : formatDuration(asset.duration)}
        </div>
      </div>
    </div>
  );
}

export function MediaBin() {
  const assets = useEditorStore((s) => s.assets);
  const { importFiles } = useMediaImport();
  const fileRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files.length) importFiles(e.dataTransfer.files);
  };

  return (
    <aside className={styles.bin}>
      <div className={styles.header}>
        <span className="ti ti-photo-video" aria-hidden="true" style={{ fontSize: 13 }} />
        <span>Media</span>
      </div>

      <div
        className={styles.list}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
      >
        {assets.length === 0 ? (
          <div className={styles.empty}>
            <span className="ti ti-cloud-upload" aria-hidden="true" style={{ fontSize: 28 }} />
            <p>Drop files here<br />or click Import</p>
          </div>
        ) : (
          assets.map((a) => <AssetItem key={a.id} asset={a} />)
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        multiple
        accept="video/*,audio/*,image/*"
        style={{ display: 'none' }}
        onChange={(e) => { if (e.target.files) importFiles(e.target.files); }}
      />
      <button className={styles.importBtn} onClick={() => fileRef.current?.click()}>
        <span className="ti ti-plus" aria-hidden="true" />
        Import media
      </button>
    </aside>
  );
}
