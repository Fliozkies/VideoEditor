import { useRef } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { useMediaImport } from '../../hooks/useMediaImport';
import type { Tool } from '../../types';
import styles from './Toolbar.module.css';

interface ToolButtonProps {
  icon: string;
  label: string;
  active?: boolean;
  onClick: () => void;
}

function ToolButton({ icon, label, active, onClick }: ToolButtonProps) {
  return (
    <button
      className={`${styles.btn} ${active ? styles.active : ''}`}
      onClick={onClick}
      title={label}
      aria-pressed={active}
    >
      <span className={`ti ti-${icon}`} aria-hidden="true" />
    </button>
  );
}

export function Toolbar() {
  const tool        = useEditorStore((s) => s.selectedTool);
  const setTool     = useEditorStore((s) => s.setTool);
  const projectName = useEditorStore((s) => s.projectName);
  const setName     = useEditorStore((s) => s.setProjectName);
  const { importFiles } = useMediaImport();
  const fileRef     = useRef<HTMLInputElement>(null);

  const tools: { id: Tool; icon: string; label: string }[] = [
    { id: 'select', icon: 'pointer',   label: 'Select (V)' },
    { id: 'cut',    icon: 'cut',       label: 'Cut / Razor (C)' },
    { id: 'text',   icon: 'letter-t',  label: 'Add Text (T)' },
  ];

  return (
    <header className={styles.toolbar}>
      <div className={styles.logo}>
        <span className="ti ti-movie" aria-hidden="true" />
        <span className={styles.logoText}>Cineframe</span>
      </div>

      <div className={styles.sep} />

      <div className={styles.group}>
        {tools.map((t) => (
          <ToolButton
            key={t.id}
            icon={t.icon}
            label={t.label}
            active={tool === t.id}
            onClick={() => setTool(t.id)}
          />
        ))}
      </div>

      <div className={styles.sep} />

      <div className={styles.group}>
        <ToolButton icon="arrow-back-up"    label="Undo (Ctrl+Z)"  onClick={() => {}} />
        <ToolButton icon="arrow-forward-up" label="Redo (Ctrl+Y)"  onClick={() => {}} />
      </div>

      <div className={styles.sep} />

      <div className={styles.group}>
        <ToolButton icon="layers-intersect" label="Add Transition"  onClick={() => {}} />
        <ToolButton icon="sparkles"         label="Effects"         onClick={() => {}} />
      </div>

      <input
        ref={fileRef}
        type="file"
        multiple
        accept="video/*,audio/*,image/*"
        style={{ display: 'none' }}
        onChange={(e) => { if (e.target.files) importFiles(e.target.files); }}
      />

      <div className={styles.nameWrap}>
        <input
          className={styles.projectName}
          value={projectName}
          onChange={(e) => setName(e.target.value)}
          aria-label="Project name"
        />
      </div>

      <div className={styles.right}>
        <button className={styles.importBtn} onClick={() => fileRef.current?.click()}>
          <span className="ti ti-plus" aria-hidden="true" />
          Import media
        </button>
        <button className={styles.exportBtn}>
          <span className="ti ti-upload" aria-hidden="true" />
          Export
        </button>
      </div>
    </header>
  );
}
