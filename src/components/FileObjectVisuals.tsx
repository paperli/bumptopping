import React, { useRef } from 'react';
import { Text, TorusKnot, Icosahedron, Box, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { FileData } from '../types';
import { useGeneratedTexture } from '../hooks/useGeneratedTexture';

interface FileObjectVisualsProps {
  file: FileData;
  meshRef: React.RefObject<THREE.Group>;
}

/**
 * Shared file object visuals (used by both AR and Desktop modes)
 */
export const FileObjectVisuals: React.FC<FileObjectVisualsProps> = ({ file, meshRef }) => {
  const texture = useGeneratedTexture(file.type, file.color);

  return (
    <group ref={meshRef}>
      {file.type === 'model' ? (
        <group>
          <Icosahedron args={[0.3, 0]} castShadow>
            <meshStandardMaterial color={file.color} roughness={0.2} metalness={0.8} />
          </Icosahedron>
          <TorusKnot args={[0.2, 0.05, 64, 8]} position={[0, 0, 0]} castShadow>
            <meshStandardMaterial color="white" />
          </TorusKnot>
        </group>
      ) : file.type === 'video' ? (
        <RoundedBox args={[file.scale[0], file.scale[1], file.scale[2]]} radius={0.05} castShadow>
          <meshStandardMaterial color="#222" />
          <mesh position={[0, 0, file.scale[2] / 2 + 0.001]}>
            <planeGeometry args={[file.scale[0] * 0.9, file.scale[1] * 0.9]} />
            <meshBasicMaterial color="black" />
          </mesh>
          <Text position={[0, 0, file.scale[2] / 2 + 0.01]} fontSize={0.2} color="white">
            ▶ PLAY
          </Text>
        </RoundedBox>
      ) : (
        <Box args={[file.scale[0], file.scale[1], file.scale[2]]} castShadow>
          <meshStandardMaterial map={texture} />
        </Box>
      )}
    </group>
  );
};
