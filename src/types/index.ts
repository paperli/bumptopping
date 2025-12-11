// Type definitions for BumpTop

export type FileType = 'image' | 'text' | 'audio' | 'model' | 'video';

export interface FileData {
  id: string;
  name: string;
  type: FileType;
  color: string;
  scale: [number, number, number];
}

export interface DragContextType {
  isDragging: boolean;
  setIsDragging: (dragging: boolean) => void;
}
