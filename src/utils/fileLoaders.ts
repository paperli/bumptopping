import * as THREE from 'three';
import type { FileData } from '../types';

/**
 * File loading utilities for different file types
 */

export interface LoadedContent {
  type: 'image' | 'text' | 'audio' | 'video' | 'model';
  data: THREE.Texture | string | HTMLAudioElement | HTMLVideoElement | null;
  error?: string;
}

/**
 * Load image file as Three.js texture
 */
export async function loadImageFile(file: FileData): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();

    // For mock files, use a generated texture
    if (!file.content) {
      // Create a colored texture as placeholder
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');

      if (ctx) {
        // Draw a gradient as placeholder
        const gradient = ctx.createLinearGradient(0, 0, 512, 512);
        gradient.addColorStop(0, file.color);
        gradient.addColorStop(1, '#ffffff');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 512, 512);

        // Add file name text
        ctx.fillStyle = '#000000';
        ctx.font = '32px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(file.name, 256, 256);
      }

      const texture = new THREE.CanvasTexture(canvas);
      resolve(texture);
      return;
    }

    // Load actual image content
    if (typeof file.content === 'string') {
      loader.load(
        file.content,
        (texture) => resolve(texture),
        undefined,
        (error) => reject(new Error(`Failed to load image: ${error}`))
      );
    } else {
      reject(new Error('Invalid image content'));
    }
  });
}

/**
 * Load text file content
 */
export async function loadTextFile(file: FileData): Promise<string> {
  if (!file.content) {
    // Return mock text content
    return `File: ${file.name}\nType: ${file.type}\nSize: ${formatFileSize(file.size)}\n\nThis is mock content for demonstration purposes.\n\nLorem ipsum dolor sit amet, consectetur adipiscing elit.\nSed do eiusmod tempor incididunt ut labore et dolore magna aliqua.\nUt enim ad minim veniam, quis nostrud exercitation ullamco laboris.\n\nNisi ut aliquip ex ea commodo consequat.\nDuis aute irure dolor in reprehenderit in voluptate velit esse.\nCillum dolore eu fugiat nulla pariatur.\n\nExcepteur sint occaecat cupidatat non proident, sunt in culpa qui.\nOfficia deserunt mollit anim id est laborum.`;
  }

  if (typeof file.content === 'string') {
    return file.content;
  }

  if (file.content instanceof Blob) {
    return await file.content.text();
  }

  throw new Error('Invalid text content');
}

/**
 * Load audio file
 */
export async function loadAudioFile(file: FileData): Promise<HTMLAudioElement> {
  const audio = new Audio();

  if (!file.content) {
    // For mock files, create a silent audio element
    // In a real implementation, this would load actual audio
    audio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
    return audio;
  }

  return new Promise((resolve, reject) => {
    if (typeof file.content === 'string') {
      audio.src = file.content;
    } else if (file.content instanceof Blob) {
      audio.src = URL.createObjectURL(file.content);
    } else {
      reject(new Error('Invalid audio content'));
      return;
    }

    audio.addEventListener('loadeddata', () => resolve(audio), { once: true });
    audio.addEventListener('error', () => reject(new Error('Failed to load audio')), { once: true });
  });
}

/**
 * Load video file
 */
