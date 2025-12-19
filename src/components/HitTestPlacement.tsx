// Manual hit-test placement (fallback for when plane detection isn't available)
import React, { useState, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useHitTest, useXR } from '@react-three/xr';

interface HitTestPlacementProps {
  onDeskPlaced: (position: THREE.Vector3) => void;
  enabled?: boolean;
}

export const HitTestPlacement: React.FC<HitTestPlacementProps> = ({
  onDeskPlaced,
  enabled = true
}) => {
  const [deskPlaced, setDeskPlaced] = useState(false);
  const [hitTestAvailable, setHitTestAvailable] = useState(false);
  const hitTestRef = useRef<THREE.Group>(null);
  const { controllers } = useXR();

  // Use hit-test to place reticle
  useHitTest((hitMatrix) => {
    if (!deskPlaced && hitTestRef.current && enabled) {
      setHitTestAvailable(true);
      hitTestRef.current.visible = true;
      hitMatrix.decompose(
        hitTestRef.current.position,
        hitTestRef.current.quaternion,
        hitTestRef.current.scale
      );
    }
  });

  // Handle controller select to place desk
  useEffect(() => {
    if (!enabled || deskPlaced) {
      return;
    }

    const onSelect = () => {
      if (!deskPlaced && hitTestRef.current && hitTestRef.current.visible) {
        const pos = new THREE.Vector3();
        hitTestRef.current.getWorldPosition(pos);
        console.log('✅ Desktop placed via hit-test at:', pos);
        setDeskPlaced(true);
        onDeskPlaced(pos);
      }
    };

    controllers.forEach(c => c.controller.addEventListener('select', onSelect));
    return () => controllers.forEach(c => c.controller.removeEventListener('select', onSelect));
  }, [controllers, deskPlaced, enabled, onDeskPlaced]);

  // Log hit-test availability
  useEffect(() => {
    if (enabled) {
      console.log('Hit-test placement enabled');
    }
  }, [enabled]);

  if (!enabled || deskPlaced) {
    return null;
  }

  return (
    <group ref={hitTestRef} visible={false}>
      {/* Reticle ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.05, 0.08, 32]} />
        <meshBasicMaterial color="white" />
      </mesh>

      {/* Pulsing center indicator - replaces Html text */}
      <mesh position={[0, 0.1, 0]}>
        <sphereGeometry args={[0.03]} />
        <meshBasicMaterial
          color="#ffffff"
          emissive="#ffffff"
          emissiveIntensity={1.5}
        />
      </mesh>
    </group>
  );
};
