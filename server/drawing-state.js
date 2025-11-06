/**
 * DrawingStateManager - Manages canvas state and operation history
 * Handles global undo/redo across all users
 */
export class DrawingStateManager {
  constructor() {
    // Map of roomName -> room state
    this.rooms = new Map();
  }

  /**
   * Initialize room state if it doesn't exist
   */
  _initRoom(roomName) {
    if (!this.rooms.has(roomName)) {
      this.rooms.set(roomName, {
        operations: [], // All completed drawing operations
        redoStack: [], // Operations that were undone
        currentStrokes: new Map(), // In-progress strokes by userId
        operationCounter: 0
      });
    }
    return this.rooms.get(roomName);
  }

  /**
   * Add a drawing event (for real-time streaming)
   */
  addDrawingEvent(roomName, event) {
    const room = this._initRoom(roomName);
    
    // Store in-progress stroke
    if (!room.currentStrokes.has(event.userId)) {
      room.currentStrokes.set(event.userId, {
        points: [],
        color: event.color,
        width: event.width,
        tool: event.tool,
        userId: event.userId,
        username: event.username,
        startTime: event.timestamp
      });
    }
    
    const stroke = room.currentStrokes.get(event.userId);
    stroke.points.push({ x: event.x, y: event.y, timestamp: event.timestamp });
  }

  /**
   * Finalize a stroke (when user releases mouse)
   */
  finalizeStroke(roomName, event) {
    const room = this._initRoom(roomName);
    
    if (room.currentStrokes.has(event.userId)) {
      const stroke = room.currentStrokes.get(event.userId);
      
      // Add final point
      if (event.x !== undefined && event.y !== undefined) {
        stroke.points.push({ x: event.x, y: event.y, timestamp: event.timestamp });
      }
      
      // Create operation
      const operation = {
        id: ++room.operationCounter,
        type: 'stroke',
        data: stroke,
        timestamp: Date.now(),
        userId: event.userId,
        username: event.username
      };
      
      // Add to operations history
      room.operations.push(operation);
      
      // Clear redo stack (new operation invalidates redo)
      room.redoStack = [];
      
      // Remove from current strokes
      room.currentStrokes.delete(event.userId);
      
      return operation;
    }
    
    return null;
  }

  /**
   * Undo last operation
   */
  undo(roomName) {
    const room = this._initRoom(roomName);
    
    if (room.operations.length === 0) {
      return { success: false, message: 'Nothing to undo' };
    }
    
    // Pop last operation
    const operation = room.operations.pop();
    room.redoStack.push(operation);
    
    return {
      success: true,
      operationId: operation.id,
      operation
    };
  }

  /**
   * Redo last undone operation
   */
  redo(roomName) {
    const room = this._initRoom(roomName);
    
    if (room.redoStack.length === 0) {
      return { success: false, message: 'Nothing to redo' };
    }
    
    // Pop from redo stack
    const operation = room.redoStack.pop();
    room.operations.push(operation);
    
    return {
      success: true,
      operationId: operation.id,
      operation
    };
  }

  /**
   * Get current canvas state (all operations)
   */
  getCanvasState(roomName) {
    const room = this._initRoom(roomName);
    
    return {
      operations: room.operations,
      canUndoCount: room.operations.length,
      canRedoCount: room.redoStack.length
    };
  }

  /**
   * Clear canvas
   */
  clearCanvas(roomName) {
    const room = this._initRoom(roomName);
    
    // Create clear operation
    const operation = {
      id: ++room.operationCounter,
      type: 'clear',
      timestamp: Date.now()
    };
    
    room.operations = [operation];
    room.redoStack = [];
    room.currentStrokes.clear();
    
    return operation;
  }

  /**
   * Get operation history for debugging
   */
  getOperationHistory(roomName) {
    const room = this._initRoom(roomName);
    return {
      operations: room.operations,
      redoStack: room.redoStack,
      operationCount: room.operations.length
    };
  }
}
