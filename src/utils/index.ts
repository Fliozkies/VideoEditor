/** Format seconds as HH:MM:SS:FF (frames at given fps) */
export function formatTimecode(seconds: number, fps = 30): string {
  const totalFrames = Math.floor(seconds * fps);
  const frames = totalFrames % fps;
  const totalSec = Math.floor(totalFrames / fps);
  const secs = totalSec % 60;
  const mins = Math.floor(totalSec / 60) % 60;
  const hrs  = Math.floor(totalSec / 3600);
  return [
    String(hrs).padStart(2, '0'),
    String(mins).padStart(2, '0'),
    String(secs).padStart(2, '0'),
    String(frames).padStart(2, '0'),
  ].join(':');
}

/** Format seconds as M:SS */
export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Generate a video thumbnail at a given time offset */
export function generateVideoThumbnail(
  file: File,
  seekTo = 0.5,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.src = url;
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.preload = 'metadata';

    video.addEventListener('loadedmetadata', () => {
      video.currentTime = Math.min(seekTo, video.duration * 0.1);
    });

    video.addEventListener('seeked', () => {
      const canvas = document.createElement('canvas');
      canvas.width  = 160;
      canvas.height = 90;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    });

    video.addEventListener('error', () => {
      URL.revokeObjectURL(url);
      reject(new Error('Thumbnail generation failed'));
    });
  });
}

/** Generate a thumbnail for an image file */
export function generateImageThumbnail(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width  = 160;
      canvas.height = 90;
      const ctx = canvas.getContext('2d')!;
      // letterbox
      const scale = Math.min(160 / img.width, 90 / img.height);
      const w = img.width  * scale;
      const h = img.height * scale;
      ctx.fillStyle = '#111';
      ctx.fillRect(0, 0, 160, 90);
      ctx.drawImage(img, (160 - w) / 2, (90 - h) / 2, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(); };
    img.src = url;
  });
}

/** Get video duration from a File */
export function getVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.src = url;
    video.preload = 'metadata';
    video.addEventListener('loadedmetadata', () => {
      URL.revokeObjectURL(url);
      resolve(video.duration);
    });
    video.addEventListener('error', () => { URL.revokeObjectURL(url); reject(); });
  });
}

/** Get audio duration from a File */
export function getAudioDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const audio = document.createElement('audio');
    audio.src = url;
    audio.preload = 'metadata';
    audio.addEventListener('loadedmetadata', () => {
      URL.revokeObjectURL(url);
      resolve(audio.duration);
    });
    audio.addEventListener('error', () => { URL.revokeObjectURL(url); reject(); });
  });
}

/** Clamp a value between min and max */
export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** Linear interpolation between keyframes */
export function interpolateKeyframes(
  keyframes: { time: number; value: number }[],
  t: number,
): number {
  if (keyframes.length === 0) return 1;
  if (keyframes.length === 1) return keyframes[0].value;
  const sorted = [...keyframes].sort((a, b) => a.time - b.time);
  if (t <= sorted[0].time) return sorted[0].value;
  if (t >= sorted[sorted.length - 1].time) return sorted[sorted.length - 1].value;
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i], b = sorted[i + 1];
    if (t >= a.time && t <= b.time) {
      const p = (t - a.time) / (b.time - a.time);
      return a.value + (b.value - a.value) * p;
    }
  }
  return 1;
}
