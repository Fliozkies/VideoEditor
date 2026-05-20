import { useRef, useCallback } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { useMediaImport } from '../../hooks/useMediaImport';
import type { Tool } from '../../types';
import styles from './Toolbar.module.css';

interface ToolButtonProps {
  icon: string;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function ToolButton({ icon, label, active, disabled, onClick }: ToolButtonProps) {
  return (
    <button
      className={`${styles.btn} ${active ? styles.active : ''}`}
      onClick={onClick}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      style={{ opacity: disabled ? 0.5 : 1, cursor: disabled ? 'not-allowed' : 'pointer' }}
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
  const undo        = useEditorStore((s) => s.undo);
  const redo        = useEditorStore((s) => s.redo);
  const canUndo     = useEditorStore((s) => s.canUndo());
  const canRedo     = useEditorStore((s) => s.canRedo());
  const exportProject = useEditorStore((s) => s.exportProject);
  const newProject  = useEditorStore((s) => s.newProject);
  const { importFiles } = useMediaImport();
  const fileRef     = useRef<HTMLInputElement>(null);

  const tools: { id: Tool; icon: string; label: string }[] = [
    { id: 'select', icon: 'pointer',   label: 'Select (V)' },
    { id: 'cut',    icon: 'cut',       label: 'Cut / Razor (C)' },
    { id: 'text',   icon: 'letter-t',  label: 'Add Text (T)' },
  ];

  const handleExport = useCallback(() => {
    const jsonData = exportProject();
    const blob = new Blob([jsonData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName.replace(/\s+/g, '_')}_project.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [exportProject, projectName]);

  const handleNewProject = useCallback(() => {
    if (window.confirm('Create a new project? All unsaved changes will be lost.')) {
      newProject();
    }
  }, [newProject]);

  return (
    <header className={styles.toolbar}>
      <div className={styles.logo}>
        <span className="ti ti-movie" aria-hidden="true" />
        <span className={styles.logoText}>Cineframe</span>
      </div>

      <div className={styles.sep} />

      <div className={styles.group}>
        <ToolButton 
          icon="file-plus" 
          label="New Project" 
          onClick={handleNewProject} 
        />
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
        <ToolButton 
          icon="arrow-back-up"    
          label="Undo (Ctrl+Z)"  
          onClick={undo} 
          disabled={!canUndo}
        />
        <ToolButton 
          icon="arrow-forward-up" 
          label="Redo (Ctrl+Y)"  
          onClick={redo} 
          disabled={!canRedo}
        />
      </div>

      <div className={styles.sep} />

      <div className={styles.group}>
        <ToolButton icon="layers-intersect" label="Add Transition (Coming Soon)"  onClick={() => {}} disabled />
        <ToolButton icon="sparkles"         label="Effects (Coming Soon)"         onClick={() => {}} disabled />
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
        <button className={styles.exportBtn} onClick={handleExport}>
          <span className="ti ti-upload" aria-hidden="true" />
          Export Project
        </button>
      </div>
    </header>
  );
}
