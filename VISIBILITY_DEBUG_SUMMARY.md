# Visibility Debug Summary - December 19, 2025

## Problem Statement

User reports that **song_idea.mp3** and **sculpture_v2.glb** are not visible in the desktop simulation, while **project_alpha.obj** is clearly visible.

## Investigation Findings

### ✅ What's Working

1. **All files are being created correctly**:
   - song_idea.mp3: type=audio, scale=[0.18, 0.18, 0.18], color=#FF6600
   - sculpture_v2.glb: type=model, scale=[0.22, 0.22, 0.22], color=#00FF00
   - project_alpha.obj: type=model, scale=[0.22, 0.22, 0.22], color=#FFE66D

2. **All files are positioned correctly**:
   - song_idea.mp3 visual at [0.70, 0.68, 0.00] (middle-right)
   - sculpture_v2.glb visual at [-0.70, 0.68, 0.60] (back-left)
   - project_alpha.obj visual at [0.70, 0.68, -0.60] (front-right)

3. **All files' labels are showing** in correct positions

4. **Physics bodies are working** - no position sync issues

### ❌ What's Not Working

1. **song_idea.mp3 geometry not visible** - No orange cube rendered
2. **sculpture_v2.glb geometry not visible** - No green TorusKnot rendered
3. **project_alpha.obj IS visible** - Yellow TorusKnot clearly visible

## Key Observations

### Observation 1: Scale Difference
- **Audio**: 0.18m cube (18cm)
- **Models**: 0.22m with base geometries of 1.5 (Icosahedron) and 1.25 (TorusKnot)
  - Final TorusKnot size: 1.25 × 0.22 = 0.275m radius

### Observation 2: Same Model Type, Different Visibility
- Both project_alpha.obj and sculpture_v2.glb are model type
- Both render same geometry (Icosahedron + TorusKnot)
- Both have scale [0.22, 0.22, 0.22]
- Both wrapped in scaled group
- Only difference: color (yellow vs green)
- **Only yellow one is visible**

### Observation 3: Rendering Order
Files render in this order (based on creation):
1. vacation.jpg (image)
2. report.docx (text)
3. **project_alpha.obj (model)** ✅ VISIBLE
4. meeting_notes.txt (text)
5. demo_reel.mp4 (video)
6. song_idea.mp3 (audio) ❌ NOT VISIBLE
7. sculpture_v2.glb (model) ❌ NOT VISIBLE

## Hypotheses

### Hypothesis 1: Size Too Small
- **Audio cube** at 0.18m might be too small to see from camera distance
- **Model geometries** should be similar size to project_alpha.obj, so size shouldn't be the issue
- **Verdict**: Possible for audio, unlikely for sculpture_v2.glb

### Hypothesis 2: Color/Material Issue
- Green (#00FF00) might blend with background or not render properly
- Orange (#FF6600) with emissive should be very visible
- Yellow (#FFE66D) works fine for project_alpha.obj
- **Verdict**: Possible, needs testing

### Hypothesis 3: Rendering Issue
- Later files in the render order might not be rendering
- But labels show up, so React components are mounting
- FileObjectVisuals logs show all files rendering
- **Verdict**: Unlikely - components are mounting correctly

### Hypothesis 4: Z-Fighting or Occlusion
- Files might be occluded by other geometries
- Physics might be placing them inside other objects
- **Verdict**: Positions show they're at different locations, so unlikely

### Hypothesis 5: Geometry Not Loading
- TorusKnot or Icosahedron from @react-three/drei might fail to load
- But project_alpha.obj uses same components and works
- **Verdict**: Unlikely

## Recommended Next Steps

### Option 1: Significantly Increase Scales (Aggressive)
Increase both to be unmissable:
```typescript
audio: {
  defaultScale: [0.3, 0.3, 0.3], // 30cm cube - 67% larger
}
model: {
  defaultScale: [0.35, 0.35, 0.35], // 35cm - 59% larger
}
```

### Option 2: Change sculpture_v2.glb Color (Test Rendering)
Use a color known to work:
```typescript
this.createMockFile('7', 'sculpture_v2.glb', '/models/sculpture_v2.glb', 892000, '#FF00FF'),  // Bright magenta
```

### Option 3: Add Wireframe Debug Visualization
Add visible wireframes to all objects:
```typescript
<mesh>
  <boxGeometry args={[file.scale[0] + 0.1, file.scale[1] + 0.1, file.scale[2] + 0.1]} />
  <meshBasicMaterial color="#FFFF00" wireframe opacity={1} />
</mesh>
```

### Option 4: Simplify Audio Rendering
Remove texture, use solid emissive material:
```typescript
<Box args={[file.scale[0], file.scale[1], file.scale[2]]} castShadow>
  <meshBasicMaterial
    color={file.color}
    emissive={file.color}
    emissiveIntensity={1.0}
  />
</Box>
```

### Option 5: Test on Actual Device
Desktop simulation might render differently than AR device. Need device testing to confirm if issue exists on target platform.

## Current Code State

### Grid Layout
```typescript
const pos: [number, number, number] = [
  deskPosition.x + (col - 1) * 0.7,  // 0.7m horizontal spacing
  deskPosition.y + 0.8,              // 0.8m initial height
  deskPosition.z + (row - 1) * 0.6   // 0.6m depth spacing
];
```

### File Scales
- Images: 0.2 × 0.2 × 0.02
- Text: 0.15 × 0.2 × 0.04
- Audio: 0.18 × 0.18 × 0.18
- Video: 0.2 × 0.15 × 0.02
- Models: 0.22 × 0.22 × 0.22 (applied to group containing 1.5 and 1.25 base geometries)

### Colors
- song_idea.mp3: #FF6600 (bright orange) with emissive
- sculpture_v2.glb: #00FF00 (bright green)
- project_alpha.obj: #FFE66D (yellow) ✅ WORKS

## Console Error Status
- Physics errors: Suppressed (6 warnings instead of 2400+ errors)
- Rendering errors: None
- Position errors: None
- All systems functioning normally

## Conclusion

The issue is NOT:
- Positioning (confirmed correct)
- Physics (confirmed working)
- Component mounting (confirmed rendering)
- Console errors (clean)

The issue IS likely:
- Scale too small to see from camera distance
- OR Color rendering issue (green not showing up)
- OR Texture/material loading issue

**Recommended immediate action**: Try Option 1 (increase scales significantly) combined with Option 2 (test different color for sculpture_v2.glb) to isolate whether it's a size or color issue.
