import { useState, useEffect, useRef } from 'react';
import { usePlayback, useKeyboardShortcuts } from './hooks/usePlayback';
import { Toolbar }    from './components/Toolbar/Toolbar';
import { MediaBin }   from './components/MediaBin/MediaBin';
import { Timeline }   from './components/Timeline/Timeline';
import { Preview }    from './components/Preview/Preview';
import { Properties } from './components/Properties/Properties';
import './App.css';

export default function App() {
  usePlayback();
  useKeyboardShortcuts();
  
  const [mediaBinWidth, setMediaBinWidth] = useState(240);
  const [previewWidth, setPreviewWidth] = useState(400);
  const workspaceRef = useRef<HTMLDivElement>(null);
  
  // Handle resize to ensure panels don't exceed workspace
  useEffect(() => {
    const handleResize = () => {
      if (!workspaceRef.current) return;
      const maxWidth = workspaceRef.current.clientWidth;
      const minTotal = 180 + 320; // min media bin + min preview
      
      if (mediaBinWidth + previewWidth > maxWidth - 100) {
        const ratio = mediaBinWidth / (mediaBinWidth + previewWidth);
        const available = maxWidth - 100;
        if (available > minTotal) {
          setMediaBinWidth(Math.max(180, Math.floor(available * ratio)));
          setPreviewWidth(Math.max(320, available - Math.max(180, Math.floor(available * ratio))));
        }
      }
    };
    
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  return (
    <div className="editor">
      <Toolbar />
      <div className="workspace" ref={workspaceRef}>
        {/* Media Bin - Left Panel */}
        <div 
          className="panel panel-left" 
          style={{ width: mediaBinWidth }}
          data-resize-direction="right"
        >
          <MediaBin />
          <div 
            className="resize-handle resize-handle-vertical"
            data-panel="left"
          />
        </div>
        
        {/* Center - Timeline + Properties */}
        <div className="center">
          <Timeline />
          <Properties />
        </div>
        
        {/* Preview - Right Panel */}
        <div 
          className="panel panel-right"
          style={{ width: previewWidth }}
          data-resize-direction="left"
        >
          <Preview />
          <div 
            className="resize-handle resize-handle-vertical"
            data-panel="right"
          />
        </div>
      </div>
      
      {/* Global resize handler */}
      <ResizeHandler 
        setMediaBinWidth={setMediaBinWidth}
        setPreviewWidth={setPreviewWidth}
        workspaceRef={workspaceRef}
      />
    </div>
  );
}

// Separate resize handler component to avoid re-renders
interface ResizeHandlerProps {
  setMediaBinWidth: (w: number) => void;
  setPreviewWidth: (w: number) => void;
  workspaceRef: React.RefObject<HTMLDivElement | null>;
}

function ResizeHandler({ 
  setMediaBinWidth, 
  setPreviewWidth,
  workspaceRef 
}: ResizeHandlerProps) {
  const isResizing = useRef(false);
  const activePanel = useRef<'left' | 'right' | null>(null);
  
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains('resize-handle')) {
        isResizing.current = true;
        activePanel.current = target.dataset.panel as 'left' | 'right' | null;
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
      }
    };
    
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing.current || !workspaceRef.current) return;
      
      const rect = workspaceRef.current.getBoundingClientRect();
      const relativeX = e.clientX - rect.left;
      
      if (activePanel.current === 'left') {
        const newWidth = Math.max(180, Math.min(400, relativeX));
        setMediaBinWidth(newWidth);
      } else if (activePanel.current === 'right') {
        const maxPreview = rect.width - 180 - 100; // min media bin + center padding
        const newWidth = Math.max(320, Math.min(maxPreview, rect.width - relativeX));
        setPreviewWidth(newWidth);
      }
    };
    
    const handleMouseUp = () => {
      isResizing.current = false;
      activePanel.current = null;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [workspaceRef, setMediaBinWidth, setPreviewWidth]);
  
  return null;
}
