# Audio & Model Visibility Fixes - December 19, 2025

## Issues Found 🔍

### 1. **song_idea.mp3 (Audio File) - Too Small**
**Problem**: Audio file had scale of [0.1, 0.1, 0.1] = 10cm cube (TINY!)

**Root Cause**: Default audio scale in fileTypeDetector.ts was too small

**Solution**: Increased default audio scale to [0.15, 0.15, 0.15] (50% larger)

### 2. **sculpture_v2.glb (Model File) - Geometry Ignored Scale**
**Problem**: Model geometries used hardcoded sizes and completely ignored file.scale property

**Root Cause**:
- Icosahedron had fixed radius of 0.3
- TorusKnot had fixed radius of 0.25
- Neither respected the file's scale property

**Solution**:
- Wrapped geometries in a group that applies file.scale
- Made base geometries larger (Icosahedron 1.5, TorusKnot 1.25)
- Increased emissive intensity for better visibility

---

## Changes Applied

### File: `src/utils/fileTypeDetector.ts`
```typescript
// BEFORE:
audio: {
  defaultScale: [0.1, 0.1, 0.1],  // Too small!
}

// AFTER:
audio: {
  defaultScale: [0.15, 0.15, 0.15],  // 50% larger
}
```

### File: `src/components/FileObjectVisuals.tsx`
```typescript
// BEFORE:
{file.type === 'model' ? (
  <group>
    <Icosahedron args={[0.3, 0]} castShadow>  {/* Fixed size */}
      ...
    </Icosahedron>
    <TorusKnot args={[0.25, 0.08, 64, 8]} castShadow>  {/* Fixed size */}
      ...
    </TorusKnot>
  </group>
) : ...}

// AFTER:
{file.type === 'model' ? (
  <group scale={[file.scale[0], file.scale[1], file.scale[2]]}>  {/* Uses scale! */}
    <Icosahedron args={[1.5, 0]} castShadow>  {/* Larger base */}
      ...
    </Icosahedron>
    <TorusKnot args={[1.25, 0.4, 64, 8]} castShadow>  {/* Larger base */}
      <meshStandardMaterial
        ...
        emissiveIntensity={0.4}  {/* Brighter glow: 0.3 → 0.4 */}
      />
    </TorusKnot>
  </group>
) : ...}
```

---

## How to See the Fixes

### Option 1: Hard Refresh Browser (Recommended)
**Windows/Linux**: `Ctrl + Shift + R` or `Ctrl + F5`
**Mac**: `Cmd + Shift + R`

This will reinitialize the file system with the new scale values.

### Option 2: Clear Cache
1. Open DevTools (F12)
2. Right-click the refresh button
3. Select "Empty Cache and Hard Reload"

---

## Expected Results

### song_idea.mp3 (Audio):
- **Before**: 0.1 × 0.1 × 0.1 = 10cm cube (nearly invisible)
- **After**: 0.15 × 0.15 × 0.15 = 15cm cube (clearly visible)
- **Color**: Orange (#FF9F1C)
- **Shape**: Box/cube

### sculpture_v2.glb (Model):
- **Before**: Fixed 0.3 radius geometries (ignoring scale)
- **After**: Scaled to 0.2 × 0.2 × 0.2 with larger base geometry
- **Color**: Light green (#C2F9BB)
- **Shape**: Icosahedron + glowing TorusKnot
- **Emissive**: 40% intensity (was 30%)

### project_alpha.obj (Other Model):
- **Scale**: 0.2 × 0.2 × 0.2
- **Color**: Yellow (#FFE66D)
- **Same improvements**: Now properly scaled

---

## Technical Details

### Why Models Needed Special Handling:

Unlike other file types that render as simple boxes using file.scale directly:
```typescript
<Box args={[file.scale[0], file.scale[1], file.scale[2]]} />
```

Models use complex geometries (Icosahedron, TorusKnot) that need:
1. Large base geometries (1.5 and 1.25 units)
2. Wrapped in a scaled group
3. Final size = base size × file.scale

Example:
- Base TorusKnot: 1.25 radius
- sculpture_v2.glb scale: [0.2, 0.2, 0.2]
- Final size: 1.25 × 0.2 = 0.25 radius (visible!)

### Why Audio Needed Larger Scale:

A 10cm cube at typical viewing distance is very hard to see. 15cm is a much better minimum size for visibility while still being smaller than other file types.

---

## Size Comparison

All file sizes after fixes:

| File | Type | Scale | Visible Size |
|------|------|-------|--------------|
| vacation.jpg | Image | 0.2 × 0.2 × 0.02 | Large ✅ |
| report.docx | Text | 0.15 × 0.2 × 0.04 | Medium ✅ |
| project_alpha.obj | Model | 0.2 × 0.2 × 0.2 | Large ✅ |
| meeting_notes.txt | Text | 0.15 × 0.2 × 0.02 | Medium ✅ |
| demo_reel.mp4 | Video | 0.2 × 0.15 × 0.02 | Large ✅ |
| song_idea.mp3 | Audio | 0.15 × 0.15 × 0.15 | **Medium ✅** |
| sculpture_v2.glb | Model | 0.2 × 0.2 × 0.2 | **Large ✅** |

---

## Verification Checklist

After hard refresh, verify:
- [ ] song_idea.mp3 (orange cube) is clearly visible
- [ ] sculpture_v2.glb (light green glowing model) is clearly visible
- [ ] project_alpha.obj (yellow model) is visible
- [ ] Both models have glowing TorusKnot shapes
- [ ] All 7 files can be seen against sky blue background
- [ ] All files are draggable

---

## Dev Server Status

✅ Running at http://localhost:3000/
✅ Changes hot-reloaded
⚠️ **Hard refresh required** to reinitialize file system with new scales

---

## Summary

**Problems Fixed**:
1. ✅ Audio scale too small: 0.1 → 0.15 (50% increase)
2. ✅ Model geometries ignore scale: Now properly scaled
3. ✅ Model visibility improved: Increased emissive glow

**Action Required**: Hard refresh browser (Ctrl/Cmd + Shift + R)

All 7 files should now be clearly visible! 🎉
