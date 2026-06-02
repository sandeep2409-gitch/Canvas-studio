/**
 * Canvas Studio - Core Drawing Application Logic
 * Day 10 of 30-Days Web Apps Challenge
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Elements ---
  const canvas = document.getElementById('paint-canvas');
  const ctx = canvas.getContext('2d');
  const canvasWrapper = document.getElementById('canvas-wrapper');
  const brushPreview = document.getElementById('brush-preview');
  
  // Toolbar controls
  const toolBrushBtn = document.getElementById('tool-brush');
  const toolEraserBtn = document.getElementById('tool-eraser');
  const brushSizeInput = document.getElementById('brush-size');
  const brushSizeVal = document.getElementById('brush-size-val');
  
  // Color palette
  const colorSwatches = document.querySelectorAll('.color-swatch:not(.custom-swatch)');
  const customColorPicker = document.getElementById('custom-color-picker');
  const customColorBtn = document.getElementById('custom-color-btn');
  
  // Header controls
  const themeToggleBtn = document.getElementById('theme-toggle');
  const sunIcon = themeToggleBtn.querySelector('.sun-icon');
  const moonIcon = themeToggleBtn.querySelector('.moon-icon');
  const gridToggleBtn = document.getElementById('grid-toggle');
  
  // Action buttons
  const undoBtn = document.getElementById('op-undo');
  const redoBtn = document.getElementById('op-redo');
  const clearBtn = document.getElementById('op-clear');
  const exportBtn = document.getElementById('op-export');

  // --- App State ---
  let isDrawing = false;
  let points = []; // Array of coordinates for current stroke smoothing
  let activeTool = 'brush'; // 'brush' or 'eraser'
  let activeColor = '#1e1e1e';
  let activeSize = 8;
  let canvasTheme = 'light'; // 'light' or 'dark'
  let showGrid = true;
  
  // Undo/Redo Stacks (Limit to 25 steps)
  const MAX_STACK_SIZE = 25;
  let undoStack = [];
  let redoStack = [];

  // Clear confirmation helper
  let clearConfirmTimeout = null;
  let isClearConfirming = false;

  // --- Initialize Application ---
  initCanvas();
  setupEventListeners();
  saveCanvasState(); // Save initial blank state

  // --- Canvas Functions ---
  
  /**
   * Initializes or resizes the canvas with correct device pixel ratio (DPI)
   */
  function initCanvas() {
    const rect = canvasWrapper.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    
    // Set display size (css pixels)
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    
    // Set actual backing store size scaled by DPR
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    
    // Normalize coordinates system to handle high DPI
    ctx.scale(dpr, dpr);
    
    // Set default drawing properties
    updateBrushProperties();
  }

  /**
   * Updates canvas stroke styles based on active settings
   */
  function updateBrushProperties() {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    if (activeTool === 'eraser') {
      // In eraser mode, we draw using the canvas background color as stroke
      ctx.strokeStyle = canvasTheme === 'light' ? '#ffffff' : '#121214';
      ctx.fillStyle = canvasTheme === 'light' ? '#ffffff' : '#121214';
    } else {
      ctx.strokeStyle = activeColor;
      ctx.fillStyle = activeColor;
    }
    
    ctx.lineWidth = activeSize;
  }

  /**
   * Resize Handler that retains the existing drawing
   */
  function handleResize() {
    // 1. Create a temporary canvas in memory to store current pixels
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d');
    
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    tempCtx.drawImage(canvas, 0, 0);
    
    // 2. Re-initialize canvas with new dimensions
    const oldWidth = canvas.clientWidth;
    const oldHeight = canvas.clientHeight;
    
    initCanvas();
    
    // 3. Draw old contents back scaled to the new canvas size
    const newWidth = canvas.clientWidth;
    const newHeight = canvas.clientHeight;
    
    ctx.drawImage(tempCanvas, 0, 0, tempCanvas.width, tempCanvas.height, 0, 0, newWidth, newHeight);
    
    // 4. Update brush properties since context reset on resize
    updateBrushProperties();
  }

  // --- Drawing Logic ---

  /**
   * Starts a new stroke
   */
  function startDrawing(e) {
    isDrawing = true;
    const coords = getCoordinates(e);
    points = [coords];
    
    updateBrushProperties();

    // Draw an initial point/dot immediately on touch/click
    ctx.beginPath();
    ctx.arc(coords.x, coords.y, activeSize / 2, 0, Math.PI * 2);
    ctx.fill();

    updateBrushPreview(e);
  }

  /**
   * Draws a smooth line using Quadratic Curves as user drags mouse/finger
   */
  function draw(e) {
    if (!isDrawing) return;
    
    const coords = getCoordinates(e);
    points.push(coords);

    // We need at least 3 points to draw a quadratic curve smoothly
    if (points.length > 2) {
      const p0 = points[points.length - 3];
      const p1 = points[points.length - 2];
      const p2 = points[points.length - 1];
      
      // Calculate midpoint between the last two points
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;
      
      ctx.beginPath();
      // Move to the midpoint of p0 and p1
      ctx.moveTo((p0.x + p1.x) / 2, (p0.y + p1.y) / 2);
      // Draw curve to the midpoint of p1 and p2, using p1 as control point
      ctx.quadraticCurveTo(p1.x, p1.y, midX, midY);
      ctx.stroke();
    }
    
    updateBrushPreview(e);
  }

  /**
   * Finishes the current stroke and saves to Undo history
   */
  function stopDrawing() {
    if (isDrawing) {
      isDrawing = false;
      points = [];
      saveCanvasState();
    }
  }

  /**
   * Maps event coordinates to relative canvas coordinate system
   */
  function getCoordinates(e) {
    const rect = canvas.getBoundingClientRect();
    
    // Handle both mouse events and unified pointer/touch events
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  }

  /**
   * Controls the custom circular brush indicator overlay
   */
  function updateBrushPreview(e) {
    const rect = canvasWrapper.getBoundingClientRect();
    const clientX = e.clientX;
    const clientY = e.clientY;
    
    // Positioning relative to wrapper
    const posX = clientX - rect.left;
    const posY = clientY - rect.top;
    
    // Check boundaries
    if (posX >= 0 && posX <= rect.width && posY >= 0 && posY <= rect.height) {
      brushPreview.style.opacity = '1';
      brushPreview.style.left = `${posX}px`;
      brushPreview.style.top = `${posY}px`;
      brushPreview.style.width = `${activeSize}px`;
      brushPreview.style.height = `${activeSize}px`;
      
      // Set preview border styling based on color
      if (activeTool === 'eraser') {
        brushPreview.style.borderColor = 'rgba(239, 68, 68, 0.7)'; // Red eraser bounds
      } else {
        brushPreview.style.borderColor = activeColor === '#f8f9fa' ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.8)';
      }
    } else {
      brushPreview.style.opacity = '0';
    }
  }

  // --- Undo / Redo / History States ---

  /**
   * Saves the current canvas state to the Undo stack
   */
  function saveCanvasState() {
    // Save image state
    const dpr = window.devicePixelRatio || 1;
    const state = ctx.getImageData(0, 0, canvas.width, canvas.height);
    
    // Push to undo stack
    undoStack.push(state);
    
    // Restrict stack size to limit memory usage
    if (undoStack.length > MAX_STACK_SIZE) {
      undoStack.shift();
    }
    
    // Clear redo history when a new action is drawn
    if (isDrawing) {
      redoStack = [];
    }
    
    updateHistoryButtons();
  }

  /**
   * Restores a previously saved snapshot
   */
  function undo() {
    if (undoStack.length <= 1) return; // Need at least the initial state to keep canvas
    
    // Pop current state and save to redo stack
    const currentState = undoStack.pop();
    redoStack.push(currentState);
    
    // Get the previous state and render it
    const prevState = undoStack[undoStack.length - 1];
    ctx.putImageData(prevState, 0, 0);
    
    updateHistoryButtons();
    showToast('Undo');
  }

  /**
   * Reapplies a previously undone action
   */
  function redo() {
    if (redoStack.length === 0) return;
    
    const nextState = redoStack.pop();
    undoStack.push(nextState);
    
    ctx.putImageData(nextState, 0, 0);
    
    updateHistoryButtons();
    showToast('Redo');
  }

  /**
   * Enables or disables history controls based on stack status
   */
  function updateHistoryButtons() {
    undoBtn.disabled = undoStack.length <= 1;
    redoBtn.disabled = redoStack.length === 0;
  }

  // --- Toolbar Controls & Event Hooks ---

  function setupEventListeners() {
    // Mouse & Touch Unified Pointer Events on Canvas
    canvas.addEventListener('pointerdown', startDrawing);
    canvas.addEventListener('pointermove', draw);
    canvas.addEventListener('pointerup', stopDrawing);
    canvas.addEventListener('pointercancel', stopDrawing);
    canvas.addEventListener('pointerleave', () => {
      brushPreview.style.opacity = '0';
      stopDrawing();
    });
    
    // Update brush preview location on move
    canvas.addEventListener('pointerenter', (e) => {
      brushPreview.style.opacity = '1';
      updateBrushPreview(e);
    });
    canvas.addEventListener('pointermove', updateBrushPreview);

    // Window Resize
    window.addEventListener('resize', debounce(handleResize, 150));

    // Tool switching (Brush vs Eraser)
    toolBrushBtn.addEventListener('click', () => {
      activeTool = 'brush';
      toolBrushBtn.classList.add('active');
      toolEraserBtn.classList.remove('active');
      updateBrushProperties();
      showToast('Brush Tool Active');
    });

    toolEraserBtn.addEventListener('click', () => {
      activeTool = 'eraser';
      toolEraserBtn.classList.add('active');
      toolBrushBtn.classList.remove('active');
      updateBrushProperties();
      showToast('Eraser Active');
    });

    // Swatch Color Click
    colorSwatches.forEach(swatch => {
      swatch.addEventListener('click', (e) => {
        // If eraser active, automatically switch to brush
        if (activeTool === 'eraser') {
          activeTool = 'brush';
          toolBrushBtn.classList.add('active');
          toolEraserBtn.classList.remove('active');
        }
        
        // Remove active class from all, add to this one
        document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
        swatch.classList.add('active');
        
        activeColor = swatch.getAttribute('data-color');
        customColorPicker.value = activeColor;
        
        updateBrushProperties();
      });
    });

    // Custom Color picker triggers
    customColorPicker.addEventListener('input', (e) => {
      activeColor = e.target.value;
      
      // Update custom color button preview
      customColorBtn.style.background = activeColor;
      
      // Switch back to brush tool if eraser was selected
      if (activeTool === 'eraser') {
        activeTool = 'brush';
        toolBrushBtn.classList.add('active');
        toolEraserBtn.classList.remove('active');
      }
      
      document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
      customColorBtn.classList.add('active');
      
      updateBrushProperties();
    });

    // Brush Size range slider
    brushSizeInput.addEventListener('input', (e) => {
      activeSize = parseInt(e.target.value);
      brushSizeVal.textContent = `${activeSize}px`;
      updateBrushProperties();
    });

    // Theme toggle button (Canvas Workspace background light/dark)
    themeToggleBtn.addEventListener('click', () => {
      if (canvasTheme === 'light') {
        canvasTheme = 'dark';
        canvasWrapper.classList.remove('light-theme');
        canvasWrapper.classList.add('dark-theme');
        sunIcon.classList.add('hidden');
        moonIcon.classList.remove('hidden');
        showToast('Dark Workspace');
      } else {
        canvasTheme = 'light';
        canvasWrapper.classList.remove('dark-theme');
        canvasWrapper.classList.add('light-theme');
        moonIcon.classList.add('hidden');
        sunIcon.classList.remove('hidden');
        showToast('Light Workspace');
      }
      // Re-configure eraser background color mapping
      updateBrushProperties();
    });

    // Grid toggle button
    gridToggleBtn.addEventListener('click', () => {
      showGrid = !showGrid;
      if (showGrid) {
        canvasWrapper.classList.add('show-grid');
        gridToggleBtn.classList.add('active');
        showToast('Grid Overlay Enabled');
      } else {
        canvasWrapper.classList.remove('show-grid');
        gridToggleBtn.classList.remove('active');
        showToast('Grid Overlay Disabled');
      }
    });
    // Set initial grid active state styling
    if (showGrid) gridToggleBtn.classList.add('active');

    // Operations / Actions
    undoBtn.addEventListener('click', undo);
    redoBtn.addEventListener('click', redo);
    
    // Clear canvas with visual toast double-click safety trigger
    clearBtn.addEventListener('click', () => {
      if (!isClearConfirming) {
        isClearConfirming = true;
        clearBtn.classList.add('active');
        showToast('Click Clear button again to confirm');
        
        clearConfirmTimeout = setTimeout(() => {
          isClearConfirming = false;
          clearBtn.classList.remove('active');
        }, 3000); // 3 seconds confirm window
      } else {
        // Confirmed clear action
        clearTimeout(clearConfirmTimeout);
        isClearConfirming = false;
        clearBtn.classList.remove('active');
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Save clear state to history stack
        saveCanvasState();
        showToast('Canvas Cleared');
      }
    });

    // Export Canvas Drawing to PNG
    exportBtn.addEventListener('click', exportToPNG);

    // Keyboard Shortcuts Listener
    document.addEventListener('keydown', handleKeyboardShortcuts);
  }

  /**
   * Keyboard Shortcuts Handler
   */
  function handleKeyboardShortcuts(e) {
    // Avoid triggering when user typing in elements (not applicable here, but good practice)
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    const isCmdOrCtrl = e.metaKey || e.ctrlKey;
    const key = e.key.toLowerCase();

    // Undo: Ctrl+Z or Cmd+Z
    if (isCmdOrCtrl && key === 'z') {
      e.preventDefault();
      if (e.shiftKey) {
        redo();
      } else {
        undo();
      }
    }
    // Redo: Ctrl+Y or Cmd+Y
    else if (isCmdOrCtrl && key === 'y') {
      e.preventDefault();
      redo();
    }
    // Brush Tool: B
    else if (key === 'b') {
      toolBrushBtn.click();
    }
    // Eraser Tool: E
    else if (key === 'e') {
      toolEraserBtn.click();
    }
    // Clear: Escape
    else if (e.key === 'Escape' && isClearConfirming) {
      clearTimeout(clearConfirmTimeout);
      isClearConfirming = false;
      clearBtn.classList.remove('active');
      showToast('Clear cancelled');
    }
  }

  /**
   * Exports the canvas drawing as a full, high-quality PNG.
   * Compiles the drawing on top of a solid canvas theme background
   * so the downloaded image represents what is seen on screen.
   */
  function exportToPNG() {
    // 1. Create a dummy export canvas
    const exportCanvas = document.createElement('canvas');
    const exportCtx = exportCanvas.getContext('2d');
    
    // Fetch absolute CSS sizing
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    
    // 2. Render solid background matching workspace theme
    exportCtx.fillStyle = canvasTheme === 'light' ? '#ffffff' : '#121214';
    exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    
    // 3. Render grid if visible
    if (showGrid) {
      const gridSize = 24 * dpr;
      exportCtx.strokeStyle = canvasTheme === 'light' ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)';
      exportCtx.lineWidth = 1;
      
      // Draw vertical lines
      for (let x = 0; x < exportCanvas.width; x += gridSize) {
        exportCtx.beginPath();
        exportCtx.moveTo(x, 0);
        exportCtx.lineTo(x, exportCanvas.height);
        exportCtx.stroke();
      }
      // Draw horizontal lines
      for (let y = 0; y < exportCanvas.height; y += gridSize) {
        exportCtx.beginPath();
        exportCtx.moveTo(0, y);
        exportCtx.lineTo(exportCanvas.width, y);
        exportCtx.stroke();
      }
    }
    
    // 4. Draw client sketches on top
    exportCtx.drawImage(canvas, 0, 0);
    
    // 5. Trigger download action
    try {
      const dataUrl = exportCanvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      
      // Generate formatted file name with timestamp
      const date = new Date();
      const timestamp = `${date.getFullYear()}${(date.getMonth()+1).toString().padStart(2, '0')}${date.getDate().toString().padStart(2, '0')}_${date.getHours().toString().padStart(2, '0')}${date.getMinutes().toString().padStart(2, '0')}`;
      
      downloadLink.download = `canvas_studio_${timestamp}.png`;
      downloadLink.href = dataUrl;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      
      showToast('Exported PNG successfully!');
    } catch (err) {
      console.error('Failed to export canvas:', err);
      showToast('Export failed. Security sandbox error.');
    }
  }

  // --- Helper UI Functions ---

  /**
   * Displays temporary toast notification
   */
  function showToast(message) {
    // Remove existing toast if visible
    const existingToast = document.querySelector('.toast-msg');
    if (existingToast) {
      existingToast.remove();
    }
    
    const toast = document.createElement('div');
    toast.className = 'toast-msg';
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    // Trigger animation frame
    setTimeout(() => {
      toast.classList.add('show');
    }, 10);
    
    // Remove toast after 2.5s
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  /**
   * Debounce helper function to reduce high-frequency execution calls
   */
  function debounce(func, delay) {
    let timeout;
    return function (...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => func.apply(this, args), delay);
    };
  }
});
