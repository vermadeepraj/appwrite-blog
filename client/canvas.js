/**
 * CanvasManager - Handles all canvas drawing operations
 */
export class CanvasManager {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: false });
    
    // Drawing state
    this.isDrawing = false;
    this.currentTool = 'brush';
    this.currentColor = '#000000';
    this.currentWidth = 3;
    
    // Path optimization
    this.currentPath = [];
    this.lastPoint = null;
    
    // Performance
    this.frameCount = 0;
    this.lastFrameTime = Date.now();
    this.fps = 60;
    
    this._setupCanvas();
    this._startFPSCounter();
  }

  /**
   * Setup canvas dimensions
   */
  _setupCanvas() {
    const resizeCanvas = () => {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      
      this.canvas.width = rect.width * dpr;
      this.canvas.height = rect.height * dpr;
      
      this.ctx.scale(dpr, dpr);
      
      // Set canvas display size
      this.canvas.style.width = rect.width + 'px';
      this.canvas.style.height = rect.height + 'px';
      
      // Redraw if needed
      this.redrawCanvas();
    };
    
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
  }

  /**
   * Start FPS counter
   */
  _startFPSCounter() {
    setInterval(() => {
      const now = Date.now();
      const delta = now - this.lastFrameTime;
      this.fps = Math.round(1000 / (delta / this.frameCount || 1));
      this.frameCount = 0;
      this.lastFrameTime = now;
    }, 1000);
  }

  /**
   * Get canvas coordinates from mouse event
   */
  getCanvasCoordinates(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  }

  /**
   * Start drawing
   */
  startDrawing(x, y) {
    this.isDrawing = true;
    this.currentPath = [{ x, y }];
    this.lastPoint = { x, y };
    
    this.ctx.beginPath();
    this.ctx.moveTo(x, y);
  }

  /**
   * Continue drawing
   */
  draw(x, y) {
    if (!this.isDrawing) return;
    
    this.frameCount++;
    
    // Add point to path
    this.currentPath.push({ x, y });
    
    // Draw line segment
    this._drawLine(this.lastPoint.x, this.lastPoint.y, x, y, this.currentColor, this.currentWidth, this.currentTool);
    
    this.lastPoint = { x, y };
  }

  /**
   * Stop drawing
   */
  stopDrawing() {
    if (!this.isDrawing) return;
    
    this.isDrawing = false;
    this.ctx.closePath();
    this.currentPath = [];
    this.lastPoint = null;
  }

  /**
   * Draw a line segment
   */
  _drawLine(x1, y1, x2, y2, color, width, tool = 'brush') {
    this.ctx.save();
    
    if (tool === 'eraser') {
      this.ctx.globalCompositeOperation = 'destination-out';
    } else {
      this.ctx.globalCompositeOperation = 'source-over';
    }
    
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = width;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    
    this.ctx.beginPath();
    this.ctx.moveTo(x1, y1);
    this.ctx.lineTo(x2, y2);
    this.ctx.stroke();
    
    this.ctx.restore();
  }

  /**
   * Draw a complete stroke (for remote users or undo/redo)
   */
  drawStroke(stroke) {
    if (!stroke.points || stroke.points.length === 0) return;
    
    this.ctx.save();
    
    if (stroke.tool === 'eraser') {
      this.ctx.globalCompositeOperation = 'destination-out';
    } else {
      this.ctx.globalCompositeOperation = 'source-over';
    }
    
    this.ctx.strokeStyle = stroke.color;
    this.ctx.lineWidth = stroke.width;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    
    this.ctx.beginPath();
    this.ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
    
    for (let i = 1; i < stroke.points.length; i++) {
      this.ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
    }
    
    this.ctx.stroke();
    this.ctx.restore();
    
    this.frameCount++;
  }

  /**
   * Draw remote user's stroke in real-time
   */
  drawRemoteStroke(x, y, color, width, tool = 'brush') {
    if (!this.lastRemotePoint) {
      this.lastRemotePoint = { x, y };
      return;
    }
    
    this._drawLine(this.lastRemotePoint.x, this.lastRemotePoint.y, x, y, color, width, tool);
    this.lastRemotePoint = { x, y };
  }

  /**
   * Reset remote stroke tracking
   */
  resetRemoteStroke() {
    this.lastRemotePoint = null;
  }

  /**
   * Clear canvas
   */
  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * Redraw canvas from operations
   */
  redrawCanvas(operations = []) {
    this.clear();
    
    for (const operation of operations) {
      if (operation.type === 'stroke') {
        this.drawStroke(operation.data);
      } else if (operation.type === 'clear') {
        this.clear();
      }
    }
  }

  /**
   * Set drawing tool
   */
  setTool(tool) {
    this.currentTool = tool;
  }

  /**
   * Set drawing color
   */
  setColor(color) {
    this.currentColor = color;
  }

  /**
   * Set stroke width
   */
  setWidth(width) {
    this.currentWidth = width;
  }

  /**
   * Get current FPS
   */
  getFPS() {
    return this.fps;
  }

  /**
   * Export canvas as image
   */
  exportImage() {
    return this.canvas.toDataURL('image/png');
  }
}
