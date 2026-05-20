import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type {
  EditorState, Clip, Track, MediaAsset, Transition, Tool, ProjectSettings, EditorStateSnapshot,
} from '../types';

const DEFAULT_TRACKS: Track[] = [
  { id: 'v1', label: 'Video 1', type: 'video',  muted: false, locked: false, height: 56 },
  { id: 'v2', label: 'Video 2', type: 'video',  muted: false, locked: false, height: 56 },
  { id: 'i1', label: 'Images',  type: 'image',  muted: false, locked: false, height: 56 },
  { id: 't1', label: 'Text',    type: 'text',   muted: false, locked: false, height: 56 },
  { id: 'a1', label: 'Audio 1', type: 'audio',  muted: false, locked: false, height: 56 },
  { id: 'a2', label: 'Audio 2', type: 'audio',  muted: false, locked: false, height: 56 },
];

const DEFAULT_EFFECTS = () => ({
  opacity: [{ time: 0, value: 1 }],
  scale:   [{ time: 0, value: 1 }],
  x:       [{ time: 0, value: 0 }],
  y:       [{ time: 0, value: 0 }],
  volume:  [{ time: 0, value: 1 }],
});

// Create a snapshot of the current state for history
const createSnapshot = (state: EditorState): EditorStateSnapshot => ({
  clips: JSON.parse(JSON.stringify(state.clips)),
  tracks: JSON.parse(JSON.stringify(state.tracks)),
  assets: state.assets.map(a => ({ ...a, file: undefined })), // Don't serialize File objects
  transitions: JSON.parse(JSON.stringify(state.transitions)),
  settings: { ...state.settings },
});

interface Actions {
  // History management
  saveHistory: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;

  // assets
  addAsset: (asset: MediaAsset) => void;
  removeAsset: (id: string) => void;
  clearAssets: () => void;

  // clips
  addClip: (clip: Omit<Clip, 'id' | 'effects'>) => void;
  updateClip: (id: string, patch: Partial<Clip>) => void;
  removeClip: (id: string) => void;
  splitClip: (id: string, atTime: number) => void;
  duplicateClip: (id: string) => void;

  // tracks
  addTrack: (track: Omit<Track, 'id'>) => void;
  updateTrack: (id: string, patch: Partial<Track>) => void;
  removeTrack: (id: string) => void;
  toggleMute: (id: string) => void;
  toggleSolo: (id: string) => void;

  // transitions
  addTransition: (t: Omit<Transition, 'id'>) => void;
  removeTransition: (id: string) => void;

  // playback
  setCurrentTime: (t: number) => void;
  setPlaying: (v: boolean) => void;
  setVolume: (v: number) => void;
  togglePlay: () => void;

  // selection / tool
  selectClips: (ids: string[]) => void;
  toggleSelectClip: (id: string) => void;
  setTool: (tool: Tool) => void;

  // view
  setZoom: (zoom: number) => void;
  setScrollLeft: (v: number) => void;

  // project
  setProjectName: (name: string) => void;
  updateSettings: (patch: Partial<ProjectSettings>) => void;
  newProject: () => void;
  exportProject: () => string;  // Export as JSON string
}

let _clipId = 1;

const MAX_HISTORY = 50;

