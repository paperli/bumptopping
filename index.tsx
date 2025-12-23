import React, { useState, useRef, useEffect, useMemo, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { XR, ARButton, useXR, useHitTest } from '@react-three/xr';
import { Physics } from '@react-three/cannon';
import { OrbitControls, Html, Environment } from '@react-three/drei';
import * as THREE from 'three';

// Import extracted modules
import { ErrorBoundary } from './src/components';
import { FileObject, VirtualDesktop, DeskDetector, HitTestPlacement } from './src/components';
import { ImageViewer, TextViewer, AudioViewer, VideoViewer } from './src/components/viewers';
import { DragContext, MockFileSystemProvider, FileSystemProviderComponent, useFileSystem, ViewerProvider, useViewerContext } from './src/core';
import { isIOS, isXRViewer, checkWebXRSupport } from './src/utils';

// Desktop Scene (non-AR mode)
const DesktopScene = () => {
  const { files } = useFileSystem();
  const viewerContext = useViewerContext();
  const deskPosition = useMemo(() => new THREE.Vector3(0, 0, 0), []);
  const controlsRef = useRef<any>(null);
  const { gl } = useThree();
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [modifierKeys, setModifierKeys] = useState({ shift: false, alt: false, ctrl: false });
  const [physicsReady, setPhysicsReady] = useState(false);

  useEffect(() => {
    console.log('Desktop mode: Desktop placed at origin');

    // Delay physics initialization to prevent cannon.js errors
    const physicsTimer = setTimeout(() => {
      setPhysicsReady(true);
    }, 200); // 200ms delay for physics world to fully initialize

    // Detect touch device
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);

    // Track modifier keys
    const handleKeyDown = (e: KeyboardEvent) => {
      setModifierKeys({
        shift: e.shiftKey,
        alt: e.altKey,
        ctrl: e.ctrlKey || e.metaKey
      });
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      setModifierKeys({
        shift: e.shiftKey,
        alt: e.altKey,
        ctrl: e.ctrlKey || e.metaKey
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousedown', handleKeyDown);
    window.addEventListener('mouseup', handleKeyUp);

    return () => {
      clearTimeout(physicsTimer);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousedown', handleKeyDown);
      window.removeEventListener('mouseup', handleKeyUp);
    };
  }, []);

  // Disable camera controls when dragging files (unless Shift is held)
  useEffect(() => {
    if (controlsRef.current) {
      const controls = controlsRef.current;
      if (isDraggingFile && !modifierKeys.shift) {
        controls.enabled = false;
      } else {
        controls.enabled = true;
      }
    }
  }, [isDraggingFile, modifierKeys.shift]);

  // Touch gesture handling for pinch-to-zoom
  useEffect(() => {
    if (!isTouchDevice || !controlsRef.current) return;

    let initialDistance = 0;
    let initialZoom = 0;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        initialDistance = Math.hypot(
          touch2.clientX - touch1.clientX,
          touch2.clientY - touch1.clientY
        );
        initialZoom = controlsRef.current?.getDistance() || 5;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && controlsRef.current) {
        e.preventDefault();
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        const currentDistance = Math.hypot(
          touch2.clientX - touch1.clientX,
          touch2.clientY - touch1.clientY
        );
        
        const scale = currentDistance / initialDistance;
        const newZoom = initialZoom / scale;
        controlsRef.current.setDistance(Math.max(1, Math.min(10, newZoom)));
      }
    };

    const canvas = gl.domElement;
    canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false });

    return () => {
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
    };
  }, [isTouchDevice, gl]);

  return (
    <>
      {/* Background - Sky blue gradient */}
      <color attach="background" args={['#87CEEB']} />
      <fog attach="fog" args={['#b5d8f0', 8, 20]} />

      <ambientLight intensity={0.5} />
      <directionalLight position={[2, 4, 2]} intensity={1} castShadow />

      {/* Camera Controls for Desktop - Enhanced for touch */}
      <OrbitControls
        ref={controlsRef}
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        minDistance={1}
        maxDistance={10}
        target={[0, 0, 0]}
        // Smooth controls
        dampingFactor={0.05}
        enableDamping={true}
      />

      {/* Desktop and Files */}
      <DragContext.Provider value={{ isDragging: isDraggingFile, setIsDragging: setIsDraggingFile }}>
        <Physics gravity={[0, -9.8, 0]}>
          {physicsReady && <VirtualDesktop position={deskPosition} />}
          {physicsReady && files.map((file, i) => {
            // Arrange files in a wider grid pattern (3 columns with more spacing)
            const col = i % 3;
            const row = Math.floor(i / 3);
            const pos: [number, number, number] = [
              deskPosition.x + (col - 1) * 0.7,  // Increased from 0.5 to 0.7 for more horizontal spacing
              deskPosition.y + 0.8,              // Increased from 0.5 to 0.8 for gentler drop
              deskPosition.z + (row - 1) * 0.6   // Increased from 0.4 to 0.6 for more depth spacing
            ];
            console.log(`📍 Positioning ${file.name} at [${pos[0].toFixed(2)}, ${pos[1].toFixed(2)}, ${pos[2].toFixed(2)}]`);
            return (
              <FileObject
                key={file.id}
                file={file}
                isDesktop={true}
                position={pos}
              />
            );
          })}
        </Physics>

        {/* Render viewers outside Physics component */}
        {Array.from(viewerContext.openViewers.entries()).map(([fileId, viewer]) => (
          <group key={fileId} position={viewer.position}>
            {/* Render appropriate viewer based on content type */}
            {viewer.content.type === 'image' && viewer.content.data instanceof THREE.Texture && (
              <ImageViewer texture={viewer.content.data} width={0.6} height={0.6} />
            )}
            {viewer.content.type === 'text' && typeof viewer.content.data === 'string' && (
              <TextViewer text={viewer.content.data} width={0.6} height={0.7} />
            )}
            {viewer.content.type === 'audio' && viewer.content.data instanceof HTMLAudioElement && (
              <AudioViewer audio={viewer.content.data} width={0.5} height={0.4} />
            )}
            {viewer.content.type === 'video' && viewer.content.data instanceof HTMLVideoElement && (
              <VideoViewer video={viewer.content.data} width={0.6} height={0.45} />
            )}
          </group>
        ))}
      </DragContext.Provider>
    </>
  );
};

