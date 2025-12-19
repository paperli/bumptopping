import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useBox } from '@react-three/cannon';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { FileData } from '../types';
import { FileObjectVisuals } from './FileObjectVisuals';
import { ImageViewer, TextViewer, AudioViewer, VideoViewer } from './viewers';
import { useFileContent } from '../hooks';
import { DragContext } from '../core/DragContext';

interface DesktopFileObjectProps {
  file: FileData;
  position: [number, number, number];
}

/**
 * Desktop Mode FileObject (uses standard Three.js events, no XR dependency)
 */
export const DesktopFileObject: React.FC<DesktopFileObjectProps> = ({ file, position }) => {
  const boxConfig = useMemo(() => {
    console.log(`🔧 Creating physics body for ${file.name} at position [${position[0]}, ${position[1]}, ${position[2]}]`);
    return {
      mass: 1,
      position,
      args: file.scale,
      linearDamping: 0.5,
      angularDamping: 0.5,
    };
  }, [position, file.scale, file.name]);

  const [ref, api] = useBox(() => boxConfig);

  // Track if physics API is ready (cannon.js sometimes has delayed initialization)
  const [physicsReady, setPhysicsReady] = useState(false);

  useEffect(() => {
    // Wait for physics API to be fully ready
    if (!api || physicsReady) return;

    // Delay to allow physics world to initialize
    const timer = setTimeout(() => {
      try {
        // Try to subscribe to position - if this works, physics is ready
        const unsubscribe = api.position?.subscribe?.((pos) => {
          console.log(`✅ ${file.name} physics ready at position [${pos[0].toFixed(2)}, ${pos[1].toFixed(2)}, ${pos[2].toFixed(2)}]`);
        });
        if (unsubscribe) {
          unsubscribe(); // Immediately unsubscribe after first position report
          setPhysicsReady(true);
        }
      } catch (e) {
        // Physics still initializing, try again
        setTimeout(() => setPhysicsReady(true), 50);
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [api, physicsReady, file.name]);

  const [hovered, setHover] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isSelected, setIsSelected] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const lastClickTime = useRef(0);
  const meshRef = useRef<THREE.Group>(null);
  const { raycaster, camera, gl, pointer } = useThree();

  // File content loading
  const { content, isLoading, error, load, unload } = useFileContent(file);

  // Debug: Check if visual is at correct position
  useEffect(() => {
    if (ref.current && physicsReady) {
      const pos = new THREE.Vector3();
      ref.current.getWorldPosition(pos);
      console.log(`👁️ ${file.name} visual at [${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}, ${pos.z.toFixed(2)}]`);
    }
  }, [ref, physicsReady, file.name]);
  const dragContext = React.useContext(DragContext);
  const dragPlane = useRef<THREE.Plane>(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0));
  const dragOffset = useRef<THREE.Vector3>(new THREE.Vector3());
  const previousPointer = useRef<THREE.Vector2>(new THREE.Vector2());
  const [modifierKeys, setModifierKeys] = useState({ shift: false, alt: false });

  useFrame((state, delta) => {
    // Model Animation
    if (file.type === 'model' && meshRef.current) {
      meshRef.current.rotation.y += delta * 0.5;
      meshRef.current.rotation.x += delta * 0.2;
    }

    // Drag logic: Move file along a plane based on mouse/touch movement
    if (isDragging && ref.current && physicsReady) {
      try {
        const currentPos = new THREE.Vector3();
        ref.current.getWorldPosition(currentPos);

        // Create ray from camera through pointer
        raycaster.setFromCamera(pointer, camera);

        // Intersect with drag plane
        const intersection = new THREE.Vector3();
        raycaster.ray.intersectPlane(dragPlane.current, intersection);

        if (intersection) {
          // Apply offset to maintain relative position
          const targetPos = intersection.add(dragOffset.current);
          const direction = targetPos.sub(currentPos);
          const distance = direction.length();

          if (distance > 0.01) {
            // Smooth movement towards target
            const targetVel = direction.normalize().multiplyScalar(distance * 15);
            api.velocity.set(targetVel.x, targetVel.y, targetVel.z);
          }
        }
      } catch (e) {
        // Silently catch physics errors during initialization
      }
    }
  });

  const handlePointerOver = (e: any) => {
    e.stopPropagation();
    setHover(true);
    gl.domElement.style.cursor = 'pointer';
  };

  const handlePointerOut = (e: any) => {
    e.stopPropagation();
    setHover(false);
    if (!isDragging) {
      gl.domElement.style.cursor = 'default';
    }
  };

  const handlePointerDown = (e: any) => {
    // Check modifier keys
    const shiftPressed = e.shiftKey || modifierKeys.shift;
    const altPressed = e.altKey || modifierKeys.alt;

    // If Shift is held, let camera controls handle it (don't drag file)
    if (shiftPressed) {
      return; // Let the event bubble up to OrbitControls
    }

    e.stopPropagation();

    // Left click or touch
    if (e.button === 0 || e.button === undefined) {
      if (!physicsReady) return;

      // Detect double-click (within 300ms)
      const now = Date.now();
      const timeSinceLastClick = now - lastClickTime.current;
      lastClickTime.current = now;

      console.log(`🖱️ Click on ${file.name}, timeSince: ${timeSinceLastClick}ms, isOpen: ${isOpen}`);

      if (timeSinceLastClick < 300) {
        // Double-click: Open or close file
        console.log(`🖱️ DOUBLE-CLICK DETECTED on ${file.name}`);

        // 3D model files don't need viewers (they're already 3D objects)
        if (file.type === 'model') {
          console.log(`📦 ${file.name} is a 3D model - no viewer needed`);
          return; // Don't open viewers for models
        }

        if (isOpen) {
          // Close file
          setIsOpen(false);
          unload();
        } else {
          // Open file
          setIsOpen(true);
          load();
        }
        return; // Don't start dragging on double-click
      }

      // Don't allow dragging when file is open
      if (isOpen) {
        return;
      }

      setIsDragging(true);
      setIsSelected(true);
      dragContext.setIsDragging(true);
      api.wakeUp();

      // Calculate drag plane and offset
      const currentPos = new THREE.Vector3();
      ref.current!.getWorldPosition(currentPos);

      // Set drag plane to be parallel to camera view, at file's Y position
      dragPlane.current.setFromNormalAndCoplanarPoint(
        new THREE.Vector3(0, 1, 0),
        currentPos
      );

      // Calculate offset from intersection point
      raycaster.setFromCamera(pointer, camera);
      const intersection = new THREE.Vector3();
      raycaster.ray.intersectPlane(dragPlane.current, intersection);
      if (intersection) {
        dragOffset.current.copy(currentPos).sub(intersection);
      }

      previousPointer.current.set(pointer.x, pointer.y);
    }

    // Right click to throw
    if (e.button === 2) {
      if (!physicsReady) return;
      if (isOpen) return; // Don't throw when open

      api.wakeUp();
      const throwForce = 5;
      api.velocity.set(
        (Math.random() - 0.5) * throwForce,
        Math.random() * throwForce + 2,
        (Math.random() - 0.5) * throwForce
      );
    }
  };

  const handlePointerUp = React.useCallback((e?: any) => {
    if (e) {
      e.stopPropagation();
    }
    if (isDragging) {
      setIsDragging(false);
      dragContext.setIsDragging(false);
      gl.domElement.style.cursor = 'default';

      // Apply velocity based on drag speed for throwing effect
      const dragSpeed = Math.sqrt(
        Math.pow(pointer.x - previousPointer.current.x, 2) +
        Math.pow(pointer.y - previousPointer.current.y, 2)
      );

      if (dragSpeed > 0.01 && physicsReady) {
        const throwForce = dragSpeed * 3;
        // Apply throw velocity based on drag direction
        const throwDirection = new THREE.Vector3(
          pointer.x - previousPointer.current.x,
          0.5, // Always throw up a bit
          pointer.y - previousPointer.current.y
        ).normalize();
        api.velocity.set(
          throwDirection.x * throwForce,
          throwDirection.y * throwForce + 1,
          throwDirection.z * throwForce
        );
      }
    }
  }, [isDragging, dragContext, gl.domElement, pointer, api]);

  const handlePointerMove = (e: any) => {
    // Update modifier keys on move
    setModifierKeys({
      shift: e.shiftKey || false,
      alt: e.altKey || false
    });

    if (isDragging) {
      previousPointer.current.set(pointer.x, pointer.y);
    }
  };

  // Track modifier keys globally
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      setModifierKeys({
        shift: e.shiftKey,
        alt: e.altKey
      });
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      setModifierKeys({
        shift: e.shiftKey,
        alt: e.altKey
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousedown', handleKeyDown);
    window.addEventListener('mouseup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousedown', handleKeyDown);
      window.removeEventListener('mouseup', handleKeyUp);
    };
  }, []);

  // Global pointer up listener for drag release (fixes release when cursor leaves object)
  useEffect(() => {
    if (!isDragging) return;

    const handleGlobalPointerUp = (e: PointerEvent) => {
      handlePointerUp();
    };

    window.addEventListener('pointerup', handleGlobalPointerUp);
    window.addEventListener('touchend', handleGlobalPointerUp);

    return () => {
      window.removeEventListener('pointerup', handleGlobalPointerUp);
      window.removeEventListener('touchend', handleGlobalPointerUp);
    };
  }, [isDragging, handlePointerUp]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isSelected) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target !== gl.domElement) return;
      if (!physicsReady) return;

      const force = 3;
      switch (e.key.toLowerCase()) {
        case 'arrowup':
        case 'w':
          api.velocity.set(0, force, 0);
          break;
        case 'arrowdown':
        case 's':
          api.velocity.set(0, -force, 0);
          break;
        case 'arrowleft':
        case 'a':
          api.velocity.set(-force, 0, 0);
          break;
        case 'arrowright':
        case 'd':
          api.velocity.set(force, 0, 0);
          break;
        case ' ':
          // Spacebar to throw up
          api.velocity.set(0, force * 2, 0);
          break;
        case 'delete':
        case 'backspace':
          // Delete to reset position
          api.position.set(position[0], position[1], position[2]);
          api.velocity.set(0, 0, 0);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSelected, api, position, gl.domElement, physicsReady]);

  return (
    <group
      ref={ref}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerMove={handlePointerMove}
    >
      {/* Wireframe highlight when hovered or selected */}
      {(hovered || isSelected) && (
        <mesh>
          <boxGeometry args={[file.scale[0] + 0.05, file.scale[1] + 0.05, file.scale[2] + 0.05]} />
          <meshBasicMaterial
            color={isSelected ? '#ffff00' : 'white'}
            wireframe
            opacity={isSelected ? 0.8 : 0.5}
            transparent
          />
        </mesh>
      )}

      {/* File icon - always visible */}
      <FileObjectVisuals file={file} meshRef={meshRef} />

      {/* Content viewer - separate object positioned above and in front of file */}
      {isOpen && content && (
        <group position={[0, 0.6, 0.4]} rotation={[-Math.PI / 4, 0, 0]}>
          {content.type === 'image' && content.data instanceof THREE.Texture && (
            <ImageViewer texture={content.data} width={0.6} height={0.6} />
          )}
          {content.type === 'text' && typeof content.data === 'string' && (
            <TextViewer text={content.data} width={0.6} height={0.7} />
          )}
          {content.type === 'audio' && content.data instanceof HTMLAudioElement && (
            <AudioViewer audio={content.data} width={0.5} height={0.4} />
          )}
          {content.type === 'video' && content.data instanceof HTMLVideoElement && (
            <VideoViewer video={content.data} width={0.6} height={0.45} />
          )}
        </group>
      )}

      {/* Loading indicator */}
      {isLoading && (
        <Html position={[0, 0.2, 0]} center>
          <div style={{
            background: 'rgba(0, 0, 0, 0.8)',
            color: 'white',
            padding: '12px 20px',
            borderRadius: '8px',
            fontSize: '14px',
            fontFamily: 'monospace',
          }}>
            Loading {file.name}...
          </div>
        </Html>
      )}

      {/* Error display */}
      {error && (
        <Html position={[0, 0.2, 0]} center>
          <div style={{
            background: 'rgba(200, 0, 0, 0.9)',
            color: 'white',
            padding: '12px 20px',
            borderRadius: '8px',
            fontSize: '12px',
            fontFamily: 'monospace',
            maxWidth: '200px',
          }}>
            Error: {error}
          </div>
        </Html>
      )}

      {/* File name label */}
      <Html position={[0, file.scale[1] / 2 + 0.05, 0]} center>
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '4px'
        }}>
          <div style={{
            color: isOpen ? '#00ff00' : (isSelected ? '#ffff00' : 'white'),
            fontSize: '12px',
            fontFamily: 'monospace',
            textShadow: '0 0 4px #000, 0 0 2px #000',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
            userSelect: 'none'
          }}>
            {file.name} {isOpen && '(Open)'}
          </div>
          {isSelected && !isOpen && (
            <div style={{
              color: '#ffff00',
              fontSize: '10px',
              fontFamily: 'monospace',
              textShadow: '0 0 4px #000, 0 0 2px #000',
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
              userSelect: 'none'
            }}>
              Selected (WASD/Arrows to move, Space to throw up)
            </div>
          )}
          {isOpen && (
            <div style={{
              color: '#00ff00',
              fontSize: '10px',
              fontFamily: 'monospace',
              textShadow: '0 0 4px #000, 0 0 2px #000',
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
              userSelect: 'none'
            }}>
              Double-click to close
            </div>
          )}
        </div>
      </Html>
    </group>
  );
};
