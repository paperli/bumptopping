import React, { useState, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Interactive } from '@react-three/xr';
import { useBox } from '@react-three/cannon';
import { Text } from '@react-three/drei';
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
  const [ref, api] = useBox(() => ({
    mass: 1,
    position,
    args: file.scale,
    linearDamping: 0.5,
    angularDamping: 0.5,
  }));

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
    if (activeController) {
      const controller = activeController;
      const controllerPos = new THREE.Vector3();
      controller.getWorldPosition(controllerPos);

      const currentPos = new THREE.Vector3();
      ref.current!.getWorldPosition(currentPos);

      const direction = controllerPos.clone().sub(currentPos);
      const dist = direction.length();
      const targetVel = direction.normalize().multiplyScalar(dist * 12);

      api.velocity.set(targetVel.x, targetVel.y, targetVel.z);
    }
  });

  const onSelectStart = (e: any) => {
    setActiveController(e.target);
    api.wakeUp();
  };

  const onSelectEnd = (e: any) => {
    if (e.target === activeController) {
      setActiveController(null);
    }
  };

  return (
    <Interactive
      onSelectStart={onSelectStart}
      onSelectEnd={onSelectEnd}
      onHover={() => setHover(true)}
      onBlur={() => setHover(false)}
    >
      <group ref={ref}>
        {hovered && (
          <mesh>
            <boxGeometry args={[file.scale[0] + 0.05, file.scale[1] + 0.05, file.scale[2] + 0.05]} />
            <meshBasicMaterial color="white" wireframe />
          </mesh>
        )}
        <FileObjectVisuals file={file} meshRef={meshRef} />
        <group position={[0, file.scale[1] / 2 + 0.05, 0]}>
          <Text
            fontSize={0.025}
            color="white"
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.002}
            outlineColor="#000000"
          >
            {file.name}
          </Text>
        </group>
      </group>
    </Interactive>
  );
};