const ARScene = () => {
  const { files } = useFileSystem();
  const [deskPosition, setDeskPosition] = useState<THREE.Vector3 | null>(null);
  const [placementMethod, setPlacementMethod] = useState<'plane' | 'hittest' | 'fallback' | null>(null);
  const [tryPlaneDetection, setTryPlaneDetection] = useState(true);
  const [tryHitTest, setTryHitTest] = useState(false);
  const { isPresenting } = useXR();

  // Handle plane detection success
  const handleDeskDetected = (position: THREE.Vector3, plane: XRPlane) => {
    console.log('✅ Desktop auto-placed via plane detection at:', position);
    setDeskPosition(position);
    setPlacementMethod('plane');
  };

  // Handle hit-test placement
  const handleHitTestPlacement = (position: THREE.Vector3) => {
    console.log('✅ Desktop placed via hit-test at:', position);
    setDeskPosition(position);
    setPlacementMethod('hittest');
  };

  // Fallback chain: Plane Detection -> Hit-Test -> Default Position
  useEffect(() => {
    if (!isPresenting || deskPosition) {
      return;
    }

    console.log('AR session started, attempting plane detection...');

    // After 2 seconds, if plane detection hasn't worked, try hit-test
    const planeDetectionTimer = setTimeout(() => {
      if (!deskPosition) {
        console.log('⏱️ Plane detection timeout, falling back to hit-test');
        setTryPlaneDetection(false);
        setTryHitTest(true);
      }
    }, 2000);

    // After 5 seconds total (2s plane + 3s hit-test), use default position
    const fallbackTimer = setTimeout(() => {
      if (!deskPosition) {
        console.warn('⏱️ All placement methods exhausted, using default position');
        setDeskPosition(new THREE.Vector3(0, -1.5, -1.5));
        setPlacementMethod('fallback');
      }
    }, 5000);

    return () => {
      clearTimeout(planeDetectionTimer);
      clearTimeout(fallbackTimer);
    };
  }, [isPresenting, deskPosition]);

  return (
    <>
      {/* Background - transparent for AR pass-through, visible in preview */}
      <color attach="background" args={['#87CEEB']} />

      <ambientLight intensity={0.5} />
      <directionalLight position={[2, 4, 2]} intensity={1} castShadow />

      {/* Step 1: Try plane detection first */}
      {!deskPosition && tryPlaneDetection && (
        <DeskDetector
          onDeskDetected={handleDeskDetected}
          visualizeDetection={true} // Shows best candidate plane with stability indicator
          autoPlaceThreshold={0.6} // Slightly higher threshold for better accuracy
          collectionTime={2000} // Collect planes for 2 seconds before placing
          stabilityThreshold={0.95} // 95% stability required
        />
      )}

      {/* Step 2: Fall back to hit-test if plane detection doesn't work */}
      {!deskPosition && tryHitTest && (
        <HitTestPlacement
          onDeskPlaced={handleHitTestPlacement}
          enabled={true}
        />
      )}

      {/* AR Debug Indicators - 3D geometry instead of Html (Html causes freezing in XR) */}
      {deskPosition && (
        <group>
          {/* Central status sphere above desktop */}
          <mesh position={[deskPosition.x, deskPosition.y + 0.6, deskPosition.z]}>
            <sphereGeometry args={[0.05]} />
            <meshBasicMaterial
              color={placementMethod === 'fallback' ? '#ffff00' : '#00ff00'}
              emissive={placementMethod === 'fallback' ? '#ffff00' : '#00ff00'}
              emissiveIntensity={1.5}
            />
          </mesh>

          {/* Corner markers to show desktop boundaries */}
          {/* Back-left corner */}
          <mesh position={[deskPosition.x - 1.0, deskPosition.y + 0.05, deskPosition.z - 0.75]}>
            <sphereGeometry args={[0.03]} />
            <meshBasicMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={1.0} />
          </mesh>
          {/* Back-right corner */}
          <mesh position={[deskPosition.x + 1.0, deskPosition.y + 0.05, deskPosition.z - 0.75]}>
            <sphereGeometry args={[0.03]} />
            <meshBasicMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={1.0} />
          </mesh>
          {/* Front-left corner */}
          <mesh position={[deskPosition.x - 1.0, deskPosition.y + 0.05, deskPosition.z + 0.75]}>
            <sphereGeometry args={[0.03]} />
            <meshBasicMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={1.0} />
          </mesh>
          {/* Front-right corner */}
          <mesh position={[deskPosition.x + 1.0, deskPosition.y + 0.05, deskPosition.z + 0.75]}>
            <sphereGeometry args={[0.03]} />
            <meshBasicMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={1.0} />
          </mesh>
        </group>
      )}

      {/* Render desktop and files once positioned */}
      {deskPosition && (
        <Physics gravity={[0, -9.8, 0]}>
          <VirtualDesktop position={deskPosition} />
          {files.map((file, i) => {
            // Arrange files in a grid pattern (3 columns)
            const col = i % 3;
            const row = Math.floor(i / 3);
            return (
              <FileObject
                key={file.id}
                file={file}
                position={[
                  deskPosition.x + (col - 1) * 0.5,  // -0.5, 0, 0.5
                  deskPosition.y + 0.5,
                  deskPosition.z + (row - 1) * 0.4   // -0.4, 0, 0.4
                ] as [number, number, number]}
              />
            );
          })}
        </Physics>
      )}
    </>
  );
};

