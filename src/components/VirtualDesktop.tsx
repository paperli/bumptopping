import React from 'react';
import { usePlane } from '@react-three/cannon';
import * as THREE from 'three';

interface DesktopBoundariesProps {
  position: THREE.Vector3;
  width?: number;
  depth?: number;
}

/**
 * Physics boundaries to keep files within desktop area
 * IMPORTANT: Physics bodies use absolute world positions, not relative to group!
 */
export const DesktopBoundaries: React.FC<DesktopBoundariesProps> = ({
  position,
  width = 2.0,
  depth = 1.5
}) => {
  const { x, y, z } = position;

  console.log('Creating boundaries at:', { x, y, z, width, depth });

  // Back wall
  usePlane(() => ({
    position: [x, y, z - depth / 2],
    rotation: [0, 0, 0]
  }));

  // Front wall
  usePlane(() => ({
    position: [x, y, z + depth / 2],
    rotation: [0, Math.PI, 0]
  }));

  // Left wall
  usePlane(() => ({
    position: [x - width / 2, y, z],
    rotation: [0, Math.PI / 2, 0]
  }));

  // Right wall
  usePlane(() => ({
    position: [x + width / 2, y, z],
    rotation: [0, -Math.PI / 2, 0]
  }));

  return null;
};

interface VirtualDesktopProps {
  position: THREE.Vector3;
}

/**
 * Virtual desktop surface with grid and boundaries
 */
export const VirtualDesktop: React.FC<VirtualDesktopProps> = ({ position }) => {
  console.log('VirtualDesktop created at:', position);

  // Desktop floor - physics body at absolute position
  usePlane(() => ({
    position: [position.x, position.y, position.z],
    rotation: [-Math.PI / 2, 0, 0],
    material: { friction: 0.1, restitution: 0.5 }
  }));

  return (
    <group position={position}>
      {/* Pass position to boundaries so they're created at the right location */}
      <DesktopBoundaries position={position} />

      {/* Visual desktop */}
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
