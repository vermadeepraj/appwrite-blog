import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { RoomManager } from './rooms.js';
import { DrawingStateManager } from './drawing-state.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;

// Serve static files from client directory
app.use(express.static(join(__dirname, '../client')));

// Initialize managers
const roomManager = new RoomManager();
const drawingStateManager = new DrawingStateManager();

// User color palette
const USER_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', 
  '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2'
];

let colorIndex = 0;

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);
  
  // Assign user color
  const userColor = USER_COLORS[colorIndex % USER_COLORS.length];
  colorIndex++;
  
  let currentRoom = 'default';
  let username = `User${socket.id.substring(0, 4)}`;

  // Join default room
  socket.join(currentRoom);
  roomManager.addUser(currentRoom, socket.id, username, userColor);

  // Send current canvas state to new user
  const canvasState = drawingStateManager.getCanvasState(currentRoom);
  socket.emit('canvas-state', canvasState);

  // Send user info
  socket.emit('user-info', {
    id: socket.id,
    username,
    color: userColor
  });

  // Broadcast updated user list
  io.to(currentRoom).emit('users-update', roomManager.getUsers(currentRoom));

  // Handle drawing events
  socket.on('draw-start', (data) => {
    const drawEvent = {
      ...data,
      userId: socket.id,
      username,
      timestamp: Date.now()
    };
    
    // Broadcast to other users in room
    socket.to(currentRoom).emit('draw-start', drawEvent);
  });

  socket.on('draw-move', (data) => {
    const drawEvent = {
      ...data,
      userId: socket.id,
      username,
      timestamp: Date.now()
    };
    
    // Add to drawing state
    drawingStateManager.addDrawingEvent(currentRoom, drawEvent);
    
    // Broadcast to other users in room
    socket.to(currentRoom).emit('draw-move', drawEvent);
  });

  socket.on('draw-end', (data) => {
    const drawEvent = {
      ...data,
      userId: socket.id,
      username,
      timestamp: Date.now()
    };
    
    // Finalize stroke in drawing state
    drawingStateManager.finalizeStroke(currentRoom, drawEvent);
    
    // Broadcast to other users in room
    socket.to(currentRoom).emit('draw-end', drawEvent);
  });

  // Handle cursor movement
  socket.on('cursor-move', (data) => {
    socket.to(currentRoom).emit('cursor-move', {
      userId: socket.id,
      username,
      color: userColor,
      x: data.x,
      y: data.y
    });
  });

  // Handle undo
  socket.on('undo', () => {
    const result = drawingStateManager.undo(currentRoom);
    if (result.success) {
      // Broadcast undo to all users including sender
      io.to(currentRoom).emit('undo-action', {
        operationId: result.operationId,
        userId: socket.id,
        username
      });
    }
  });

  // Handle redo
  socket.on('redo', () => {
    const result = drawingStateManager.redo(currentRoom);
    if (result.success) {
      // Broadcast redo to all users including sender
      io.to(currentRoom).emit('redo-action', {
        operationId: result.operationId,
        userId: socket.id,
        username
      });
    }
  });

  // Handle clear canvas
  socket.on('clear-canvas', () => {
    drawingStateManager.clearCanvas(currentRoom);
    io.to(currentRoom).emit('clear-canvas', {
      userId: socket.id,
      username
    });
  });

  // Handle room change
  socket.on('join-room', (roomName) => {
    socket.leave(currentRoom);
    roomManager.removeUser(currentRoom, socket.id);
    
    currentRoom = roomName;
    socket.join(currentRoom);
    roomManager.addUser(currentRoom, socket.id, username, userColor);
    
    // Send new room state
    const canvasState = drawingStateManager.getCanvasState(currentRoom);
    socket.emit('canvas-state', canvasState);
    
    // Update user lists
    io.to(currentRoom).emit('users-update', roomManager.getUsers(currentRoom));
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    roomManager.removeUser(currentRoom, socket.id);
    io.to(currentRoom).emit('users-update', roomManager.getUsers(currentRoom));
  });
});

httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📝 Open multiple browser windows to test collaborative drawing`);
});