// Canvas Error Handler Component
const CanvasErrorHandler = () => {
  const { gl } = useThree();
  
  useEffect(() => {
    // Check WebGL context
    if (!gl) {
      console.error('WebGL context not available');
      return;
    }

    const canvas = gl.domElement;
    
    // Check if context is lost
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      console.error('WebGL context lost!');
    };

    const handleContextRestored = () => {
      console.log('WebGL context restored');
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    // Log WebGL info
    const debugInfo = gl.getContextAttributes();
    console.log('WebGL Context Info:', {
      alpha: debugInfo?.alpha,
      antialias: debugInfo?.antialias,
      depth: debugInfo?.depth,
      stencil: debugInfo?.stencil,
      preserveDrawingBuffer: debugInfo?.preserveDrawingBuffer,
      powerPreference: debugInfo?.powerPreference,
      failIfMajorPerformanceCaveat: debugInfo?.failIfMajorPerformanceCaveat
    });

    return () => {
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
    };
  }, [gl]);

  return null;
};

const App = () => {
  const [webXRSupported, setWebXRSupported] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isIOSDevice, setIsIOSDevice] = useState(false);
  const [isXRViewerApp, setIsXRViewerApp] = useState(false);
  const [canvasError, setCanvasError] = useState<string | null>(null);
  const [webGLAvailable, setWebGLAvailable] = useState<boolean | null>(null);
  const [desktopMode, setDesktopMode] = useState(false);
  const [showDebugInfo, setShowDebugInfo] = useState(false);
  const [debugData, setDebugData] = useState<any>(null);

  useEffect(() => {
    const ios = isIOS();
    const xrViewer = isXRViewer();
    setIsIOSDevice(ios);
    setIsXRViewerApp(xrViewer);
    
    // Check WebGL support
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('webgl2');
    setWebGLAvailable(!!gl);
    
    if (!gl) {
      setCanvasError('WebGL is not supported on this device/browser');
      console.error('WebGL not available');
    }
    
    // Collect device info for debugging
    const deviceInfo = {
      userAgent: navigator.userAgent,
      isIOS: ios,
      isXRViewer: xrViewer,
      platform: navigator.platform,
      webXRAvailable: checkWebXRSupport(),
      webGLAvailable: !!gl,
      protocol: window.location.protocol,
      host: window.location.host,
      screenWidth: window.screen.width,
      screenHeight: window.screen.height,
      devicePixelRatio: window.devicePixelRatio
    };
    console.log('Device Info:', deviceInfo);
    setDebugData(deviceInfo);

    if (xrViewer) {
      console.warn('⚠️ XRViewer detected - This app is outdated and may have compatibility issues');
      setError('XRViewer is outdated and may not work properly. Use desktop mode, or try an Android device for full WebXR support.');
    }
    
    // Check WebXR support
    if (checkWebXRSupport()) {
      navigator.xr!.isSessionSupported('immersive-ar').then((supported) => {
        console.log('WebXR AR support:', supported);
        setWebXRSupported(supported);
        setDebugData((prev: any) => ({ ...prev, webXRARSupported: supported }));
        if (!supported) {
          // Enable desktop mode if AR is not supported
          setDesktopMode(true);
          if (ios) {
            setError('WebXR AR is not supported on iPhone/iPad Safari. Only Vision Pro Safari supports WebXR. Desktop mode enabled.');
          } else {
            console.log('WebXR AR not supported - enabling desktop mode');
          }
        }
      }).catch((err) => {
        console.error('WebXR check failed:', err);
        setWebXRSupported(false);
        setDesktopMode(true);
        setDebugData((prev: any) => ({ ...prev, webXRARSupported: false, webXRError: err.message }));
        setError('WebXR check failed. Desktop mode enabled.');
      });
    } else {
      console.warn('WebXR not available in this browser - enabling desktop mode');
      setWebXRSupported(false);
      setDesktopMode(true); // Enable desktop mode automatically
      setDebugData((prev: any) => ({ ...prev, webXRARSupported: false, desktopModeEnabled: true }));
      if (ios) {
        setError('WebXR is not supported on iPhone/iPad. Only Vision Pro Safari supports WebXR. Use an Android device for full WebXR support.');
      } else {
        // Desktop mode - no error, just info
        console.log('Desktop mode enabled - You can interact with the 3D scene using mouse');
      }
    }
  }, []);

  return (
    <>
      {/* AR Button - only functional if WebXR is available */}
      {!desktopMode && (
        <ARButton
          sessionInit={{
            optionalFeatures: ['plane-detection', 'hit-test', 'local-floor', 'bounded-floor'],
            requiredFeatures: [] // Don't require features for maximum compatibility
          }}
        />
      )}
      <Canvas 
        shadows
        camera={{ position: [2, 2, 2], fov: 50 }}
        onCreated={({ gl, scene, camera }) => {
          console.log('Canvas created successfully');
          console.log('Scene:', scene);
          console.log('Camera:', camera);
          console.log('Renderer:', gl);
          console.log('Desktop mode:', desktopMode);
          
          // Set up error handling
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            console.error('WebGL context lost!');
            setCanvasError('WebGL context lost - try reloading the page');
          });
        }}
        onError={(error: any) => {
          console.error('Canvas error:', error);
          setCanvasError(`Canvas error: ${error?.message || String(error) || 'Unknown error'}`);
        }}
        gl={{ 
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          failIfMajorPerformanceCaveat: false
        }}
      >
        <Suspense fallback={null}>
          <CanvasErrorHandler />
          <ViewerProvider>
            {desktopMode ? (
              <DesktopScene />
            ) : (
              <XR>
                <ARScene />
              </XR>
            )}
          </ViewerProvider>
        </Suspense>
      </Canvas>
      
      {/* Debug Toggle Button */}
      <button
        onClick={() => setShowDebugInfo(!showDebugInfo)}
        style={{
          position: 'absolute',
          top: '20px',
          right: '20px',
          padding: '10px 15px',
          background: showDebugInfo ? 'rgba(255, 165, 0, 0.8)' : 'rgba(0, 0, 0, 0.7)',
          color: 'white',
          border: '2px solid rgba(255, 255, 255, 0.3)',
          borderRadius: '10px',
          cursor: 'pointer',
          fontFamily: 'sans-serif',
          fontSize: '14px',
          fontWeight: 'bold',
          zIndex: 1001,
          transition: 'all 0.3s ease'
        }}
      >
        {showDebugInfo ? '🔍 Hide Debug' : '🔍 Show Debug'}
      </button>

      {/* Debug Info Panel */}
      {showDebugInfo && debugData && (
        <div style={{
          position: 'absolute',
          top: '60px',
          right: '20px',
          background: 'rgba(0, 0, 0, 0.9)',
          color: '#0f0',
          padding: '15px',
          borderRadius: '10px',
          fontFamily: 'monospace',
          fontSize: '12px',
          maxWidth: '400px',
          maxHeight: '80vh',
          overflow: 'auto',
          zIndex: 1001,
          border: '2px solid rgba(0, 255, 0, 0.3)',
          boxShadow: '0 0 20px rgba(0, 255, 0, 0.2)'
        }}>
          <div style={{ marginBottom: '10px', borderBottom: '1px solid rgba(0, 255, 0, 0.3)', paddingBottom: '10px' }}>
            <strong style={{ color: '#0f0', fontSize: '14px' }}>🐛 DEBUG INFO</strong>
          </div>
          <div style={{ lineHeight: '1.6' }}>
            <div><strong>Platform:</strong> {debugData.platform}</div>
            <div><strong>iOS:</strong> {debugData.isIOS ? '✅ Yes' : '❌ No'}</div>
            <div><strong>XRViewer:</strong> {debugData.isXRViewer ? '⚠️ Yes' : '❌ No'}</div>
            <div><strong>WebGL:</strong> {debugData.webGLAvailable ? '✅ Available' : '❌ Not Available'}</div>
            <div><strong>WebXR:</strong> {debugData.webXRAvailable ? '✅ Available' : '❌ Not Available'}</div>
            <div><strong>WebXR AR Support:</strong> {webXRSupported === true ? '✅ Yes' : webXRSupported === false ? '❌ No' : '⏳ Checking...'}</div>
            <div><strong>Desktop Mode:</strong> {desktopMode ? '✅ Active' : '❌ Inactive'}</div>
            <div><strong>Protocol:</strong> {debugData.protocol}</div>
            <div><strong>Host:</strong> {debugData.host}</div>
            <div><strong>Screen:</strong> {debugData.screenWidth} × {debugData.screenHeight}</div>
            <div><strong>Pixel Ratio:</strong> {debugData.devicePixelRatio}</div>
            {error && (
              <div style={{ marginTop: '10px', color: '#f00', borderTop: '1px solid rgba(255, 0, 0, 0.3)', paddingTop: '10px' }}>
                <strong>Error:</strong> {error}
              </div>
            )}
            {canvasError && (
              <div style={{ marginTop: '10px', color: '#f00' }}>
                <strong>Canvas Error:</strong> {canvasError}
              </div>
            )}
            <div style={{ marginTop: '10px', fontSize: '10px', color: '#888', borderTop: '1px solid rgba(0, 255, 0, 0.3)', paddingTop: '10px' }}>
              <div><strong>User Agent:</strong></div>
              <div style={{ wordBreak: 'break-all', fontSize: '10px' }}>{debugData.userAgent}</div>
            </div>
          </div>
        </div>
      )}

      {showDebugInfo && (
        <div style={{
          position: 'absolute', 
          top: '20px', 
          left: '50%', 
          transform: 'translateX(-50%)', 
          color: 'white', 
          background: 'rgba(0,0,0,0.7)', 
          padding: '15px 25px', 
          borderRadius: '20px',
          pointerEvents: 'none',
          textAlign: 'center',
          fontFamily: 'sans-serif',
          maxWidth: '90%',
          zIndex: 1000
        }}>
        <h2 style={{ margin: '0 0 10px 0', fontSize: '18px' }}>Mixed Reality Desktop</h2>
        {error && (
          <div style={{
            background: 'rgba(255, 0, 0, 0.3)',
            padding: '10px',
            borderRadius: '10px',
            marginBottom: '10px',
            fontSize: '12px'
          }}>
            ⚠️ {error}
          </div>
        )}
        {isXRViewerApp && (
          <div style={{
            background: 'rgba(255, 0, 0, 0.5)',
            padding: '10px',
            borderRadius: '10px',
            marginBottom: '10px',
            fontSize: '12px',
            fontWeight: 'bold'
          }}>
            ⚠️ XRViewer Detected: This app is outdated and may show a black screen. 
            Use desktop mode (automatic), or try an Android device for full WebXR support.
          </div>
        )}
        {isIOSDevice && !isXRViewerApp && (
          <div style={{
            background: 'rgba(255, 165, 0, 0.3)',
            padding: '10px',
            borderRadius: '10px',
            marginBottom: '10px',
            fontSize: '12px'
          }}>
            📱 iOS Device Detected: WebXR support is limited. See console for details.
          </div>
        )}
        {canvasError && (
          <div style={{
            background: 'rgba(255, 0, 0, 0.5)',
            padding: '10px',
            borderRadius: '10px',
            marginBottom: '10px',
            fontSize: '12px'
          }}>
            🚫 {canvasError}
          </div>
        )}
        {webGLAvailable === false && (
          <div style={{
            background: 'rgba(255, 0, 0, 0.5)',
            padding: '10px',
            borderRadius: '10px',
            marginBottom: '10px',
            fontSize: '12px'
          }}>
            🚫 WebGL not available - This app requires WebGL support
          </div>
        )}
        {desktopMode && (
          <div style={{
            background: 'rgba(0, 255, 0, 0.3)',
            padding: '10px',
            borderRadius: '10px',
            marginBottom: '10px',
            fontSize: '12px'
          }}>
            🖥️ Desktop Mode Active
            <p style={{ margin: '5px 0 0 0', fontSize: '11px' }}>
              Use mouse to orbit, zoom, and pan. Click AR button above to try AR mode.
            </p>
          </div>
        )}
        {webXRSupported === false && !error && !desktopMode && (
          <p style={{ fontSize: '12px', margin: '5px 0' }}>
            WebXR not available. Check browser console (F12) for details.
          </p>
        )}
        {!desktopMode && (
          <>
            <p style={{ fontSize: '12px', margin: '5px 0' }}>1. Scan floor/table to find reticle.</p>
            <p style={{ fontSize: '12px', margin: '5px 0' }}>2. Tap to create desktop.</p>
            <p style={{ fontSize: '12px', margin: '5px 0' }}>3. Drag & Throw files!</p>
          </>
        )}
        {desktopMode && (
          <>
            <p style={{ fontSize: '12px', margin: '5px 0' }}>🖱️ Mouse Controls:</p>
            <p style={{ fontSize: '11px', margin: '2px 0' }}>• Click + Drag File: Move file</p>
            <p style={{ fontSize: '11px', margin: '2px 0' }}>• Shift + Drag: Rotate camera</p>
            <p style={{ fontSize: '11px', margin: '2px 0' }}>• Right Click + Drag: Pan camera</p>
            <p style={{ fontSize: '11px', margin: '2px 0' }}>• Scroll: Zoom in/out</p>
            <p style={{ fontSize: '11px', margin: '2px 0' }}>• Click empty space: Rotate camera</p>
          </>
        )}
        </div>
      )}
    </>
  );
};

