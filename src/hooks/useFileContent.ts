import { useState, useEffect, useCallback } from 'react';
import type { FileData } from '../types';
import { loadFileContent, cleanupFileContent, type LoadedContent } from '../utils/fileLoaders';

export interface UseFileContentResult {
  content: LoadedContent | null;
  isLoading: boolean;
  error: string | null;
  load: () => Promise<void>;
  unload: () => void;
}

/**
 * Hook for loading and managing file content
 *
 * @param file - The file to load content for
 * @param autoLoad - Whether to automatically load content on mount (default: false)
 * @returns Object with content, loading state, error, and load/unload functions
 *
 * @example
 * ```tsx
 * const { content, isLoading, error, load, unload } = useFileContent(file);
 *
 * // Load content when user clicks
 * <button onClick={load}>Open File</button>
 *
 * // Show content
 * {content && <FileViewer content={content} />}
 * ```
 */
export function useFileContent(
  file: FileData | null,
  autoLoad: boolean = false
): UseFileContentResult {
  const [content, setContent] = useState<LoadedContent | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!file) {
      setError('No file provided');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      console.log(`📂 Loading content for ${file.name}...`);
      const loadedContent = await loadFileContent(file);

      if (loadedContent.error) {
        setError(loadedContent.error);
        console.error(`❌ Error loading ${file.name}:`, loadedContent.error);
      } else {
        setContent(loadedContent);
        console.log(`✅ Loaded content for ${file.name}`);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      console.error(`❌ Failed to load ${file.name}:`, errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [file]);

  const unload = useCallback(() => {
    if (content) {
      console.log(`🗑️ Unloading content for ${file?.name}`);
      cleanupFileContent(content);
      setContent(null);
    }
    setError(null);
  }, [content, file]);

  // Auto-load on mount if requested
  useEffect(() => {
    if (autoLoad && file && !content && !isLoading) {
      load();
    }
  }, [autoLoad, file, content, isLoading, load]);

  // Cleanup on unmount or file change
  useEffect(() => {
    return () => {
      if (content) {
        cleanupFileContent(content);
      }
    };
  }, [content]);

  return {
    content,
    isLoading,
    error,
    load,
    unload,
  };
}
