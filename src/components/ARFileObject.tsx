import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Interactive } from '@react-three/xr';
import { useBox } from '@react-three/cannon';
import * as THREE from 'three';
import type { FileData } from '../types';
import { FileObjectVisuals } from './FileObjectVisuals';

interface ARFileObjectProps {
  file: FileData;
  position: [number, number, number];
}

/**
 * AR Mode FileObject (uses Interactive from @react-three/xr)
 */
export const ARFileObject: React.FC<ARFileObjectProps> = ({ file, position }) => {
  const boxConfig = useMemo(() => ({
    mass: 1,
    position,
    args: file.scale,
    linearDamping: 0.5,
    angularDamping: 0.5,
  }), [position, file.scale]);

  const [ref, api] = useBox(() => boxConfig);

  // Track if physics API is ready (cannon.js sometimes has delayed initialization)
  const [physicsReady, setPhysicsReady] = useState(false);

  useEffect(() => {
    // Wait for physics API to be fully ready
    if (!api) return;

    // Give physics world time to initialize
    const timer = setTimeout(() => {
      try {
        // Test if API methods are accessible
        if (api.velocity && api.position && api.angularVelocity && api.wakeUp) {
          setPhysicsReady(true);
        }
      } catch (e) {
        console.warn('Physics API not ready:', e);
      }
    }, 50); // Small delay to ensure physics world is initialized

    return () => clearTimeout(timer);
  }, [api]);

  const [hovered, setHover] = useState(false);
  const [activeController, setActiveController] = useState<any>(null);
  const meshRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    // Model Animation
    if (file.type === 'model' && meshRef.current) {
      meshRef.current.rotation.y += delta * 0.5;
      meshRef.current.rotation.x += delta * 0.2;
    }

    // Drag Logic using standard spring physics towards controller
    if (activeController && ref.current && physicsReady) {
      try {
        const controller = activeController;
        const controllerPos = new THREE.Vector3();
        controller.getWorldPosition(controllerPos);

        const currentPos = new THREE.Vector3();
        ref.current.getWorldPosition(currentPos);

        const direction = controllerPos.clone().sub(currentPos);
        const dist = direction.length();

        // More aggressive spring for better following
        const targetVel = direction.normalize().multiplyScalar(dist * 20);

        // NO LOGGING IN USEFRAME - causes freeze!
        // Set velocity to follow controller
        api.velocity.set(targetVel.x, targetVel.y, targetVel.z);
        // Also reduce angular velocity to prevent spinning
        api.angularVelocity.set(0, 0, 0);
      } catch (error) {
        console.error('Error during drag:', error);
      }
    }
  });

  const onSelectStart = (e: any) => {
    console.log('✓ Selected:', file.name);

    if (!physicsReady) {
      console.warn('✗ Physics not ready yet');
      return;
    }

    if (e.target) {
      setActiveController(e.target);
      api.wakeUp();
    } else {
      console.warn('✗ No controller in event!');
    }

    e.stopPropagation();
  };

  const onSelectEnd = (e: any) => {
    console.log('✓ Released:', file.name);
    setActiveController(null);
    e.stopPropagation();
  };

  return (
    <group ref={ref}>
      <Interactive
        onSelectStart={onSelectStart}
        onSelectEnd={onSelectEnd}
        onHover={() => setHover(true)}
        onBlur={() => setHover(false)}
      >
        {/* Large invisible interaction mesh - easier to select */}
        <mesh visible={false}>
          <boxGeometry args={[
            file.scale[0] * 1.5,
            file.scale[1] * 1.5,
            file.scale[2] * 1.5
          ]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>

        {/* Hover indicator - YELLOW */}
        {hovered && (
          <mesh>
            <boxGeometry args={[
              file.scale[0] + 0.05,
              file.scale[1] + 0.05,
              file.scale[2] + 0.05
            ]} />
            <meshBasicMaterial
              color="#ffff00"
              emissive="#ffff00"
              emissiveIntensity={0.5}
              wireframe
            />
          </mesh>
        )}

        {/* Active drag indicator - BRIGHT GREEN */}
        {activeController && (
          <>
            <mesh>
              <boxGeometry args={[
                file.scale[0] + 0.1,
                file.scale[1] + 0.1,
                file.scale[2] + 0.1
              ]} />
              <meshBasicMaterial
                color="#00ff00"
                emissive="#00ff00"
                emissiveIntensity={1.0}
                wireframe
              />
            </mesh>
            {/* Add a bright sphere on top to make it VERY obvious */}
            <mesh position={[0, file.scale[1] / 2 + 0.2, 0]}>
              <sphereGeometry args={[0.08]} />
              <meshBasicMaterial
                color="#00ff00"
                emissive="#00ff00"
                emissiveIntensity={2.0}
              />
            </mesh>
          </>
        )}

        <FileObjectVisuals file={file} meshRef={meshRef} />
      </Interactive>
    </group>
  );
};
