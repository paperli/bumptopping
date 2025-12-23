import React, { createContext, useContext, useState, useCallback } from 'react';
import type { FileData } from '../types';
import type { LoadedContent } from '../utils/fileLoaders';

interface OpenViewer {
  fileId: string;
  file: FileData;
  content: LoadedContent;
  position: [number, number, number];
}

interface ViewerContextType {
  openViewers: Map<string, OpenViewer>;
  openViewer: (fileId: string, file: FileData, content: LoadedContent, position: [number, number, number]) => void;
  closeViewer: (fileId: string) => void;
  updateViewerPosition: (fileId: string, position: [number, number, number]) => void;
}

const ViewerContext = createContext<ViewerContextType | null>(null);

export const ViewerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [openViewers, setOpenViewers] = useState<Map<string, OpenViewer>>(new Map());

  const openViewer = useCallback((fileId: string, file: FileData, content: LoadedContent, position: [number, number, number]) => {
    setOpenViewers(prev => {
      const next = new Map(prev);
      next.set(fileId, { fileId, file, content, position });
      console.log(`📂 ViewerContext: Opened viewer for ${file.name}`);
      return next;
    });
  }, []);

  const closeViewer = useCallback((fileId: string) => {
    setOpenViewers(prev => {
      const next = new Map(prev);
      const viewer = next.get(fileId);
      if (viewer) {
        console.log(`🗑️ ViewerContext: Closed viewer for ${viewer.file.name}`);
        next.delete(fileId);
      }
      return next;
    });
  }, []);

  const updateViewerPosition = useCallback((fileId: string, position: [number, number, number]) => {
    setOpenViewers(prev => {
      const viewer = prev.get(fileId);
      if (viewer) {
        const next = new Map(prev);
        next.set(fileId, { ...viewer, position });
        return next;
      }
      return prev;
    });
  }, []);

  return (
    <ViewerContext.Provider value={{ openViewers, openViewer, closeViewer, updateViewerPosition }}>
      {children}
    </ViewerContext.Provider>
  );
};

export const useViewerContext = () => {
  const context = useContext(ViewerContext);
  if (!context) {
    throw new Error('useViewerContext must be used within ViewerProvider');
  }
  return context;
};