// Global error handler with physics initialization error suppression
let physicsInitErrorCount = 0;
const MAX_PHYSICS_ERRORS_TO_SHOW = 5;

window.addEventListener('error', (event) => {
  // Suppress known cannon.js physics initialization errors
  const message = event.message || event.error?.message || '';

  if (message.includes('Cannot read properties of undefined (reading \'value\')')) {
    physicsInitErrorCount++;

    // Only show the first few errors, then suppress
    if (physicsInitErrorCount <= MAX_PHYSICS_ERRORS_TO_SHOW) {
      console.warn(`⚠️ Physics initialization error #${physicsInitErrorCount} (suppressing further similar errors)`);
    } else if (physicsInitErrorCount === MAX_PHYSICS_ERRORS_TO_SHOW + 1) {
      console.warn('📊 Physics initialization: Suppressed additional errors (this is normal during startup)');
    }

    // Prevent the error from appearing in console
    event.preventDefault();
    return;
  }

  // Log all other errors normally
  console.error('Global error:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
});

// Initialize file system provider
const mockFileSystem = new MockFileSystemProvider();

const rootElement = window.document.getElementById('root');
if (!rootElement) {
  console.error('Root element not found!');
} else {
  const root = createRoot(rootElement);
  root.render(
    <ErrorBoundary>
      <FileSystemProviderComponent initialProvider={mockFileSystem}>
        <App />
      </FileSystemProviderComponent>
    </ErrorBoundary>
  );
}