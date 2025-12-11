import { useMemo } from 'react';
import { generateTexture } from '../utils/textureGenerator';

/**
 * Hook to generate and memoize a canvas texture for file objects
 */
export function useGeneratedTexture(text: string, color: string) {
  return useMemo(() => {
    return generateTexture(text, color);
  }, [text, color]);
}
