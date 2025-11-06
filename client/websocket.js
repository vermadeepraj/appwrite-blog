/**
 * WebSocketManager - Handles WebSocket communication with server
 */
export class WebSocketManager {
  constructor() {
    this.socket = null;
    this.connected = false;
    this.latency = 0;
    this.lastPingTime = 0;
    
    // Event handlers
    this.handlers = {
      'user-info': [],
      'users-update': [],
      'canvas-state': [],
      'draw-start': [],
      'draw-move': [],
      'draw-end': [],
      'cursor-move': [],
      'undo-action': [],
      'redo-action': [],
      'clear-canvas': [],
      'connect': [],
      'disconnect': []
    };
  }

  /**
   * Connect to WebSocket server
   */
  connect(url = '') {
    return new Promise((resolve, reject) => {
      try {
        this.socket = io(url);
        
        this.socket.on('connect', () => {
          console.log('✅ Connected to server');
          this.connected = true;
          this._startLatencyCheck();
          this._triggerHandlers('connect');
          resolve();
        });
        
        this.socket.on('disconnect', () => {
          console.log('❌ Disconnected from server');
          this.connected = false;
          this._triggerHandlers('disconnect');
        });
        
        // Setup event listeners
        this._setupEventListeners();
        
      } catch (error) {
        console.error('Connection error:', error);
        reject(error);
      }
    });
  }

  /**
   * Setup event listeners
   */
  _setupEventListeners() {
    // User info
    this.socket.on('user-info', (data) => {
      this._triggerHandlers('user-info', data);
    });
    
    // Users update
    this.socket.on('users-update', (data) => {
      this._triggerHandlers('users-update', data);
    });
    
    // Canvas state
    this.socket.on('canvas-state', (data) => {
      this._triggerHandlers('canvas-state', data);
    });
    
    // Drawing events
    this.socket.on('draw-start', (data) => {
      this._triggerHandlers('draw-start', data);
    });
    
    this.socket.on('draw-move', (data) => {
      this._triggerHandlers('draw-move', data);
    });
    
    this.socket.on('draw-end', (data) => {
      this._triggerHandlers('draw-end', data);
    });
    
    // Cursor movement
    this.socket.on('cursor-move', (data) => {
      this._triggerHandlers('cursor-move', data);
    });
    
    // Undo/Redo
    this.socket.on('undo-action', (data) => {
      this._triggerHandlers('undo-action', data);
    });
    
    this.socket.on('redo-action', (data) => {
      this._triggerHandlers('redo-action', data);
    });
    
    // Clear canvas
    this.socket.on('clear-canvas', (data) => {
      this._triggerHandlers('clear-canvas', data);
    });
    
    // Latency check
    this.socket.on('pong', () => {
      this.latency = Date.now() - this.lastPingTime;
    });
  }

  /**
   * Start latency check
   */
  _startLatencyCheck() {
    setInterval(() => {
      if (this.connected) {
        this.lastPingTime = Date.now();
        this.socket.emit('ping');
      }
    }, 2000);
  }

  /**
   * Register event handler
   */
  on(event, handler) {
    if (this.handlers[event]) {
      this.handlers[event].push(handler);
    }
  }

  /**
   * Trigger event handlers
   */
  _triggerHandlers(event, data) {
    if (this.handlers[event]) {
      this.handlers[event].forEach(handler => handler(data));
    }
  }

  /**
   * Emit drawing start
   */
  emitDrawStart(x, y, color, width, tool) {
    if (!this.connected) return;
    
    this.socket.emit('draw-start', {
      x, y, color, width, tool
    });
  }

  /**
   * Emit drawing move
   */
  emitDrawMove(x, y, color, width, tool) {
    if (!this.connected) return;
    
    this.socket.emit('draw-move', {
      x, y, color, width, tool
    });
  }

  /**
   * Emit drawing end
   */
  emitDrawEnd(x, y, color, width, tool) {
    if (!this.connected) return;
    
    this.socket.emit('draw-end', {
      x, y, color, width, tool
    });
  }

  /**
   * Emit cursor movement
   */
  emitCursorMove(x, y) {
    if (!this.connected) return;
    
    this.socket.emit('cursor-move', { x, y });
  }

  /**
   * Emit undo
   */
  emitUndo() {
    if (!this.connected) return;
    this.socket.emit('undo');
  }

  /**
   * Emit redo
   */
  emitRedo() {
    if (!this.connected) return;
    this.socket.emit('redo');
  }

  /**
   * Emit clear canvas
   */
  emitClearCanvas() {
    if (!this.connected) return;
    this.socket.emit('clear-canvas');
  }

  /**
   * Join room
   */
  joinRoom(roomName) {
    if (!this.connected) return;
    this.socket.emit('join-room', roomName);
  }

  /**
   * Get latency
   */
  getLatency() {
    return this.latency;
  }

  /**
   * Check if connected
   */
  isConnected() {
    return this.connected;
  }

  /**
   * Disconnect
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
    }
  }
}
