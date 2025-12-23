# Milestone 3 - Remaining Work

**Last Updated**: December 23, 2025
**Branch**: `feature/milestone-3-integration`
**Status**: ~85% Complete (Desktop Mode Complete, AR Mode Pending)

---

## ✅ What's Complete

### Desktop Mode File Viewing (100%)
- ✅ ViewerContext architecture for centralized state management
- ✅ Four viewer components (Image, Text, Audio, Video)
- ✅ Double-click interaction to open/close files
- ✅ Content loading with `useFileContent` hook
- ✅ Loading states and error handling
- ✅ Visual feedback (green labels, instructions)
- ✅ Drag prevention when files are open
- ✅ Resource cleanup (textures, media elements)
- ✅ Clean code (debug code removed in commit 5b19ded)

### AR Mode Infrastructure (100%)
- ✅ AR mode fully implemented (WebXR integration)
- ✅ Desk detection with ML-based plane detection
- ✅ Hit-test placement
- ✅ Controller-based file interactions (drag & drop)
- ✅ Visual feedback (3D geometry, no HTML)
- ✅ Progress indicators and plane overlays
- ✅ Physics integration in AR

---

## ❌ What's Remaining

### 1. AR Mode File Viewing (HIGH PRIORITY)
**Location**: `src/components/ARFileObject.tsx`

**Tasks**:
- [ ] Import ViewerContext and useFileContent hook
- [ ] Add file opening interaction (e.g., double-select or hold gesture)
- [ ] Load file content when opened in AR
- [ ] Position viewers appropriately in AR space (relative to file position)
- [ ] Render viewers in AR mode (same as desktop but maybe different positioning)
- [ ] Handle viewer closing in AR
- [ ] Test viewer visibility and interactions in AR

**Implementation Notes**:
- Desktop uses double-click; AR should use double-select or hold-select
- Viewers should position above/in front of file object (like desktop)
- Use ViewerContext.openViewer() and closeViewer() methods
- Check if viewers need to be rendered outside Physics in AR scene too

**Reference Files**:
- `src/components/DesktopFileObject.tsx` (lines 68-386) - Complete working implementation
- `src/core/ViewerContext.tsx` - Context API to use
- `index.tsx` (lines 176-193) - How viewers are rendered at scene level

---

### 2. Manual Testing (REQUIRED BEFORE MERGE)

#### Desktop Mode Testing
- [ ] Test image file (vacation.jpg)
  - [ ] Double-click opens
  - [ ] Image displays correctly
  - [ ] Double-click closes
  - [ ] No memory leaks (check DevTools)

- [ ] Test text file (report.docx, meeting_notes.txt)
  - [ ] Text displays with word wrap
  - [ ] Font size readable
  - [ ] Can close properly

- [ ] Test audio file (song_idea.mp3)
  - [ ] Waveform displays
  - [ ] Play/pause works
  - [ ] Timeline shows duration
  - [ ] Audio stops on close

- [ ] Test video file (demo_reel.mp4)
  - [ ] Video texture renders
  - [ ] Play/pause works
  - [ ] Can close properly

- [ ] Test interactions
  - [ ] Cannot drag while file is open
  - [ ] File label turns green when open
  - [ ] Multiple files can be open simultaneously
  - [ ] Closing one file doesn't affect others

#### AR Mode Testing (After Implementation)
- [ ] Test on Android device with Chrome
  - [ ] AR session starts
  - [ ] Can place desktop
  - [ ] Can select files with controller
  - [ ] Can open files (new interaction)
  - [ ] Viewers render and are visible
  - [ ] Can close viewers
  - [ ] Performance is acceptable

- [ ] Test on Vision Pro (if available)
  - [ ] Same tests as Android
  - [ ] Hand tracking works (if implemented)

---

### 3. Known Issues to Address

#### Rendering Mystery (RESOLVED but may reoccur)
- **Issue**: Last 2 files in array weren't rendering
- **Temporary Fix**: Swapped file order in MockFileSystemProvider
- **Proper Fix Needed**: Investigate React Three Fiber mounting order
- **Reference**: `RENDERING_MYSTERY.md`

#### AR Platform Limitations (DOCUMENTED)
- **iOS Safari/Chrome**: No WebXR support (Vision Pro only)
- **XRViewer**: Outdated app, black screen on iOS 15+
- **Recommendation**: Test on Android devices or Vision Pro
- **Reference**: `IOS_TESTING.md`, `XRVIEWER_BLACK_SCREEN.md`

---

### 4. Documentation Updates (BEFORE MERGE)
- [ ] Update `MILESTONES.md` - Mark Milestone 3 as 100% complete
- [ ] Update `CURRENT_STATE.md` - Change AR mode from ❌ to ✅
- [ ] Update `MILESTONE_3_INTEGRATION_COMPLETE.md` - Add AR implementation notes
- [ ] Create `TESTING_RESULTS.md` - Document manual testing results

---

## 🔧 How to Continue

