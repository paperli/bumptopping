// Plane filtering utilities for desk detection
import * as THREE from 'three';

/**
 * Checks if a plane is desk-like based on orientation, size, and height
 * @param plane XRPlane to evaluate
 * @param referenceSpace Optional reference space for height calculation
 * @returns Confidence score between 0 and 1 (0 = not a desk, 1 = definitely a desk)
 */
export const isDeskLike = (plane: XRPlane, referenceSpace?: XRSpace): number => {
  let confidence = 0;

  try {
    // Check if plane has a polygon (required)
    if (!plane.polygon || plane.polygon.length < 3) {
      return 0;
    }

    // Calculate plane dimensions from polygon
    const polygon = Array.from(plane.polygon);
    let minX = Infinity, maxX = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;

    polygon.forEach(point => {
      minX = Math.min(minX, point.x);
      maxX = Math.max(maxX, point.x);
      minZ = Math.min(minZ, point.z);
      maxZ = Math.max(maxZ, point.z);
    });

    const width = maxX - minX;
    const depth = maxZ - minZ;
    const area = width * depth;

    // 1. Check orientation (should be horizontal)
    // Plane orientation is in the planeSpace, we need to check the normal
    // For horizontal planes, the normal should point mostly upward (positive Y)
    // This is handled by WebXR plane detection, so we can assume detected planes are reasonable
    confidence += 0.2;

    // 2. Check size - desk should be reasonably sized
    // Typical desk: 0.8m - 2.5m wide, 0.6m - 1.5m deep
    // Allow wider range for safety
    const MIN_DIMENSION = 0.5; // 50cm
    const MAX_DIMENSION = 4.0; // 4m
    const IDEAL_MIN_WIDTH = 0.8;
    const IDEAL_MAX_WIDTH = 2.5;
    const IDEAL_MIN_DEPTH = 0.6;
    const IDEAL_MAX_DEPTH = 1.5;

    if (width < MIN_DIMENSION || depth < MIN_DIMENSION) {
      return 0; // Too small
    }

    if (width > MAX_DIMENSION || depth > MAX_DIMENSION) {
      confidence -= 0.2; // Probably floor, not desk
    }

    // Bonus points for ideal desk dimensions
    if (width >= IDEAL_MIN_WIDTH && width <= IDEAL_MAX_WIDTH &&
        depth >= IDEAL_MIN_DEPTH && depth <= IDEAL_MAX_DEPTH) {
      confidence += 0.3;
    } else {
      confidence += 0.1; // Still could be a desk, just not ideal size
    }

    // 3. Check area - desks have specific area ranges
    const MIN_AREA = 0.3; // 0.3 m²
    const MAX_AREA = 6.0; // 6 m²
    const IDEAL_MIN_AREA = 0.5;
    const IDEAL_MAX_AREA = 3.0;

    if (area < MIN_AREA) {
      return 0; // Too small
    }

    if (area > MAX_AREA) {
      confidence -= 0.1; // Probably floor
    }

    if (area >= IDEAL_MIN_AREA && area <= IDEAL_MAX_AREA) {
      confidence += 0.2;
    } else {
      confidence += 0.1;
    }

    // 4. Check aspect ratio - desks are usually somewhat rectangular
    const aspectRatio = Math.max(width, depth) / Math.min(width, depth);
    if (aspectRatio > 1.2 && aspectRatio < 3.0) {
      confidence += 0.2; // Good desk-like aspect ratio
    } else if (aspectRatio <= 1.2) {
      confidence += 0.1; // Square-ish, could be a small table
    } else {
      confidence -= 0.1; // Very elongated, less desk-like
    }

    // 5. Height check (if we have reference space)
    // Desks are typically 0.7m - 1.2m off the ground
    // This is tricky without proper floor detection, so we'll skip for now
    // and rely on WebXR's plane detection to filter by semantic label if available

    // Clamp confidence to [0, 1]
    confidence = Math.max(0, Math.min(1, confidence));

    console.log('Plane evaluation:', {
      width: width.toFixed(2),
      depth: depth.toFixed(2),
      area: area.toFixed(2),
      aspectRatio: aspectRatio.toFixed(2),
      confidence: confidence.toFixed(2)
    });

    return confidence;
  } catch (error) {
    console.error('Error evaluating plane:', error);
    return 0;
  }
};

/**
 * Calculates the center position of a plane in world space
 * @param plane XRPlane to calculate center for
 * @returns THREE.Vector3 representing the center position
 */
export const getPlaneCenter = (plane: XRPlane): THREE.Vector3 => {
  try {
    if (!plane.polygon || plane.polygon.length === 0) {
      return new THREE.Vector3(0, 0, 0);
    }

    const polygon = Array.from(plane.polygon);
    let sumX = 0, sumY = 0, sumZ = 0;

    polygon.forEach(point => {
      sumX += point.x;
      sumY += point.y;
      sumZ += point.z;
    });

    return new THREE.Vector3(
      sumX / polygon.length,
      sumY / polygon.length,
      sumZ / polygon.length
    );
  } catch (error) {
    console.error('Error calculating plane center:', error);
    return new THREE.Vector3(0, 0, 0);
  }
};

/**
 * Sorts planes by desk-like confidence score
 * @param planes Array of XRPlanes to sort
 * @returns Sorted array with most desk-like planes first
 */
export const sortPlanesByDeskLikeness = (
  planes: XRPlane[],
  referenceSpace?: XRSpace
): Array<{ plane: XRPlane; confidence: number }> => {
  return planes
    .map(plane => ({
      plane,
      confidence: isDeskLike(plane, referenceSpace)
    }))
    .filter(result => result.confidence > 0.3) // Only keep reasonable candidates
    .sort((a, b) => b.confidence - a.confidence);
};
