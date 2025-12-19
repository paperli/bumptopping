import React from 'react';
import * as THREE from 'three';
import type { FileData } from '../types';
import { ModelFileVisuals } from './ModelFileVisuals';
import { AudioFileVisuals } from './AudioFileVisuals';
import { DefaultFileVisuals } from './DefaultFileVisuals';

interface FileObjectVisualsProps {
  file: FileData;
  meshRef?: React.RefObject<THREE.Group>;
}

/**
 * Router component for file object visuals
 * Delegates to specialized components based on file type
 * (Used by both AR and Desktop modes)
 */
export const FileObjectVisuals: React.FC<FileObjectVisualsProps> = ({ file, meshRef }) => {
  // Debug logging
  React.useEffect(() => {
    console.log(`🔀 [ROUTER] Routing ${file.name} to ${file.type} component`);
  }, [file.name, file.type]);

  // Route to appropriate specialized component
  if (file.type === 'model') {
    return <ModelFileVisuals file={file} meshRef={meshRef} />;
  }

  if (file.type === 'audio') {
    return <AudioFileVisuals file={file} meshRef={meshRef} />;
  }

  // Default: handles image, text, video, pdf, code, archive, unknown
  return <DefaultFileVisuals file={file} meshRef={meshRef} />;
};
