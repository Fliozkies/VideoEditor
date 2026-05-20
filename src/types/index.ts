export type ClipType = 'video' | 'audio' | 'image' | 'text';

export type TransitionType = 'fade' | 'dissolve' | 'wipe-left' | 'wipe-right' | 'zoom';

export interface MediaAsset {
  id: string;
  name: string;
  type: ClipType;
  file?: File;  // Optional - will be undefined after serialization
  url: string;           // object URL or data URL
  duration: number;      // seconds (0 for images)
  thumbnailUrl?: string; // generated thumbnail
  width?: number;
  height?: number;
}

export interface Keyframe {
  time: number;   // offset from clip start (seconds)
  value: number;  // 0–1 normalized
}

export interface ClipEffect {
  opacity: Keyframe[];
  scale: Keyframe[];
  x: Keyframe[];
  y: Keyframe[];
  volume?: Keyframe[];  // For audio clips
}

export interface Transition {
  id: string;
  type: TransitionType;
  duration: number; // seconds
  // attached to the END of a clip
  clipId: string;
}

export interface Clip {
  id: string;
  assetId: string;
  trackIndex: number;
  start: number;        // position on timeline (seconds)
  duration: number;     // seconds
  trimStart: number;    // trim from asset start (seconds)
  trimEnd: number;      // trim from asset end (seconds)
  effects: ClipEffect;
  // text-only fields
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  color?: string;
  backgroundColor?: string;
}

export interface Track {
  id: string;
  label: string;
  type: ClipType;
  muted: boolean;
  locked: boolean;
  height: number;
  solo?: boolean;  // Solo mode for audio tracks
}

export interface ProjectSettings {
  width: number;
  height: number;
  fps: number;
  duration: number; // total timeline duration (seconds)
  aspectRatio: string; // e.g., "16:9", "9:16", "1:1"
}

export type Tool = 'select' | 'cut' | 'text';

export interface EditorState {
  projectName: string;
  settings: ProjectSettings;
  tracks: Track[];
  clips: Clip[];
  assets: MediaAsset[];
  transitions: Transition[];

  // playback
  currentTime: number;
  playing: boolean;
  volume: number;  // Master volume 0-1

  // selection
  selectedClipIds: string[];
  selectedTool: Tool;

  // timeline view
  zoom: number;          // px per second multiplier (base = 40)
  scrollLeft: number;

  // history for undo/redo
  history: EditorStateSnapshot[];
  historyIndex: number;
  isRecordingHistory: boolean;  // Prevent recording during undo/redo
}

export interface EditorStateSnapshot {
  clips: Clip[];
  tracks: Track[];
  assets: MediaAsset[];
  transitions: Transition[];
  settings: ProjectSettings;
}
