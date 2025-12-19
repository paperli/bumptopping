// WebXR plane detection hook
import { useState, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useXR } from '@react-three/xr';

/**
 * Hook for detecting planes in WebXR sessions
 * @returns Array of detected XRPlanes (empty if not supported or not available)
 */
export const usePlaneDetection = (): XRPlane[] => {
  const { session, isPresenting } = useXR();
  const [detectedPlanes, setDetectedPlanes] = useState<XRPlane[]>([]);
  const [planeDetectionSupported, setPlaneDetectionSupported] = useState<boolean | null>(null);
  const xrFrameRef = useRef<XRFrame | null>(null);

  // Check if plane detection is supported when session starts
  useEffect(() => {
    if (session && isPresenting) {
      // Check if the session supports plane detection
      // Plane detection requires 'plane-detection' feature to be enabled
      const supported = session.enabledFeatures?.includes('plane-detection');
      setPlaneDetectionSupported(supported || false);

      if (supported) {
        console.log('✅ Plane detection is supported and enabled');
      } else {
        console.warn('⚠️ Plane detection is not enabled. Add "plane-detection" to sessionInit.optionalFeatures');
      }
    } else {
      setPlaneDetectionSupported(null);
      setDetectedPlanes([]);
    }
  }, [session, isPresenting]);

  // Access XRFrame and read detectedPlanes
  useFrame((state, delta, xrFrame) => {
    // Only try to detect planes if:
    // 1. We have an XR frame
    // 2. We're in an XR session
    // 3. Plane detection is supported
    if (!xrFrame || !isPresenting || planeDetectionSupported === false) {
      return;
    }

    try {
      // XRFrame.detectedPlanes is a Set of XRPlane objects
      // Available in WebXR Device API - Plane Detection Module
      if ('detectedPlanes' in xrFrame && xrFrame.detectedPlanes) {
        const planes = Array.from(xrFrame.detectedPlanes as Set<XRPlane>);

        // Only update state if planes have changed
        if (planes.length !== detectedPlanes.length) {
          console.log(`Detected ${planes.length} plane(s)`);
          setDetectedPlanes(planes);
        }
      } else if (planeDetectionSupported === null) {
        // Plane detection might not be available in this implementation
        console.warn('detectedPlanes not available in XRFrame');
        setPlaneDetectionSupported(false);
      }
    } catch (error) {
      console.error('Error accessing detectedPlanes:', error);
      if (planeDetectionSupported === null) {
        setPlaneDetectionSupported(false);
      }
    }
  });

  return detectedPlanes;
};

/**
 * Hook for checking if plane detection is available and supported
 * @returns Object with support status and feature availability
 */
export const usePlaneDetectionSupport = () => {
  const { session, isPresenting } = useXR();
  const [support, setSupport] = useState({
    available: false,
    enabled: false,
    checked: false
  });

  useEffect(() => {
    if (session && isPresenting) {
      const enabled = session.enabledFeatures?.includes('plane-detection') || false;
      setSupport({
        available: 'XRPlane' in window, // Check if XRPlane API exists
        enabled: enabled,
        checked: true
      });
    } else {
      setSupport({
        available: false,
        enabled: false,
        checked: false
      });
    }
  }, [session, isPresenting]);

  return support;
};
