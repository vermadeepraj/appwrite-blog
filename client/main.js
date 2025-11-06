import { CanvasManager } from './canvas.js';
import { WebSocketManager } from './websocket.js';

/**
 * Main Application
 */
class CollaborativeDrawingApp {
  constructor() {
    // Managers
    this.canvasManager = null;
    this.wsManager = new WebSocketManager();
    
    // State
    this.currentUser = null;
    this.users = [];
    this.operations = [];
    this.remoteCursors = new Map();
    this.remoteStrokes = new Map();
    
    // Throttling
    this.cursorMoveThrottle = null;
    this.lastCursorEmit = 0;
    
    this._init();
  }

  /**
   * Initialize application
   */
  async _init() {
    // Setup canvas
    const canvas = document.getElementById('drawingCanvas');
    this.canvasManager = new CanvasManager(canvas);
    
    // Connect to WebSocket
    await this.wsManager.connect();
    
    // Setup event listeners
    this._setupCanvasEvents();
    this._setupUIEvents();
    this._setupWebSocketEvents();
    this._setupKeyboardShortcuts();
    
    // Start UI updates
    this._startUIUpdates();
    
    console.log('🎨 Collaborative Drawing App initialized');
  }

  /**
   * Setup canvas events
   */
  _setupCanvasEvents() {
    const canvas = document.getElementById('drawingCanvas');
    
    // Mouse events
    canvas.addEventListener('mousedown', (e) => this._handleMouseDown(e));
    canvas.addEventListener('mousemove', (e) => this._handleMouseMove(e));
    canvas.addEventListener('mouseup', (e) => this._handleMouseUp(e));
    canvas.addEventListener('mouseleave', (e) => this._handleMouseUp(e));
    
    // Touch events for mobile
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      this._handleMouseDown(touch);
    });
    
    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      this._handleMouseMove(touch);
    });
    
    canvas.addEventListener('touchend', (e) => {
      e.preventDefault();
      this._handleMouseUp(e);
    });
  }

  /**
   * Handle mouse down
   */
  _handleMouseDown(e) {
    const coords = this.canvasManager.getCanvasCoordinates(e);
    
    this.canvasManager.startDrawing(coords.x, coords.y);
    
    // Emit to server
    this.wsManager.emitDrawStart(
      coords.x,
      coords.y,
      this.canvasManager.currentColor,
      this.canvasManager.currentWidth,
      this.canvasManager.currentTool
    );
  }

  /**
   * Handle mouse move
   */
  _handleMouseMove(e) {
    const coords = this.canvasManager.getCanvasCoordinates(e);
    
    // Drawing
    if (this.canvasManager.isDrawing) {
      this.canvasManager.draw(coords.x, coords.y);
      
      // Emit to server
      this.wsManager.emitDrawMove(
        coords.x,
        coords.y,
        this.canvasManager.currentColor,
        this.canvasManager.currentWidth,
        this.canvasManager.currentTool
      );
    }
    
    // Cursor tracking (throttled)
    const now = Date.now();
    if (now - this.lastCursorEmit > 50) {
      this.wsManager.emitCursorMove(coords.x, coords.y);
      this.lastCursorEmit = now;
    }
  }

  /**
   * Handle mouse up
   */
  _handleMouseUp(e) {
    if (!this.canvasManager.isDrawing) return;
    
    const coords = this.canvasManager.getCanvasCoordinates(e);
    
    this.canvasManager.stopDrawing();
    
    // Emit to server
    this.wsManager.emitDrawEnd(
      coords.x,
      coords.y,
      this.canvasManager.currentColor,
      this.canvasManager.currentWidth,
      this.canvasManager.currentTool
    );
  }

  /**
   * Setup UI events
   */
  _setupUIEvents() {
    // Tool buttons
    document.querySelectorAll('.tool-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const tool = btn.dataset.tool;
        this.canvasManager.setTool(tool);
      });
    });
    
    // Color picker
    const colorPicker = document.getElementById('colorPicker');
    colorPicker.addEventListener('input', (e) => {
      this.canvasManager.setColor(e.target.value);
    });
    
    // Preset colors
    document.querySelectorAll('.color-preset').forEach(btn => {
      btn.addEventListener('click', () => {
        const color = btn.dataset.color;
        this.canvasManager.setColor(color);
        colorPicker.value = color;
      });
    });
    
    // Stroke width
    const strokeWidth = document.getElementById('strokeWidth');
    const strokePreview = document.getElementById('strokePreview');
    
    strokeWidth.addEventListener('input', (e) => {
      const width = parseInt(e.target.value);
      this.canvasManager.setWidth(width);
      strokePreview.style.width = width + 'px';
      strokePreview.style.height = width + 'px';
    });
    
    // Action buttons
    document.getElementById('undoBtn').addEventListener('click', () => {
      this.wsManager.emitUndo();
    });
    
    document.getElementById('redoBtn').addEventListener('click', () => {
      this.wsManager.emitRedo();
    });
    
    document.getElementById('clearBtn').addEventListener('click', () => {
      if (confirm('Clear the entire canvas for all users?')) {
        this.wsManager.emitClearCanvas();
      }
    });
  }

  /**
   * Setup WebSocket events
   */
  _setupWebSocketEvents() {
    // User info
    this.wsManager.on('user-info', (data) => {
      this.currentUser = data;
      document.getElementById('username').textContent = data.username;
      document.getElementById('userColorIndicator').style.background = data.color;
    });
    
    // Users update
    this.wsManager.on('users-update', (users) => {
      this.users = users;
      this._updateUsersList();
    });
    
    // Canvas state
    this.wsManager.on('canvas-state', (state) => {
      this.operations = state.operations;
      this.canvasManager.redrawCanvas(this.operations);
    });
    
    // Remote drawing events
    this.wsManager.on('draw-start', (data) => {
      this.remoteStrokes.set(data.userId, {
        lastPoint: { x: data.x, y: data.y },
        color: data.color,
        width: data.width,
        tool: data.tool
      });
    });
    
    this.wsManager.on('draw-move', (data) => {
      const stroke = this.remoteStrokes.get(data.userId);
      if (stroke) {
        this.canvasManager._drawLine(
          stroke.lastPoint.x,
          stroke.lastPoint.y,
          data.x,
          data.y,
          data.color,
          data.width,
          data.tool
        );
        stroke.lastPoint = { x: data.x, y: data.y };
      }
    });
    
    this.wsManager.on('draw-end', (data) => {
      this.remoteStrokes.delete(data.userId);
    });
    
    // Cursor movement
    this.wsManager.on('cursor-move', (data) => {
      this._updateRemoteCursor(data);
    });
    
    // Undo/Redo
    this.wsManager.on('undo-action', () => {
      if (this.operations.length > 0) {
        this.operations.pop();
        this.canvasManager.redrawCanvas(this.operations);
      }
    });
    
    this.wsManager.on('redo-action', (data) => {
      // Request full canvas state to sync
      // In a real app, we'd store redo stack on client too
      this.canvasManager.redrawCanvas(this.operations);
    });
    
    // Clear canvas
    this.wsManager.on('clear-canvas', () => {
      this.operations = [];
      this.canvasManager.clear();
    });
    
    // Connection status
    this.wsManager.on('connect', () => {
      document.getElementById('connectionStatus').textContent = 'Connected';
      document.getElementById('connectionStatus').className = 'stat-value status-connected';
    });
    
    this.wsManager.on('disconnect', () => {
      document.getElementById('connectionStatus').textContent = 'Disconnected';
      document.getElementById('connectionStatus').className = 'stat-value status-disconnected';
    });
  }

  /**
   * Setup keyboard shortcuts
   */
  _setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Ctrl+Z - Undo
      if (e.ctrlKey && e.key === 'z') {
        e.preventDefault();
        this.wsManager.emitUndo();
      }
      
      // Ctrl+Y - Redo
      if (e.ctrlKey && e.key === 'y') {
        e.preventDefault();
        this.wsManager.emitRedo();
      }
      
      // B - Brush
      if (e.key === 'b' || e.key === 'B') {
        document.querySelector('[data-tool="brush"]').click();
      }
      
      // E - Eraser
      if (e.key === 'e' || e.key === 'E') {
        document.querySelector('[data-tool="eraser"]').click();
      }
    });
  }

  /**
   * Update users list
   */
  _updateUsersList() {
    const usersList = document.getElementById('usersList');
    const userCount = document.getElementById('userCount');
    
    userCount.textContent = this.users.length;
    
    usersList.innerHTML = this.users.map(user => `
      <div class="user-item">
        <div class="user-item-color" style="background: ${user.color};"></div>
        <span>${user.username}${user.id === this.currentUser?.id ? ' (You)' : ''}</span>
      </div>
    `).join('');
  }

  /**
   * Update remote cursor
   */
  _updateRemoteCursor(data) {
    const cursorsContainer = document.getElementById('cursors');
    
    let cursor = this.remoteCursors.get(data.userId);
    
    if (!cursor) {
      cursor = document.createElement('div');
      cursor.className = 'remote-cursor';
      cursor.innerHTML = `
        <div class="cursor-dot" style="background: ${data.color};"></div>
        <div class="cursor-label">${data.username}</div>
      `;
      cursorsContainer.appendChild(cursor);
      this.remoteCursors.set(data.userId, cursor);
    }
    
    cursor.style.left = data.x + 'px';
    cursor.style.top = data.y + 'px';
    
    // Auto-hide cursor after 2 seconds of inactivity
    clearTimeout(cursor.hideTimeout);
    cursor.style.opacity = '1';
    cursor.hideTimeout = setTimeout(() => {
      cursor.style.opacity = '0';
    }, 2000);
  }

  /**
   * Start UI updates
   */
  _startUIUpdates() {
    setInterval(() => {
      // Update FPS
      document.getElementById('fps').textContent = this.canvasManager.getFPS();
      
      // Update latency
      document.getElementById('latency').textContent = this.wsManager.getLatency() + ' ms';
    }, 1000);
  }
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new CollaborativeDrawingApp();
  });
} else {
  new CollaborativeDrawingApp();
}