export async function loadVideoFile(file: FileData): Promise<HTMLVideoElement> {
  const video = document.createElement('video');
  video.crossOrigin = 'anonymous';
  video.loop = true;
  video.muted = true; // Start muted for autoplay
  video.playsInline = true;

  if (!file.content) {
    // For mock files, create a test pattern video
    // In a real implementation, this would load actual video
    // Using a simple data URL with minimal video
    video.src = 'data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAAIZnJlZQAAAs1tZGF0AAACrgYF//+q3EXpvebZSLeWLNgg2SPu73gyNjQgLSBjb3JlIDE0OCByMjc0MyA1Yzg1ZTBhIC0gSC4yNjQvTVBFRy00IEFWQyBjb2RlYyAtIENvcHlsZWZ0IDIwMDMtMjAxNiAtIGh0dHA6Ly93d3cudmlkZW9sYW4ub3JnL3gyNjQuaHRtbCAtIG9wdGlvbnM6IGNhYmFjPTEgcmVmPTMgZGVibG9jaz0xOjA6MCBhbmFseXNlPTB4MzoweDExMyBtZT1oZXggc3VibWU9NyBwc3k9MSBwc3lfcmQ9MS4wMDowLjAwIG1peGVkX3JlZj0xIG1lX3JhbmdlPTE2IGNocm9tYV9tZT0xIHRyZWxsaXM9MSA4eDhkY3Q9MSBjcW09MCBkZWFkem9uZT0yMSwxMSBmYXN0X3Bza2lwPTEgY2hyb21hX3FwX29mZnNldD0tMiB0aHJlYWRzPTYgbG9va2FoZWFkX3RocmVhZHM9MSBzbGljZWRfdGhyZWFkcz0wIG5yPTAgZGVjaW1hdGU9MSBpbnRlcmxhY2VkPTAgYmx1cmF5X2NvbXBhdD0wIGNvbnN0cmFpbmVkX2ludHJhPTAgYmZyYW1lcz0zIGJfcHlyYW1pZD0yIGJfYWRhcHQ9MSBiX2JpYXM9MCBkaXJlY3Q9MSB3ZWlnaHRiPTEgb3Blbl9nb3A9MCB3ZWlnaHRwPTIga2V5aW50PTI1MCBrZXlpbnRfbWluPTI1IHNjZW5lY3V0PTQwIGludHJhX3JlZnJlc2g9MCByY19sb29rYWhlYWQ9NDAgcmM9Y3JmIG1idHJlZT0xIGNyZj0yMy4wIHFjb21wPTAuNjAgcXBtaW49MCBxcG1heD02OSBxcHN0ZXA9NCBpcF9yYXRpbz0xLjQwIGFxPTE6MS4wMACAAAAADmWIhAA3//728P4FNjuZQQAAAu5tb292AAAAbG12aGQAAAAAAAAAAAAAAAAAAAPoAAAAZAABAAABAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAACGHRyYWsAAABcdGtoZAAAAAMAAAAAAAAAAAAAAAEAAAAAAAAA';
    return video;
  }

  return new Promise((resolve, reject) => {
    if (typeof file.content === 'string') {
      video.src = file.content;
    } else if (file.content instanceof Blob) {
      video.src = URL.createObjectURL(file.content);
    } else {
      reject(new Error('Invalid video content'));
      return;
    }

    video.addEventListener('loadeddata', () => resolve(video), { once: true });
    video.addEventListener('error', () => reject(new Error('Failed to load video')), { once: true });
  });
}

/**
 * Load file content based on file type
 */
export async function loadFileContent(file: FileData): Promise<LoadedContent> {
  try {
    switch (file.type) {
      case 'image':
        return {
          type: 'image',
          data: await loadImageFile(file),
        };

      case 'text':
      case 'code':
        return {
          type: 'text',
          data: await loadTextFile(file),
        };

      case 'audio':
        return {
          type: 'audio',
          data: await loadAudioFile(file),
        };

      case 'video':
        return {
          type: 'video',
          data: await loadVideoFile(file),
        };

      case 'model':
        // Model loading will be implemented in Milestone 4
        return {
          type: 'model',
          data: null,
          error: 'Model loading not yet implemented',
        };

      default:
        return {
          type: 'text',
          data: `File: ${file.name}\nType: ${file.type}\nSize: ${formatFileSize(file.size)}\n\nPreview not available for this file type.`,
        };
    }
  } catch (error) {
    return {
      type: file.type as any,
      data: null,
      error: error instanceof Error ? error.message : 'Unknown error loading file',
    };
  }
}

/**
 * Format file size in human-readable format
 */
function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Cleanup loaded content (revoke object URLs, dispose textures, etc.)
 */
export function cleanupFileContent(content: LoadedContent): void {
  if (content.type === 'image' && content.data instanceof THREE.Texture) {
    content.data.dispose();
  }

  if (content.type === 'audio' && content.data instanceof HTMLAudioElement) {
    content.data.pause();
    if (content.data.src.startsWith('blob:')) {
      URL.revokeObjectURL(content.data.src);
    }
  }

  if (content.type === 'video' && content.data instanceof HTMLVideoElement) {
    content.data.pause();
    if (content.data.src.startsWith('blob:')) {
      URL.revokeObjectURL(content.data.src);
    }
  }
}
