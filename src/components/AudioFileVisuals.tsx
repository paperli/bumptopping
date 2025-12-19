import React from 'react';
import { Box } from '@react-three/drei';
import * as THREE from 'three';
import type { FileData } from '../types';
import { useGeneratedTexture } from '../hooks/useGeneratedTexture';

interface AudioFileVisualsProps {
  file: FileData;
  meshRef?: React.RefObject<THREE.Group>;
}

/**
 * Dedicated component for AUDIO file type visuals
 * Renders Box with emissive glow
 */
export const AudioFileVisuals: React.FC<AudioFileVisualsProps> = ({ file, meshRef }) => {
  const texture = useGeneratedTexture(file.type, file.color);

  return (
    <group ref={meshRef}>
      <Box args={[file.scale[0], file.scale[1], file.scale[2]]} castShadow>
        <meshStandardMaterial
          map={texture}
          emissive={file.color}
          emissiveIntensity={0.5}
        />
      </Box>
    </group>
  );
};