### Step 1: Implement AR File Viewing
```bash
# Make sure you're on the right branch
git checkout feature/milestone-3-integration

# Open ARFileObject.tsx
code src/components/ARFileObject.tsx

# Follow the implementation pattern from DesktopFileObject.tsx:
# 1. Import ViewerContext and useFileContent
# 2. Add state for file opening (isOpen, lastSelectTime)
# 3. Add double-select detection in onSelectStart
# 4. Call load() when opening, unload() when closing
# 5. Use ViewerContext.openViewer() when content loads
# 6. Test in AR mode
```

### Step 2: Update AR Scene to Render Viewers
```bash
# Open index.tsx
code index.tsx

# Check ARScene component (around line 215-300)
# May need to add similar viewer rendering as DesktopScene:
# - Wrap ARScene children with ViewerProvider
# - Render viewers outside Physics component
# - Map over viewerContext.openViewers like in DesktopScene
```

### Step 3: Test Everything
```bash
# Start dev server
npm run dev

# Test desktop mode first (easier to debug)
# Open http://localhost:5173 in browser

# Then test AR mode
# Use ngrok for HTTPS: ngrok http 5173
# Open ngrok URL on Android device
```

### Step 4: Merge to Dev
```bash
# After all tests pass
git add -A
git commit -m "feat: Complete Milestone 3 - Add AR file viewing"
git checkout dev
git merge feature/milestone-3-integration
git push origin dev
```

---

## 📚 Key Files Reference

### Implementation Files
- `src/components/ARFileObject.tsx` - AR file object (needs viewer integration)
- `src/components/DesktopFileObject.tsx` - Desktop file object (complete reference)
- `src/core/ViewerContext.tsx` - Viewer state management
- `src/hooks/useFileContent.ts` - Content loading hook
- `src/utils/fileLoaders.ts` - File loading utilities
- `index.tsx` - Main app and scene setup

### Viewer Components
- `src/components/viewers/ImageViewer.tsx` - Image display
- `src/components/viewers/TextViewer.tsx` - Text display
- `src/components/viewers/AudioViewer.tsx` - Audio player
- `src/components/viewers/VideoViewer.tsx` - Video player

### Documentation
- `MILESTONE_3_INTEGRATION_COMPLETE.md` - Desktop implementation summary
- `MILESTONES.md` - Overall project milestones
- `CURRENT_STATE.md` - Current project status
- `RENDERING_MYSTERY.md` - Rendering issue investigation
- `IOS_TESTING.md` - iOS/AR testing guide
- `AR_FIXES_SUMMARY.md` - AR issues and fixes

---

## 💡 Implementation Tips

### For AR File Opening Gesture:
```typescript
// Option 1: Double-select (like double-click)
const onSelectStart = (e: any) => {
  const now = Date.now();
  const timeSinceLastSelect = now - lastSelectTime.current;
  lastSelectTime.current = now;

  if (timeSinceLastSelect < 300) {
    // Double-select detected - open/close file
    if (isOpen) {
      viewerContext.closeViewer(file.id);
      unload();
    } else {
      load(); // Triggers useEffect to open viewer
    }
    return;
  }

  // Single select - start dragging
  setActiveController(e.target);
};

// Option 2: Hold gesture
// Track select duration, open if held for 1 second
```

### For Viewer Positioning in AR:
```typescript
// Position viewer above and in front of file (like desktop)
const viewerPos: [number, number, number] = [
  currentPos.x,
  currentPos.y + 0.6,  // 60cm above file
  currentPos.z + 0.4   // 40cm forward
];
```

### For Viewer Rendering in AR:
```typescript
// In ARScene, add similar to DesktopScene (index.tsx line 176-193)
{Array.from(viewerContext.openViewers.entries()).map(([fileId, viewer]) => (
  <group key={fileId} position={viewer.position}>
    {viewer.content.type === 'image' && ...}
    {viewer.content.type === 'text' && ...}
    {viewer.content.type === 'audio' && ...}
    {viewer.content.type === 'video' && ...}
  </group>
))}
```

---

## 🎯 Success Criteria

### AR Implementation Complete When:
- [ ] Can open files in AR mode with controller gesture
- [ ] Viewers render and are visible in AR
- [ ] All 4 viewer types work in AR (image, text, audio, video)
- [ ] Can close viewers in AR
- [ ] Performance is acceptable (60fps or close)
- [ ] No crashes or errors

### Milestone 3 Complete When:
- [ ] AR implementation done
- [ ] All manual tests pass (desktop + AR)
- [ ] Documentation updated
- [ ] No known critical bugs
- [ ] Code merged to dev branch

---

## 📊 Estimated Effort

- **AR File Viewing Implementation**: 2-3 hours
- **Manual Testing (Desktop)**: 1 hour
- **Manual Testing (AR on Device)**: 1-2 hours
- **Bug Fixes**: 1-3 hours (depending on issues found)
- **Documentation**: 30 minutes

**Total**: ~6-10 hours to complete Milestone 3

---

## 🚀 Next Milestone After This

Once Milestone 3 is complete, consider:
- **Milestone 4**: 3D Model Support (GLB/OBJ loading)
- **Milestone 2**: Enhanced Interactions (two-hand pinch-to-scale)
- **Milestone 1**: Real File System (pluggable providers)

See `MILESTONES.md` for full roadmap.
