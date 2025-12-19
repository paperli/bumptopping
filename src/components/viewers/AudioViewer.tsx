import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

interface AudioViewerProps {
  audio: HTMLAudioElement;
  width?: number;
  height?: number;
}

/**
 * AudioViewer component - Displays audio playback controls with visual feedback
 *
 * @param audio - HTML audio element to control
 * @param width - Width of the display (default: 0.4)
 * @param height - Height of the display (default: 0.3)
 */
export const AudioViewer: React.FC<AudioViewerProps> = ({
  audio,
  width = 0.4,
  height = 0.3,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const visualizerRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleLoadedMetadata = () => setDuration(audio.duration);

    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);

    // Set initial duration if already loaded
    if (audio.duration) {
      setDuration(audio.duration);
    }

    return () => {
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
    };
  }, [audio]);

  const togglePlayPause = () => {
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(error => {
        console.error('Error playing audio:', error);
      });
    }
  };

  const formatTime = (seconds: number) => {
    if (!isFinite(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Animate visualizer based on playback
  useFrame(() => {
    if (visualizerRef.current && isPlaying) {
      // Simple pulsing animation (in real app, could use Web Audio API for real-time analysis)
      const scale = 1 + Math.sin(Date.now() * 0.005) * 0.1;
      visualizerRef.current.scale.set(scale, scale, 1);
    } else if (visualizerRef.current) {
      visualizerRef.current.scale.set(1, 1, 1);
    }
  });

  // Background visualization texture
  const visualizerTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 384;
    const ctx = canvas.getContext('2d');

    if (!ctx) return null;

    // Gradient background
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#FF6600');
    gradient.addColorStop(1, '#FF9933');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw waveform-like pattern
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x < canvas.width; x += 10) {
      const y = canvas.height / 2 + Math.sin(x * 0.05) * 50;
      if (x === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    return texture;
  }, []);

  if (!visualizerTexture) return null;

  return (
    <group>
      {/* Visualizer background */}
      <mesh ref={visualizerRef} castShadow receiveShadow>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          map={visualizerTexture}
          side={THREE.DoubleSide}
          emissive="#FF6600"
          emissiveIntensity={isPlaying ? 0.3 : 0}
        />
      </mesh>

      {/* Frame border */}
      <lineSegments>
        <edgesGeometry
          attach="geometry"
          args={[new THREE.PlaneGeometry(width, height)]}
        />
        <lineBasicMaterial color="#FF6600" linewidth={2} />
      </lineSegments>

      {/* Audio icon */}
      <mesh position={[0, 0, 0.01]}>
        <circleGeometry args={[0.06, 32]} />
        <meshBasicMaterial color={isPlaying ? '#ffffff' : '#ffcc99'} />
      </mesh>

      {/* Playback controls */}
      <Html position={[0, -height / 2 - 0.05, 0]} center>
        <div style={{
          background: 'rgba(255, 102, 0, 0.9)',
          padding: '8px 16px',
          borderRadius: '8px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '4px',
          pointerEvents: 'auto',
          minWidth: '200px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={togglePlayPause}
              style={{
                background: 'white',
                border: 'none',
                color: '#FF6600',
                fontSize: '20px',
                cursor: 'pointer',
                padding: '4px 12px',
                borderRadius: '4px',
              }}
            >
              {isPlaying ? '⏸' : '▶'}
            </button>
            <span style={{ color: 'white', fontSize: '12px', fontFamily: 'monospace' }}>
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>
        </div>
      </Html>
    </group>
  );
};
