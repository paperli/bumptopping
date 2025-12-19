# AR Debugging Guide

## What I Just Added

### 1. **Test Sphere - ALWAYS Visible**
- Red sphere at position [0, 1.6, -1]
- Should be visible at eye level, slightly in front
- If you DON'T see this red sphere → rendering issue

### 2. **Progress Indicator**
- Orange/green sphere at [0, 1.5, -1]
- Should appear while collecting planes
- Orange = no planes, Green = planes found

### 3. **Plane Overlay**
- Green semi-transparent square on detected desk
- Only visible if `visualizeDetection={true}` (it is enabled)

### 4. **Object Selection Feedback**
- **Yellow wireframe** when pointing at object (hover)
- **Bright green wireframe** + **bright green sphere on top** when grabbed
- The green sphere should be VERY obvious

### 5. **Extensive Console Logging**
Every action now logs to console

---

## Testing Steps

### Step 1: Check Console Immediately

**Refresh the page on your Android device**

**Open Chrome DevTools** on your desktop:
1. Desktop Chrome → More Tools → Inspect Devices
2. Or visit: `chrome://inspect/#devices`
3. Click "Inspect" under your phone
4. Open Console tab

### Step 2: Enter AR and Watch Console

**You should see**:
```
✅ Plane detection is supported and enabled
DeskDetector render: {hasPlacedDesk: false, isCollecting: true, ...}
DeskDetector render: {hasPlacedDesk: false, isCollecting: true, ...}
```

**Look for**:
- Are there repeated "DeskDetector render" logs?
- Does it say `supportEnabled: true`?
- Does `detectedPlanesCount` increase from 0?

### Step 3: Look for Visual Indicators

**What you SHOULD see**:
1. **Red test sphere** - eye level, straight ahead
2. **Orange/green indicator sphere** - just below red sphere

**If you DON'T see them**:
- Check console for errors
- They might be behind you or positioned wrong for AR

### Step 4: Point at Desk

**Watch Console for**:
```
Detected 1 plane(s)
Planes: 1, Best confidence: 0.72, Stable: false, Time: 0.5s
DeskDetector render: {detectedPlanesCount: 1, hasBestCandidate: true}
```

**Look for**:
- Does `detectedPlanesCount` go above 0?
- Does `hasBestCandidate` turn true?
- Do you see a **green plane overlay** on your desk?

### Step 5: Test Object Selection

**Point controller at an object**

**Watch Console for**:
```
Hover: vacation.jpg
```

**Look for**:
- **Yellow wireframe** around object
- Console log "Hover: [filename]"

**If you see yellow** → Hover is working!

### Step 6: Try to Grab Object

**Press select button/trigger**

**Watch Console for**:
```
AR Object Select Start: vacation.jpg Event: {target: "Group", ...}
Controller set, activeController: true
```

**Look for**:
- **Bright green wireframe** around object
- **Bright green sphere** floating above object
- Console says "Controller set, activeController: true"

**If you see green sphere** → Selection is working!

### Step 7: Try to Drag

**While holding select, move controller**

**Watch Console for**:
```
Dragging vacation.jpg: {dist: "0.15", velocity: {...}}
Dragging vacation.jpg: {dist: "0.12", velocity: {...}}
Dragging vacation.jpg: {dist: "0.08", velocity: {...}}
```

**Look for**:
- Continuous "Dragging" logs
- `dist` value changing as you move
- Object should move

**If you see dragging logs but object doesn't move** → Physics issue

---

## Diagnostic Decision Tree

### Problem: No indicators visible at all

**Check Console**:
- Do you see "DeskDetector render" logs?
  - **NO** → Component not rendering at all
  - **YES** → Continue

- Do you see any Three.js/rendering errors?
  - **YES** → Note the error, that's the issue
  - **NO** → Indicators might be positioned wrong for AR

**Try**: Move your head around, look up/down/left/right
- Red sphere should be ~1.6m high, 1m in front

