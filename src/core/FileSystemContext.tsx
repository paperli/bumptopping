import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import type { FileData, FileSystemProvider, FileSystemContextType } from '../types';

const FileSystemContext = createContext<FileSystemContextType | undefined>(undefined);

interface FileSystemProviderProps {
  children: ReactNode;
  initialProvider?: FileSystemProvider;
}

export function FileSystemProviderComponent({ children, initialProvider }: FileSystemProviderProps) {
  const [provider, setProviderState] = useState<FileSystemProvider | null>(initialProvider || null);
  const [files, setFiles] = useState<FileData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setProvider = useCallback(async (newProvider: FileSystemProvider) => {
    setLoading(true);
    setError(null);

    try {
      if (!newProvider.isAvailable()) {
        throw new Error(`Provider ${newProvider.name} is not available`);
      }

      await newProvider.initialize();
      setProviderState(newProvider);

      const fileList = await newProvider.listFiles();
      setFiles(fileList);

      console.log(`✅ File system provider set: ${newProvider.name} (${fileList.length} files)`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to set file system provider';
      setError(message);
      console.error('❌ Error setting file system provider:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshFiles = useCallback(async () => {
    if (!provider) {
      console.warn('⚠️ No provider set, cannot refresh files');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const fileList = await provider.listFiles();
      setFiles(fileList);
      console.log(`🔄 Refreshed files: ${fileList.length} files`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to refresh files';
      setError(message);
      console.error('❌ Error refreshing files:', err);
    } finally {
      setLoading(false);
    }
  }, [provider]);

  const getFile = useCallback(async (id: string): Promise<FileData> => {
    if (!provider) {
      throw new Error('No file system provider set');
    }

    return provider.getFile(id);
  }, [provider]);

  const createFile = useCallback(async (fileData: Partial<FileData>): Promise<FileData> => {
    if (!provider) {
      throw new Error('No file system provider set');
    }

    const newFile = await provider.createFile(fileData);
    await refreshFiles();
    return newFile;
  }, [provider, refreshFiles]);

  const updateFile = useCallback(async (id: string, updates: Partial<FileData>): Promise<FileData> => {
    if (!provider) {
      throw new Error('No file system provider set');
    }

    const updatedFile = await provider.updateFile(id, updates);
    await refreshFiles();
    return updatedFile;
  }, [provider, refreshFiles]);

  const deleteFile = useCallback(async (id: string): Promise<void> => {
    if (!provider) {
      throw new Error('No file system provider set');
    }

    await provider.deleteFile(id);
    await refreshFiles();
  }, [provider, refreshFiles]);

  useEffect(() => {
    if (initialProvider) {
      setProvider(initialProvider);
    }
  }, [initialProvider, setProvider]);

  const value: FileSystemContextType = {
    provider,
    files,
    loading,
    error,
    setProvider,
    refreshFiles,
    getFile,
    createFile,
    updateFile,
    deleteFile,
  };

  return (
    <FileSystemContext.Provider value={value}>
      {children}
    </FileSystemContext.Provider>
  );
}

export function useFileSystem(): FileSystemContextType {
  const context = useContext(FileSystemContext);
  if (!context) {
    throw new Error('useFileSystem must be used within a FileSystemProviderComponent');
  }
  return context;
}
