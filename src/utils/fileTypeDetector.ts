import type { FileType } from '../types';

interface FileTypeConfig {
  extensions: string[];
  mimeTypes?: string[];
  defaultColor: string;
  defaultScale: [number, number, number];
}

const FILE_TYPE_CONFIG: Record<FileType, FileTypeConfig> = {
  image: {
    extensions: ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg', '.ico'],
    mimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'],
    defaultColor: '#FF6B6B',
    defaultScale: [0.2, 0.2, 0.02],
  },
  text: {
    extensions: ['.txt', '.md', '.doc', '.docx', '.rtf'],
    mimeTypes: ['text/plain', 'text/markdown', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    defaultColor: '#4ECDC4',
    defaultScale: [0.15, 0.2, 0.04],
  },
  audio: {
    extensions: ['.mp3', '.wav', '.ogg', '.m4a', '.flac', '.aac'],
    mimeTypes: ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4'],
    defaultColor: '#FF9F1C',
    defaultScale: [0.25, 0.25, 0.25],  // Increased from 0.15 for better visibility
  },
  video: {
    extensions: ['.mp4', '.webm', '.mov', '.avi', '.mkv', '.flv'],
    mimeTypes: ['video/mp4', 'video/webm', 'video/quicktime'],
    defaultColor: '#1A535C',
    defaultScale: [0.2, 0.15, 0.02],
  },
  model: {
    extensions: ['.obj', '.glb', '.gltf', '.fbx', '.dae', '.stl'],
    mimeTypes: ['model/gltf-binary', 'model/gltf+json'],
    defaultColor: '#FFE66D',
    defaultScale: [0.35, 0.35, 0.35],  // Increased from 0.2 for better visibility
  },
  pdf: {
    extensions: ['.pdf'],
    mimeTypes: ['application/pdf'],
    defaultColor: '#E63946',
    defaultScale: [0.15, 0.2, 0.02],
  },
  code: {
    extensions: ['.js', '.ts', '.jsx', '.tsx', '.py', '.java', '.cpp', '.c', '.h', '.css', '.html', '.json', '.xml', '.yaml', '.yml'],
    mimeTypes: ['application/javascript', 'application/json', 'text/html', 'text/css'],
    defaultColor: '#457B9D',
    defaultScale: [0.15, 0.2, 0.02],
  },
  archive: {
    extensions: ['.zip', '.rar', '.7z', '.tar', '.gz', '.bz2'],
    mimeTypes: ['application/zip', 'application/x-rar-compressed', 'application/x-7z-compressed'],
    defaultColor: '#A8DADC',
    defaultScale: [0.15, 0.15, 0.15],
  },
  unknown: {
    extensions: [],
    mimeTypes: [],
    defaultColor: '#6C757D',
    defaultScale: [0.15, 0.15, 0.15],
  },
};

export function detectFileType(filename: string, mimeType?: string): FileType {
  const lowerFilename = filename.toLowerCase();
  const extension = getFileExtension(lowerFilename);

  // Try to detect by extension first
  for (const [type, config] of Object.entries(FILE_TYPE_CONFIG)) {
    if (config.extensions.some(ext => extension === ext)) {
      return type as FileType;
    }
  }

  // Fall back to MIME type if available
  if (mimeType) {
    const lowerMimeType = mimeType.toLowerCase();
    for (const [type, config] of Object.entries(FILE_TYPE_CONFIG)) {
      if (config.mimeTypes?.some(mime => lowerMimeType.includes(mime))) {
        return type as FileType;
      }
    }
  }

  return 'unknown';
}

export function getFileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  return lastDot >= 0 ? filename.substring(lastDot) : '';
}

export function getFileTypeConfig(type: FileType): FileTypeConfig {
  return FILE_TYPE_CONFIG[type] || FILE_TYPE_CONFIG.unknown;
}

export function getDefaultColor(type: FileType): string {
  return getFileTypeConfig(type).defaultColor;
}

export function getDefaultScale(type: FileType): [number, number, number] {
  return getFileTypeConfig(type).defaultScale;
}

export function isImageFile(filename: string): boolean {
  return detectFileType(filename) === 'image';
}

export function isVideoFile(filename: string): boolean {
  return detectFileType(filename) === 'video';
}

export function isAudioFile(filename: string): boolean {
  return detectFileType(filename) === 'audio';
}

export function isModelFile(filename: string): boolean {
  return detectFileType(filename) === 'model';
}

export function isTextFile(filename: string): boolean {
  return detectFileType(filename) === 'text' || detectFileType(filename) === 'code';
}
