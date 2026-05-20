import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type {
  EditorState, Clip, Track, MediaAsset, Transition, Tool, ProjectSettings,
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
});

interface Actions {
  // assets
  addAsset: (asset: MediaAsset) => void;
  removeAsset: (id: string) => void;

  // clips
  addClip: (clip: Omit<Clip, 'id' | 'effects'>) => void;
  updateClip: (id: string, patch: Partial<Clip>) => void;
  removeClip: (id: string) => void;
  splitClip: (id: string, atTime: number) => void;

  // tracks
  addTrack: (track: Omit<Track, 'id'>) => void;
  updateTrack: (id: string, patch: Partial<Track>) => void;
  removeTrack: (id: string) => void;

  // transitions
  addTransition: (t: Omit<Transition, 'id'>) => void;
  removeTransition: (id: string) => void;

  // playback
  setCurrentTime: (t: number) => void;
  setPlaying: (v: boolean) => void;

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
}

let _clipId = 1;


export const useEditorStore = create<EditorState & Actions>()(
  subscribeWithSelector((set, get) => ({
    projectName: 'Untitled Project',
    settings: { width: 1920, height: 1080, fps: 30, duration: 60 },
    tracks: DEFAULT_TRACKS,
    clips: [],
    assets: [],
    transitions: [],
    currentTime: 0,
    playing: false,
    selectedClipIds: [],
    selectedTool: 'select',
    zoom: 1,
    scrollLeft: 0,

    // ── Assets ──────────────────────────────────────────────────────────────
    addAsset: (asset) => set((s) => ({ assets: [...s.assets, asset] })),
    removeAsset: (id) => set((s) => ({
      assets: s.assets.filter((a) => a.id !== id),
      clips:  s.clips.filter((c) => c.assetId !== id),
    })),

    // ── Clips ───────────────────────────────────────────────────────────────
    addClip: (clipData) => {
      const id = `clip_${_clipId++}`;
      set((s) => ({
        clips: [...s.clips, { ...clipData, id, effects: DEFAULT_EFFECTS() }],
      }));
    },

    updateClip: (id, patch) => set((s) => ({
      clips: s.clips.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    })),

    removeClip: (id) => set((s) => ({
      clips: s.clips.filter((c) => c.id !== id),
      selectedClipIds: s.selectedClipIds.filter((x) => x !== id),
    })),

    splitClip: (id, atTime) => {
      const { clips } = get();
      const clip = clips.find((c) => c.id === id);
      if (!clip) return;
      const splitOffset = atTime - clip.start;
      if (splitOffset <= 0 || splitOffset >= clip.duration) return;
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

    // ── Tracks ──────────────────────────────────────────────────────────────
    addTrack: (trackData) => {
      const id = `track_${Date.now()}`;
      set((s) => ({ tracks: [...s.tracks, { ...trackData, id }] }));
    },
    updateTrack: (id, patch) => set((s) => ({
      tracks: s.tracks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    })),
    removeTrack: (id) => set((s) => ({
      tracks: s.tracks.filter((t) => t.id !== id),
      clips:  s.clips.filter((c) => {
        const idx = s.tracks.findIndex((t) => t.id === id);
        return c.trackIndex !== idx;
      }),
    })),

    // ── Transitions ─────────────────────────────────────────────────────────
    addTransition: (tData) => {
      const id = `trans_${Date.now()}`;
      set((s) => ({ transitions: [...s.transitions, { ...tData, id }] }));
    },
    removeTransition: (id) => set((s) => ({
      transitions: s.transitions.filter((t) => t.id !== id),
    })),

    // ── Playback ────────────────────────────────────────────────────────────
    setCurrentTime: (t) => set({ currentTime: Math.max(0, t) }),
    setPlaying: (v) => set({ playing: v }),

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
    updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
  }))
);