### Problem: See indicators but no plane overlay

**Check Console**:
- Does `detectedPlanesCount` increase above 0?
  - **NO** → Plane detection not working
    - Check: `supportEnabled: true`?
    - Is `'plane-detection'` in sessionInit?
  - **YES** → Continue

- Does `hasBestCandidate` become true?
  - **NO** → Planes detected but filtered out (confidence too low)
  - **YES** → Overlay should be visible, maybe positioned weird

### Problem: Can select but not drag

**Check Console after selecting**:
- Do you see "AR Object Select Start"?
  - **NO** → Selection not registering
  - **YES** → Continue

- Does it say "Controller set, activeController: true"?
  - **NO** → Controller not captured from event
  - **YES** → Continue

- While holding select, do you see "Dragging [name]" logs?
  - **NO** → useFrame not running or activeController not set
  - **YES** → Continue

- Are velocity values non-zero?
  - **NO** → Controller position not updating
  - **YES** → Physics might be locked/sleeping

**Try**: Check if green sphere appears on top of object
- **NO green sphere** → activeController is null
- **YES green sphere** → Controller is set, physics issue

### Problem: Dragging logs but object doesn't move

**This means**:
- Selection works ✓
- Controller tracking works ✓
- Velocity is being set ✓
- **But physics is ignoring the velocity**

**Possible causes**:
1. Physics body is sleeping (we call `api.wakeUp()` but might not work)
2. Mass is too high
3. Damping is too high
4. Something else is constraining it

**Check**: Are other objects moving? (collisions, gravity)
- **NO** → All physics frozen
- **YES** → Just this object's drag not working

---

## Console Command Tests

**While in AR, type in console**:

### Test 1: Check XR State
```javascript
console.log('XR Session:', {
  hasSession: !!navigator.xr,
  isPresenting: document.querySelector('canvas')?.__r3f?.gl?.xr?.isPresenting
});
```

### Test 2: Check Detected Planes
```javascript
// Will only work if you can access the frame
// Just check console logs instead
```

### Test 3: Force Wake Up Physics
```javascript
// Try clicking on an object in desktop view to verify physics works
```

---

## What to Report Back

Please tell me:

### 1. Visual Indicators
- [ ] I see the red test sphere
- [ ] I see the orange/green progress indicator
- [ ] I see the green plane overlay on desk
- [ ] I see yellow wireframe on hover
- [ ] I see green sphere on grabbed object

### 2. Console Logs
- [ ] I see "DeskDetector render" logs
- [ ] I see "Detected X plane(s)" logs
- [ ] I see "Hover: [filename]" when pointing
- [ ] I see "AR Object Select Start" when tapping
- [ ] I see "Controller set, activeController: true"
- [ ] I see "Dragging [name]" logs when holding

### 3. Behavior
- [ ] Desktop auto-places on desk
- [ ] Objects are easier to select than before
- [ ] When I select, green sphere appears on top
- [ ] When I move controller while holding, object follows
- [ ] When I move controller while holding, "Dragging" logs appear

---

## Most Likely Issues

Based on your description:

### Issue: Indicators not visible
**Likely cause**: Positioned wrong for AR camera
**Fix**: Need to adjust positions relative to XR camera

### Issue: Can't drag after selecting
**Likely cause**: Physics not responding to velocity changes
**Possible fixes**:
1. Increase mass/velocity multiplier
2. Disable damping during drag
3. Use position instead of velocity
4. Check if physics body is kinematic

### Issue: Scene doesn't follow plane
**Expected**: Desktop stays fixed after placement
**To fix**: Need to continuously update desktop position
**Not implemented yet**: This requires tracking the plane even after placement

---

## Next Steps Based on Console Output

**Share with me**:
1. Screenshot of console logs during AR session
2. Which checkboxes above are checked
3. Any error messages in console
4. What you see vs what you expect

Then I can fix the exact issues!
