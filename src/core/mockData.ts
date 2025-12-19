import type { FileData } from '../types';

export const MOCK_FILES: FileData[] = [
  { id: '1', name: 'vacation.jpg', type: 'image', color: '#FF6B6B', scale: [0.2, 0.2, 0.02] },
  { id: '2', name: 'report.docx', type: 'text', color: '#4ECDC4', scale: [0.15, 0.2, 0.04] },
  { id: '3', name: 'project_alpha.obj', type: 'model', color: '#FFE66D', scale: [0.1, 0.1, 0.1] }, // Half size - 3D models don't need viewers
  { id: '4', name: 'meeting_notes.txt', type: 'text', color: '#F7FFF7', scale: [0.15, 0.2, 0.02] },
  { id: '5', name: 'demo_reel.mp4', type: 'video', color: '#1A535C', scale: [0.2, 0.15, 0.02] },
  { id: '6', name: 'song_idea.mp3', type: 'audio', color: '#FF9F1C', scale: [0.1, 0.1, 0.1] },
  { id: '7', name: 'sculpture_v2.glb', type: 'model', color: '#C2F9BB', scale: [0.09, 0.09, 0.09] }, // Half size - 3D models don't need viewers
];
