import React, { useMemo } from 'react';
import * as THREE from 'three';

interface TextViewerProps {
  text: string;
  width?: number;
  height?: number;
}

/**
 * TextViewer component - Displays text content on a 3D plane
 * Renders text to a canvas texture for AR compatibility
 *
 * @param text - Text content to display
 * @param width - Width of the display plane (default: 0.4)
 * @param height - Height of the display plane (default: 0.5)
 */
export const TextViewer: React.FC<TextViewerProps> = ({
  text,
  width = 0.4,
  height = 0.5,
}) => {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1280;
    const ctx = canvas.getContext('2d');

    if (!ctx) return null;

    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Text styling
    ctx.fillStyle = '#000000';
    ctx.font = '24px monospace';
    ctx.textBaseline = 'top';

    // Word wrap and render text
    const lines = text.split('\n');
    const maxWidth = canvas.width - 40; // 20px padding on each side
    let y = 20; // Start with 20px top padding
    const lineHeight = 32;

    for (const line of lines) {
      const words = line.split(' ');
      let currentLine = '';

      for (const word of words) {
        const testLine = currentLine + (currentLine ? ' ' : '') + word;
        const metrics = ctx.measureText(testLine);

        if (metrics.width > maxWidth && currentLine) {
          ctx.fillText(currentLine, 20, y);
          y += lineHeight;
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }

      if (currentLine) {
        ctx.fillText(currentLine, 20, y);
        y += lineHeight;
      }

      // Stop if we run out of canvas space
      if (y > canvas.height - lineHeight) {
        ctx.fillText('...', 20, y);
        break;
      }
    }

    const canvasTexture = new THREE.CanvasTexture(canvas);
    canvasTexture.minFilter = THREE.LinearFilter;
    canvasTexture.magFilter = THREE.LinearFilter;

    return canvasTexture;
  }, [text]);

  if (!texture) return null;

  return (
    <group>
      {/* Text display plane */}
      <mesh castShadow receiveShadow>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial
          map={texture}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      {/* Frame border */}
      <lineSegments>
        <edgesGeometry
          attach="geometry"
          args={[new THREE.PlaneGeometry(width, height)]}
        />
        <lineBasicMaterial color="#666666" linewidth={2} />
      </lineSegments>
    </group>
  );
};
