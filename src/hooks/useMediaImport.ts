import { useCallback } from 'react';
import { useEditorStore } from '../store/editorStore';
import {
  generateVideoThumbnail,
  generateImageThumbnail,
  getVideoDuration,
  getAudioDuration,
} from '../utils';
import type { ClipType, MediaAsset } from '../types';

const ACCEPTED_MIME: Record<string, ClipType> = {
  'video/mp4':        'video',
  'video/webm':       'video',
  'video/ogg':        'video',
  'video/quicktime':  'video',
  'audio/mpeg':       'audio',
  'audio/mp3':        'audio',
  'audio/wav':        'audio',
  'audio/ogg':        'audio',
  'audio/aac':        'audio',
  'image/jpeg':       'image',
  'image/png':        'image',
  'image/gif':        'image',
  'image/webp':       'image',
};

let _nextAssetId = 1;

// Cache for object URLs to prevent leaks
const urlCache = new Map<string, string>();

export function useMediaImport() {
  const addAsset = useEditorStore((s) => s.addAsset);

  const importFiles = useCallback(async (files: FileList | File[]) => {
    const list = Array.from(files);
    for (const file of list) {
      const type: ClipType = ACCEPTED_MIME[file.type] ?? 'video';
      
      // Check if we already have a URL for this file
      const fileKey = `${file.name}-${file.size}-${file.lastModified}`;
      let url = urlCache.get(fileKey);
      
      if (!url) {
        url = URL.createObjectURL(file);
        urlCache.set(fileKey, url);
      }
      
      let duration = 3;
      let thumbnailUrl: string | undefined;
      let width: number | undefined;
      let height: number | undefined;

      try {
        if (type === 'video') {
          duration = await getVideoDuration(file);
          thumbnailUrl = await generateVideoThumbnail(file);
        } else if (type === 'audio') {
          duration = await getAudioDuration(file);
        } else if (type === 'image') {
          thumbnailUrl = await generateImageThumbnail(file);
          // get natural dimensions
          await new Promise<void>((res) => {
            const img = new Image();
            img.onload = () => { width = img.naturalWidth; height = img.naturalHeight; res(); };
            img.onerror = () => res();
            img.src = url;
          });
        }
      } catch {
        // best-effort — keep defaults
      }

      const asset: MediaAsset = {
        id: `asset_${_nextAssetId++}`,
        name: file.name,
        type,
        file,  // Keep reference for potential re-export
        url,
        duration,
        thumbnailUrl,
        width,
        height,
      };
      addAsset(asset);
    }
  }, [addAsset]);

  const clearUrlCache = useCallback(() => {
    urlCache.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // URL may already be revoked
      }
    });
    urlCache.clear();
  }, []);

  return { importFiles, clearUrlCache };
}
