// Type definitions for BumpTop
import * as THREE from 'three';

export type FileType = 'image' | 'text' | 'audio' | 'model' | 'video' | 'pdf' | 'code' | 'archive' | 'unknown';

export interface FileMetadata {
  id: string;
  name: string;
  type: FileType;
  path: string;
  size: number;
  extension: string;
  mimeType?: string;
  createdAt: Date;
  modifiedAt: Date;
  thumbnail?: string;
}

export interface FileData extends FileMetadata {
  color: string;
  scale: [number, number, number];
  content?: Blob | string;
}

export interface DragContextType {
  isDragging: boolean;
  setIsDragging: (dragging: boolean) => void;
}

// WebXR Plane Detection Types
export interface PlaneDetectionResult {
  plane: XRPlane;
  position: THREE.Vector3;
  confidence: number;
}

export type PlacementMethod = 'plane' | 'hittest' | 'fallback';

export interface DeskPlacementState {
  position: THREE.Vector3 | null;
  method: PlacementMethod | null;
  timestamp: number;
}

// File System Provider Types
export interface FileSystemProvider {
  name: string;
  type: 'local' | 'cloud' | 'mock';

  initialize(): Promise<void>;
  listFiles(path?: string): Promise<FileData[]>;
  getFile(id: string): Promise<FileData>;
  createFile(file: Partial<FileData>): Promise<FileData>;
  updateFile(id: string, updates: Partial<FileData>): Promise<FileData>;
  deleteFile(id: string): Promise<void>;
  getFileContent(id: string): Promise<Blob | string>;
  isAvailable(): boolean;
}

export interface FileSystemContextType {
  provider: FileSystemProvider | null;
  files: FileData[];
  loading: boolean;
  error: string | null;

  setProvider: (provider: FileSystemProvider) => Promise<void>;
  refreshFiles: () => Promise<void>;
  getFile: (id: string) => Promise<FileData>;
  createFile: (file: Partial<FileData>) => Promise<FileData>;
  updateFile: (id: string, updates: Partial<FileData>) => Promise<FileData>;
  deleteFile: (id: string) => Promise<void>;
}
