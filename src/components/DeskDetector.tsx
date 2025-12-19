// Automatic desk detection using WebXR plane detection
import React, { useEffect, useState, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useXR } from '@react-three/xr';
import { usePlaneDetection, usePlaneDetectionSupport } from '../hooks';
import { sortPlanesByDeskLikeness } from '../utils';
import type { PlaneDetectionResult } from '../types';

interface DeskDetectorProps {
  onDeskDetected: (position: THREE.Vector3, plane: XRPlane) => void;
  visualizeDetection?: boolean;
  autoPlaceThreshold?: number; // Minimum confidence to auto-place (0-1)
  collectionTime?: number; // Time to collect planes before placing (ms)
  stabilityThreshold?: number; // How stable plane geometry should be
}

interface PlaneHistory {
  plane: XRPlane;
  confidence: number;
  center: THREE.Vector3;
  area: number;
  timestamp: number;
}

export const DeskDetector: React.FC<DeskDetectorProps> = ({
  onDeskDetected,
  visualizeDetection = false,
  autoPlaceThreshold = 0.6,
  collectionTime = 2000, // Collect planes for 2 seconds
  stabilityThreshold = 0.95 // 95% similarity required for stability
}) => {
  const detectedPlanes = usePlaneDetection();
  const support = usePlaneDetectionSupport();
  const { session, referenceSpace } = useXR();
  const [bestDeskCandidate, setBestDeskCandidate] = useState<PlaneDetectionResult | null>(null);
  const [hasPlacedDesk, setHasPlacedDesk] = useState(false);
  const [isCollecting, setIsCollecting] = useState(true);
  const planeHistoryRef = useRef<Map<string, PlaneHistory[]>>(new Map());
  const detectionStartTimeRef = useRef<number>(Date.now());
  const xrFrameRef = useRef<XRFrame | null>(null);
  const lastLogTimeRef = useRef<number>(0); // Throttle logging to once per second

  // Get plane position using XRFrame.getPose() - this gives us the correct world position
  const getPlaneCenterWithPose = (plane: XRPlane, xrFrame: XRFrame): THREE.Vector3 | null => {
    try {
      if (!referenceSpace || !plane.planeSpace) {
        return null;
      }

      const pose = xrFrame.getPose(plane.planeSpace, referenceSpace);
      if (!pose) {
        return null;
      }

      const position = pose.transform.position;
      return new THREE.Vector3(position.x, position.y, position.z);
    } catch (error) {
      console.error('Error getting plane pose:', error);
      return null;
    }
  };

  // Capture XRFrame every frame for pose calculations
  useFrame((state, delta, xrFrame) => {
    if (xrFrame && !hasPlacedDesk && isCollecting) {
      xrFrameRef.current = xrFrame;

      // Update best candidate position in real-time (throttled to avoid 60 re-renders/sec)
      if (bestDeskCandidate && detectedPlanes.length > 0) {
        const bestPlane = detectedPlanes.find(p => p === bestDeskCandidate.plane);
        if (bestPlane) {
          const updatedPosition = getPlaneCenterWithPose(bestPlane, xrFrame);
          if (updatedPosition) {
            // Only update if position changed significantly (> 5cm)
            const distanceChanged = updatedPosition.distanceTo(bestDeskCandidate.position);
            if (distanceChanged > 0.05) {
              setBestDeskCandidate(prev => prev ? {
                ...prev,
                position: updatedPosition
              } : null);
            }
          }
        }
      }
    }
  });

  // Log support status
  useEffect(() => {
    if (support.checked) {
      console.log('Plane Detection Support:', {
        available: support.available,
        enabled: support.enabled
      });

      if (!support.enabled) {
        console.warn('⚠️ Plane detection not enabled. This feature requires "plane-detection" in sessionInit.optionalFeatures');
      }
    }
  }, [support]);

  // Helper: Calculate plane area
  const calculatePlaneArea = (plane: XRPlane): number => {
    if (!plane.polygon || plane.polygon.length < 3) return 0;

    const polygon = Array.from(plane.polygon);
    let minX = Infinity, maxX = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;

    polygon.forEach(point => {
      minX = Math.min(minX, point.x);
      maxX = Math.max(maxX, point.x);
      minZ = Math.min(minZ, point.z);
      maxZ = Math.max(maxZ, point.z);
    });

    return (maxX - minX) * (maxZ - minZ);
  };

  // Helper: Check if plane is stable
  const isPlaneStable = (planeId: string): boolean => {
    const history = planeHistoryRef.current.get(planeId);
    if (!history || history.length < 3) return false; // Need at least 3 samples

    // Check last 3 samples for stability
    const recentSamples = history.slice(-3);
    const avgArea = recentSamples.reduce((sum, h) => sum + h.area, 0) / recentSamples.length;

    // Check if all recent samples are within 5% of average
    const isAreaStable = recentSamples.every(h => {
      const diff = Math.abs(h.area - avgArea) / avgArea;
      return diff < (1 - stabilityThreshold);
    });

    // Check if center position is stable (within 10cm)
    const recentCenters = recentSamples.map(h => h.center);
    const centerDistances = [];
    for (let i = 1; i < recentCenters.length; i++) {
      centerDistances.push(recentCenters[i].distanceTo(recentCenters[i-1]));
    }
    const isPositionStable = centerDistances.every(d => d < 0.1);

    return isAreaStable && isPositionStable;
  };

  // Process detected planes continuously
  useEffect(() => {
    if (!support.enabled || hasPlacedDesk || detectedPlanes.length === 0 || !xrFrameRef.current) {
      return;
    }

    const xrFrame = xrFrameRef.current;
    const now = Date.now();
    const elapsedTime = now - detectionStartTimeRef.current;

    // Sort planes by desk-likeness
    const candidates = sortPlanesByDeskLikeness(detectedPlanes);

    if (candidates.length > 0) {
      // Record history for each plane
      candidates.forEach(candidate => {
        const planeId = candidate.plane.planeId || `plane_${Math.random()}`;
        const center = getPlaneCenterWithPose(candidate.plane, xrFrame);
        if (!center) return; // Skip if we can't get pose

        const area = calculatePlaneArea(candidate.plane);

        const history = planeHistoryRef.current.get(planeId) || [];
        history.push({
          plane: candidate.plane,
          confidence: candidate.confidence,
          center,
          area,
          timestamp: now
        });

        // Keep only last 5 samples
        if (history.length > 5) {
          history.shift();
        }

        planeHistoryRef.current.set(planeId, history);
      });

      // Find best stable plane
      const best = candidates[0];
      const planeId = best.plane.planeId || `plane_${Math.random()}`;
      const position = getPlaneCenterWithPose(best.plane, xrFrame);
      if (!position) return; // Skip if we can't get pose

      const stable = isPlaneStable(planeId);

      // Only log once per second to avoid flooding (throttled logging)
      const now = Date.now();
      if (now - lastLogTimeRef.current > 1000) {
        console.log(`Planes: ${candidates.length}, Best confidence: ${best.confidence.toFixed(2)}, Stable: ${stable}, Time: ${(elapsedTime/1000).toFixed(1)}s`);
        lastLogTimeRef.current = now;
      }

      // Update best candidate for visualization (will be updated every frame in useFrame)
      setBestDeskCandidate({
        plane: best.plane,
        position,
        confidence: best.confidence
      });

      // Auto-place conditions:
      // 1. Collection time has elapsed (giving planes time to stabilize)
      // 2. Plane is stable (geometry not changing much)
      // 3. Confidence is high enough
      const readyToPlace = elapsedTime >= collectionTime && stable && best.confidence >= autoPlaceThreshold;

      if (readyToPlace && !hasPlacedDesk) {
        console.log('✅ Auto-placing desktop on stable detected surface at:', position);
        setHasPlacedDesk(true);
        setIsCollecting(false);
        onDeskDetected(position, best.plane);
      }
    }
  }, [detectedPlanes, support.enabled, hasPlacedDesk, autoPlaceThreshold, collectionTime, stabilityThreshold, onDeskDetected]);

  // End collection phase after timeout
  useEffect(() => {
    if (!support.enabled || hasPlacedDesk) {
      return;
    }

    const timer = setTimeout(() => {
      if (!hasPlacedDesk) {
        setIsCollecting(false);
        console.log('⏱️ Plane detection collection phase ended');

        // If we have candidates but none were stable/confident enough, don't place
        // Let parent component handle fallback to hit-test
        if (detectedPlanes.length === 0) {
          console.log('No planes detected - falling back to hit-test');
        } else {
          console.log(`${detectedPlanes.length} plane(s) detected but none met placement criteria - falling back to hit-test`);
        }
      }
    }, collectionTime);

    return () => clearTimeout(timer);
  }, [support.enabled, hasPlacedDesk, collectionTime, detectedPlanes.length]);

  // Calculate progress
  const elapsedTime = Date.now() - detectionStartTimeRef.current;
  const progress = Math.min(100, (elapsedTime / collectionTime) * 100);

  // Visualize best detected plane (for debugging)
  // Only show best candidate with real-time position updates
  if (visualizeDetection && bestDeskCandidate && !hasPlacedDesk && isCollecting) {
    const planeId = bestDeskCandidate.plane.planeId || 'best';
    const stable = isPlaneStable(planeId);

    return (
      <group position={bestDeskCandidate.position.toArray()}>
        {/* Visualize plane boundary - follows camera view */}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.5, 0.5]} />
          <meshBasicMaterial
            color={stable ? '#00ff00' : '#ffaa00'}
            transparent
            opacity={0.6}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Pulsing ring for visibility */}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.25, 0.3, 32]} />
          <meshBasicMaterial
            color={stable ? '#00ff00' : '#ffaa00'}
            transparent
            opacity={0.8}
          />
        </mesh>

        {/* Status indicator floating above */}
        <mesh position={[0, 0.3, 0]}>
          <sphereGeometry args={[0.05]} />
          <meshBasicMaterial
            color={stable ? '#00ff00' : '#ffaa00'}
            emissive={stable ? '#00ff00' : '#ffaa00'}
            emissiveIntensity={0.5}
          />
        </mesh>
      </group>
    );
  }

  // Don't log every render - causes performance issues
  // Only log state changes in useEffect hooks

  // Combine all visualizations into one return
  return (
    <group>
      {/* ALWAYS show a test sphere to verify rendering */}
      <mesh position={[0, 1.6, -1]}>
        <sphereGeometry args={[0.1]} />
        <meshBasicMaterial color="#ff0000" />
      </mesh>

      {/* Progress indicator - show if collecting */}
      {!hasPlacedDesk && isCollecting && (
        <group position={[0, 1.5, -1]}>
          <mesh>
            <sphereGeometry args={[0.08]} />
            <meshBasicMaterial
              color={detectedPlanes.length > 0 ? '#00ff00' : '#ffaa00'}
              emissive={detectedPlanes.length > 0 ? '#00ff00' : '#ffaa00'}
              emissiveIntensity={1}
            />
          </mesh>
        </group>
      )}

      {/* Plane visualization - show if we have a candidate */}
      {visualizeDetection && bestDeskCandidate && !hasPlacedDesk && (
        <group position={bestDeskCandidate.position.toArray()}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.5, 0.5]} />
            <meshBasicMaterial
              color="#00ff00"
              transparent
              opacity={0.8}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};
