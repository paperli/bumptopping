// Device detection utilities

export const isIOS = (): boolean => {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
         (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
};

export const isXRViewer = (): boolean => {
  const ua = navigator.userAgent.toLowerCase();
  return ua.includes('webxr') || ua.includes('xrviewer') || ua.includes('mozilla');
};

export const checkWebXRSupport = (): boolean => {
  if (typeof navigator !== 'undefined' && 'xr' in navigator) {
    return navigator.xr !== null;
  }
  return false;
};
