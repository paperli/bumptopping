import React from 'react';
import * as THREE from 'three';

interface ImageViewerProps {
  texture: THREE.Texture;
  width?: number;
  height?: number;
}

/**
 * ImageViewer component - Displays an image texture on a 3D plane
 *
 * @param texture - Three.js texture to display
 * @param width - Width of the display plane (default: 0.4)
 * @param height - Height of the display plane (default: 0.4)
 */
export const ImageViewer: React.FC<ImageViewerProps> = ({
  texture,
  width = 0.4,
  height = 0.4,
}) => {
  return (
    <group>
      {/* Main image plane */}
      <mesh castShadow receiveShadow>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial
          map={texture}
          side={THREE.DoubleSide}
          transparent={texture.format === THREE.RGBAFormat}
          toneMapped={false}
        />
      </mesh>

      {/* Frame border */}
      <lineSegments>
        <edgesGeometry
          attach="geometry"
          args={[new THREE.PlaneGeometry(width, height)]}
        />
        <lineBasicMaterial color="#ffffff" linewidth={2} />
      </lineSegments>
    </group>
  );
};