export const useEditorStore = create<EditorState & Actions>()(
  subscribeWithSelector((set, get) => ({
    projectName: 'Untitled Project',
    settings: { 
      width: 1920, 
      height: 1080, 
      fps: 30, 
      duration: 60,
      aspectRatio: '16:9'
    },
    tracks: DEFAULT_TRACKS,
    clips: [],
    assets: [],
    transitions: [],
    currentTime: 0,
    playing: false,
    volume: 1,
    selectedClipIds: [],
    selectedTool: 'select',
    zoom: 1,
    scrollLeft: 0,
    history: [],
    historyIndex: -1,
    isRecordingHistory: true,

    // ── History Management ──────────────────────────────────────────────────
    saveHistory: () => {
      const state = get();
      if (!state.isRecordingHistory) return;
      
      const snapshot = createSnapshot(state);
      const newHistory = state.history.slice(0, state.historyIndex + 1);
      newHistory.push(snapshot);
      
      if (newHistory.length > MAX_HISTORY) {
        newHistory.shift();
      }
      
      set({
        history: newHistory,
        historyIndex: newHistory.length - 1,
      });
    },

    undo: () => {
      const state = get();
      if (state.historyIndex < 0) return;
      
      set({ isRecordingHistory: false });
      
      const snapshot = state.history[state.historyIndex];
      set({
        clips: snapshot.clips,
        tracks: snapshot.tracks,
        assets: snapshot.assets,
        transitions: snapshot.transitions,
        settings: snapshot.settings,
        historyIndex: state.historyIndex - 1,
        isRecordingHistory: true,
      });
    },

    redo: () => {
      const state = get();
      if (state.historyIndex >= state.history.length - 1) return;
      
      set({ isRecordingHistory: false });
      
      const snapshot = state.history[state.historyIndex + 1];
      set({
        clips: snapshot.clips,
        tracks: snapshot.tracks,
        assets: snapshot.assets,
        transitions: snapshot.transitions,
        settings: snapshot.settings,
        historyIndex: state.historyIndex + 1,
        isRecordingHistory: true,
      });
    },

    canUndo: () => get().historyIndex >= 0,
    canRedo: () => get().historyIndex < get().history.length - 1,

    // ── Assets ──────────────────────────────────────────────────────────────
    addAsset: (asset) => {
      get().saveHistory();
      set((s) => ({ assets: [...s.assets, asset] }));
    },
    
    removeAsset: (id) => {
      get().saveHistory();
      set((s) => ({
        assets: s.assets.filter((a) => a.id !== id),
        clips:  s.clips.filter((c) => c.assetId !== id),
      }));
    },

    clearAssets: () => {
      get().saveHistory();
      set({ assets: [] });
    },

    // ── Clips ───────────────────────────────────────────────────────────────
    addClip: (clipData) => {
      get().saveHistory();
      const id = `clip_${_clipId++}`;
      set((s) => ({
        clips: [...s.clips, { ...clipData, id, effects: DEFAULT_EFFECTS() }],
      }));
    },

    updateClip: (id, patch) => {
      get().saveHistory();
      set((s) => ({
        clips: s.clips.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
    },

    removeClip: (id) => {
      get().saveHistory();
      set((s) => ({
        clips: s.clips.filter((c) => c.id !== id),
        selectedClipIds: s.selectedClipIds.filter((x) => x !== id),
      }));
    },

    splitClip: (id, atTime) => {
      const { clips } = get();
      const clip = clips.find((c) => c.id === id);
      if (!clip) return;
      const splitOffset = atTime - clip.start;
      if (splitOffset <= 0 || splitOffset >= clip.duration) return;
      
      get().saveHistory();
      const newId = `clip_${_clipId++}`;
      set((s) => ({
        clips: s.clips.flatMap((c) => {
          if (c.id !== id) return [c];
          const left: Clip  = { ...c, duration: splitOffset };
          const right: Clip = {
            ...c,
            id: newId,
            start: c.start + splitOffset,
            duration: c.duration - splitOffset,
            trimStart: c.trimStart + splitOffset,
            effects: DEFAULT_EFFECTS(),
          };
          return [left, right];
        }),
      }));
    },

    duplicateClip: (id) => {
      const { clips } = get();
      const clip = clips.find((c) => c.id === id);
      if (!clip) return;
      
      get().saveHistory();
      const newId = `clip_${_clipId++}`;
      set((s) => ({
        clips: [...s.clips, { 
          ...clip, 
          id: newId, 
          start: clip.start + 1,
          effects: DEFAULT_EFFECTS() 
        }],
      }));
    },

    // ── Tracks ──────────────────────────────────────────────────────────────
    addTrack: (trackData) => {
      get().saveHistory();
      const id = `track_${Date.now()}`;
      set((s) => ({ tracks: [...s.tracks, { ...trackData, id }] }));
    },
    
    updateTrack: (id, patch) => {
      get().saveHistory();
      set((s) => ({
        tracks: s.tracks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }));
    },
    
    removeTrack: (id) => {
      get().saveHistory();
      set((s) => ({
        tracks: s.tracks.filter((t) => t.id !== id),
        clips:  s.clips.filter((c) => {
          const idx = s.tracks.findIndex((t) => t.id === id);
          return c.trackIndex !== idx;
        }),
      }));
    },

    toggleMute: (id) => {
      get().saveHistory();
      set((s) => ({
        tracks: s.tracks.map((t) => 
          t.id === id ? { ...t, muted: !t.muted } : t
        ),
      }));
    },

    toggleSolo: (id) => {
      get().saveHistory();
      set((s) => ({
        tracks: s.tracks.map((t) => 
          t.id === id ? { ...t, solo: !t.solo } : t
        ),
      }));
    },

    // ── Transitions ─────────────────────────────────────────────────────────
    addTransition: (tData) => {
      get().saveHistory();
      const id = `trans_${Date.now()}`;
      set((s) => ({ transitions: [...s.transitions, { ...tData, id }] }));
    },
    
    removeTransition: (id) => {
      get().saveHistory();
      set((s) => ({
        transitions: s.transitions.filter((t) => t.id !== id),
      }));
    },

    // ── Playback ────────────────────────────────────────────────────────────
    setCurrentTime: (t) => set({ currentTime: Math.max(0, t) }),
    setPlaying: (v) => set({ playing: v }),
    setVolume: (v) => set({ volume: Math.max(0, Math.min(1, v)) }),
    togglePlay: () => set((s) => ({ playing: !s.playing })),

    // ── Selection / Tool ────────────────────────────────────────────────────
    selectClips: (ids) => set({ selectedClipIds: ids }),
    toggleSelectClip: (id) => set((s) => ({
      selectedClipIds: s.selectedClipIds.includes(id)
        ? s.selectedClipIds.filter((x) => x !== id)
        : [...s.selectedClipIds, id],
    })),
    setTool: (tool) => set({ selectedTool: tool }),

    // ── View ────────────────────────────────────────────────────────────────
    setZoom: (zoom) => set({ zoom: Math.min(16, Math.max(0.125, zoom)) }),
    setScrollLeft: (v) => set({ scrollLeft: v }),

    // ── Project ─────────────────────────────────────────────────────────────
    setProjectName: (name) => set({ projectName: name }),
    
    updateSettings: (patch) => {
      get().saveHistory();
      set((s) => ({ settings: { ...s.settings, ...patch } }));
    },

    newProject: () => {
      get().saveHistory();
      set({
        projectName: 'Untitled Project',
        clips: [],
        assets: [],
        transitions: [],
        currentTime: 0,
        playing: false,
        selectedClipIds: [],
        history: [],
        historyIndex: -1,
      });
    },

    exportProject: () => {
      const state = get();
      const exportData = {
        projectName: state.projectName,
        settings: state.settings,
        clips: state.clips,
        tracks: state.tracks,
        transitions: state.transitions,
        assets: state.assets.map(a => ({
          id: a.id,
          name: a.name,
          type: a.type,
          url: a.url,
          duration: a.duration,
          thumbnailUrl: a.thumbnailUrl,
          width: a.width,
          height: a.height,
        })),
        exportedAt: new Date().toISOString(),
      };
      return JSON.stringify(exportData, null, 2);
    },
  }))
);
