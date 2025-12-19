import React from 'react';
import { TorusKnot, Icosahedron, Box, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { FileData } from '../types';
import { useGeneratedTexture } from '../hooks/useGeneratedTexture';

interface FileObjectVisualsProps {
  file: FileData;
  meshRef?: React.RefObject<THREE.Group>;
}

/**
 * Shared file object visuals (used by both AR and Desktop modes)
 */
export const FileObjectVisuals: React.FC<FileObjectVisualsProps> = ({ file, meshRef }) => {
  const texture = useGeneratedTexture(file.type, file.color);

  // Debug logging
  React.useEffect(() => {
    console.log(`🎨 Rendering ${file.name}: type=${file.type}, scale=[${file.scale.join(', ')}], color=${file.color}`);
  }, [file.name, file.type, file.scale, file.color]);

  return (
    <group ref={meshRef}>
      {file.type === 'model' ? (
        <group scale={[file.scale[0], file.scale[1], file.scale[2]]}>
          <Icosahedron args={[1.5, 0]} castShadow>
            <meshStandardMaterial color={file.color} roughness={0.2} metalness={0.8} />
          </Icosahedron>
          <TorusKnot args={[1.25, 0.4, 64, 8]} position={[0, 0, 0]} castShadow>
            <meshStandardMaterial
              color={file.color}
              emissive={file.color}
              emissiveIntensity={0.4}
              roughness={0.3}
              metalness={0.7}
            />
          </TorusKnot>
        </group>
      ) : file.type === 'video' ? (
        <RoundedBox args={[file.scale[0], file.scale[1], file.scale[2]]} radius={0.05} castShadow>
          <meshStandardMaterial color="#2a2a2a" />
          <mesh position={[0, 0, file.scale[2] / 2 + 0.001]}>
            <planeGeometry args={[file.scale[0] * 0.9, file.scale[1] * 0.9]} />
            <meshBasicMaterial color="#1a1a2e" />
          </mesh>
          {/* Play icon triangle - replaces Html */}
          <mesh position={[0, 0, file.scale[2] / 2 + 0.01]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.08, 0.12, 3]} />
            <meshBasicMaterial color="#ff6b6b" emissive="#ff6b6b" emissiveIntensity={0.8} />
          </mesh>
        </RoundedBox>
      ) : (
        <Box args={[file.scale[0], file.scale[1], file.scale[2]]} castShadow>
          <meshStandardMaterial
            map={texture}
            emissive={file.type === 'audio' ? file.color : '#000000'}
            emissiveIntensity={file.type === 'audio' ? 0.5 : 0}
          />
        </Box>
      )}
    </group>
  );
};
