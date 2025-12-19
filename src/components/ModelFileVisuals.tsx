import React from 'react';
import { TorusKnot, Icosahedron } from '@react-three/drei';
import * as THREE from 'three';
import type { FileData } from '../types';

interface ModelFileVisualsProps {
  file: FileData;
  meshRef?: React.RefObject<THREE.Group>;
}

/**
 * Dedicated component for MODEL file type visuals
 * Renders TorusKnot + Icosahedron geometry
 */
export const ModelFileVisuals: React.FC<ModelFileVisualsProps> = ({ file, meshRef }) => {
  return (
    <group ref={meshRef}>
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
    </group>
  );
};
