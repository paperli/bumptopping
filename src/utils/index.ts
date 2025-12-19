// Utility exports
export { generateTexture } from './textureGenerator';
export { isIOS, isXRViewer, checkWebXRSupport } from './deviceDetection';
export { isDeskLike, getPlaneCenter, sortPlanesByDeskLikeness } from './planeFilters';
export {
  detectFileType,
  getFileExtension,
  getFileTypeConfig,
  getDefaultColor,
  getDefaultScale,
  isImageFile,
  isVideoFile,
  isAudioFile,
  isModelFile,
  isTextFile
} from './fileTypeDetector';
export {
  loadImageFile,
  loadTextFile,
  loadAudioFile,
  loadVideoFile,
  loadFileContent,
  cleanupFileContent
} from './fileLoaders';
export type { LoadedContent } from './fileLoaders';
