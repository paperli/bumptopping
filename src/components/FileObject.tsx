import React from 'react';
import type { FileData } from '../types';
import { ARFileObject } from './ARFileObject';
import { DesktopFileObject } from './DesktopFileObject';

interface FileObjectProps {
  file: FileData;
  position: [number, number, number];
  isDesktop?: boolean;
}

/**
 * Main FileObject component - chooses AR or Desktop version
 */
export const FileObject: React.FC<FileObjectProps> = ({ file, position, isDesktop = false }) => {
  if (isDesktop) {
    return <DesktopFileObject file={file} position={position} />;
  }
  return <ARFileObject file={file} position={position} />;
};
