import React from 'react';
import { usePlane } from '@react-three/cannon';
import * as THREE from 'three';

interface DesktopBoundariesProps {
  width?: number;
  depth?: number;
}

/**
 * Physics boundaries to keep files within desktop area
 */
export const DesktopBoundaries: React.FC<DesktopBoundariesProps> = ({ width = 2.0, depth = 1.5 }) => {
  usePlane(() => ({ position: [0, 0, -depth / 2], rotation: [0, 0, 0] }));
  usePlane(() => ({ position: [0, 0, depth / 2], rotation: [0, Math.PI, 0] }));
  usePlane(() => ({ position: [-width / 2, 0, 0], rotation: [0, Math.PI / 2, 0] }));
  usePlane(() => ({ position: [width / 2, 0, 0], rotation: [0, -Math.PI / 2, 0] }));
  return null;
};

interface VirtualDesktopProps {
  position: THREE.Vector3;
}

/**
 * Virtual desktop surface with grid and boundaries
 */
export const VirtualDesktop: React.FC<VirtualDesktopProps> = ({ position }) => {
  usePlane(() => ({
    position: [position.x, position.y, position.z],
    rotation: [-Math.PI / 2, 0, 0],
    material: { friction: 0.1, restitution: 0.5 }
  }));

  return (
    <group position={position}>
      <DesktopBoundaries />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[2.0, 1.5]} />
        <meshStandardMaterial
          color="#aaddff"
          transparent
          opacity={0.3}
          metalness={0.5}
          roughness={0.1}
        />
      </mesh>
      <gridHelper args={[2.0, 20, 0xffffff, 0xffffff]} position={[0, 0.001, 0]} />
    </group>
  );
};
