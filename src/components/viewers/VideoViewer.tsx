import React, { useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';

interface VideoViewerProps {
  video: HTMLVideoElement;
  width?: number;
  height?: number;
}

/**
 * VideoViewer component - Displays video content on a 3D plane
 *
 * @param video - HTML video element to display
 * @param width - Width of the display plane (default: 0.4)
 * @param height - Height of the display plane (default: 0.3)
 */
export const VideoViewer: React.FC<VideoViewerProps> = ({
  video,
  width = 0.4,
  height = 0.3,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);

  const videoTexture = useMemo(() => {
    const texture = new THREE.VideoTexture(video);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.format = THREE.RGBFormat;
    return texture;
  }, [video]);

  useEffect(() => {
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);

    return () => {
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
    };
  }, [video]);

  const togglePlayPause = () => {
    if (isPlaying) {
      video.pause();
    } else {
      video.play().catch(error => {
        console.error('Error playing video:', error);
      });
    }
  };

  return (
    <group>
      {/* Video display plane */}
      <mesh castShadow receiveShadow>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          map={videoTexture}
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
        <lineBasicMaterial color="#ff6b6b" linewidth={2} />
      </lineSegments>

      {/* Playback controls */}
      <Html position={[0, -height / 2 - 0.05, 0]} center>
        <div style={{
          background: 'rgba(0, 0, 0, 0.7)',
          padding: '8px 16px',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          pointerEvents: 'auto',
        }}>
          <button
            onClick={togglePlayPause}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'white',
              fontSize: '20px',
              cursor: 'pointer',
              padding: '4px 8px',
            }}
          >
            {isPlaying ? '⏸' : '▶'}
          </button>
          <span style={{ color: 'white', fontSize: '12px', fontFamily: 'monospace' }}>
            {isPlaying ? 'Playing' : 'Paused'}
          </span>
        </div>
      </Html>
    </group>
  );
};
