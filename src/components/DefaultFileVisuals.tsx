import React from 'react';
import { Box, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { FileData } from '../types';
import { useGeneratedTexture } from '../hooks/useGeneratedTexture';

interface DefaultFileVisualsProps {
  file: FileData;
  meshRef?: React.RefObject<THREE.Group>;
}

/**
 * Dedicated component for DEFAULT file type visuals
 * Handles: image, text, video, pdf, code, archive, unknown
 */
export const DefaultFileVisuals: React.FC<DefaultFileVisualsProps> = ({ file, meshRef }) => {
  const texture = useGeneratedTexture(file.type, file.color);

  // Debug logging
  React.useEffect(() => {
    console.log(`🎨 [DEFAULT] Rendering ${file.name}: type=${file.type}, scale=[${file.scale.join(', ')}], color=${file.color}`);
  }, [file.name, file.type, file.scale, file.color]);

  return (
    <group ref={meshRef}>
      {file.type === 'video' ? (
        <RoundedBox args={[file.scale[0], file.scale[1], file.scale[2]]} radius={0.05} castShadow>
          <meshStandardMaterial color="#2a2a2a" />
          <mesh position={[0, 0, file.scale[2] / 2 + 0.001]}>
            <planeGeometry args={[file.scale[0] * 0.9, file.scale[1] * 0.9]} />
            <meshBasicMaterial color="#1a1a2e" />
          </mesh>
          {/* Play icon triangle */}
          <mesh position={[0, 0, file.scale[2] / 2 + 0.01]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.08, 0.12, 3]} />
            <meshBasicMaterial color="#ff6b6b" emissive="#ff6b6b" emissiveIntensity={0.8} />
          </mesh>
        </RoundedBox>
      ) : (
        <Box args={[file.scale[0], file.scale[1], file.scale[2]]} castShadow>
          <meshStandardMaterial map={texture} />
        </Box>
      )}
    </group>
  );
};
