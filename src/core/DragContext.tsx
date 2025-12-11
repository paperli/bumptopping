import React from 'react';
import type { DragContextType } from '../types';

/**
 * Context to share drag state between components
 */
export const DragContext = React.createContext<DragContextType>({
  isDragging: false,
  setIsDragging: () => {},
});
