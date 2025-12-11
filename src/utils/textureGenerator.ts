import * as THREE from 'three';

/**
 * Generates a canvas texture with text label for file objects
 */
export function generateTexture(text: string, color: string): THREE.CanvasTexture {
  const canvas = window.document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(10, 10, 236, 236);
    ctx.fillStyle = '#333';
    ctx.font = '40px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.toUpperCase(), 128, 128);
  }

  return new THREE.CanvasTexture(canvas);
}
