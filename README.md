# Day 10: Canvas Drawing Studio 🎨

A premium, fluid, and fully responsive sketching workspace built from scratch using the HTML5 Canvas 2D API and vanilla JavaScript. 

---

## 🚀 Features

- **Smooth Sketching**: Uses line interpolation via quadratic bezier curves to ensure drawings feel smooth and organic, even with fast mouse sweeps or finger gestures.
- **Responsive Workspace**: Autoresizes to fill the screen on window dimensions change while preserving already drawn sketches.
- **Undo / Redo Stack**: Stores history states (up to 25 steps) allowing you to undo or redo drawing strokes.
- **Customized Brush & Eraser**: Control line width (1px - 50px) with custom sliders, choose from curated swatches, or open the system color picker.
- **Mobile/Tablet Touch Support**: Full pressure-neutral touch screen inputs using modern **Pointer Events**.
- **Interactive Grid Overlay**: Toggle a clean grid background helper for drafting and alignments.
- **Dual Canvas Themes**: Toggle the canvas workspace background between light paper and dark charcoal modes.
- **Double-Click Clear Protection**: Safeguards your drawing from accidental deletions with a validation click requirement.
- **Export Artwork**: Save your finished drawings directly as transparent or flat themed PNG files.

---

## 🛠️ Tech Stack

- **Structure**: HTML5 Semantic Markup
- **Styling**: Vanilla CSS3 (Custom Variables, Glassmorphism, Floating Dock Layouts, CSS Animations)
- **Logic**: Vanilla ES6+ JavaScript, Canvas 2D Context API, Unified Pointer Events API

---

## 🧠 Technical Deep-Dive

### 1. Unified Pointer Events
Instead of binding separate redundant event handlers for mouse inputs (`mousedown`, `mousemove`, `mouseup`) and touch inputs (`touchstart`, `touchmove`, `touchend`), we utilize modern **Pointer Events** (`pointerdown`, `pointermove`, `pointerup`, `pointerleave`). 

Pointer events consolidate all pointing devices (mouse, pen, stylus, touch-screen) into a single event stream:
```javascript
canvas.addEventListener('pointerdown', startDrawing);
canvas.addEventListener('pointermove', draw);
canvas.addEventListener('pointerup', stopDrawing);
```

### 2. Smooth Quadratic Curves Interpolation
By default, mapping direct line paths (`lineTo`) between consecutive cursor points yields rigid, jagged segments on fast motions. To correct this, Canvas Studio calculates intermediate midpoints and interpolates them using quadratic curves:
```javascript
// Calculate midpoint between last two points
const midX = (p1.x + p2.x) / 2;
const midY = (p1.y + p2.y) / 2;

ctx.beginPath();
// Move to the midpoint of the first two segments
ctx.moveTo((p0.x + p1.x) / 2, (p0.y + p1.y) / 2);
// Draw a bezier curve using p1 as control point and midpoints as ends
ctx.quadraticCurveTo(p1.x, p1.y, midX, midY);
ctx.stroke();
```

### 3. Preserving Drawings on Resize
Under ordinary conditions, resizing a `<canvas>` element resets its width/height attributes and clears the rendering buffer. To prevent this, Canvas Studio clones the pixels onto an offscreen memory canvas container, performs the window size adjustment, and re-draws the contents scaled back to the viewport:
```javascript
// 1. Snapshot existing pixel buffer
const tempCanvas = document.createElement('canvas');
const tempCtx = tempCanvas.getContext('2d');
tempCanvas.width = canvas.width;
tempCanvas.height = canvas.height;
tempCtx.drawImage(canvas, 0, 0);

// 2. Adjust physical size to matches container
initCanvas();

// 3. Render contents back
ctx.drawImage(tempCanvas, 0, 0, tempCanvas.width, tempCanvas.height, 0, 0, newWidth, newHeight);
```

### 4. High-DPI (Retina) Screen Support
On high pixel density displays, canvas drawings can appear blurry. We solve this by scaling the actual canvas backstore resolution based on the device's pixel ratio (`devicePixelRatio`) and adjusting CSS display dimensions separately:
```javascript
const dpr = window.devicePixelRatio || 1;
// Set display CSS size
canvas.style.width = `${rect.width}px`;
canvas.style.height = `${rect.height}px`;

// Set actual backing store dimensions scaled by DPR
canvas.width = rect.width * dpr;
canvas.height = rect.height * dpr;

// Normalize coordinates
ctx.scale(dpr, dpr);
```

### 5. Saving Canvas as Image
To export the artwork exactly as it appears on the screen (with correct theme colors and optional grid guides), we dynamically compose a secondary compilation canvas, paint the solid theme background, render the grid lines, superimpose the active sketch drawings, and trigger a client-side link download:
```javascript
const exportCanvas = document.createElement('canvas');
const exportCtx = exportCanvas.getContext('2d');

// 1. Draw solid background
exportCtx.fillStyle = canvasTheme === 'light' ? '#ffffff' : '#121214';
exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

// 2. Overlay client sketches
exportCtx.drawImage(canvas, 0, 0);

// 3. Trigger download
const dataUrl = exportCanvas.toDataURL('image/png');
```

---

## ⚡ How to Run Locally

1. Go to the project root directory:
   ```bash
   cd "DAY10 -- DRAWING"
   ```
2. Open the `index.html` file directly in any modern browser, or run a simple local web server:
   ```bash
   npx serve .
   ```
# Canvas-studio
