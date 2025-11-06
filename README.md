# 🎨 Real-Time Collaborative Drawing Canvas

A multi-user drawing application where multiple people can draw simultaneously on the same canvas with real-time synchronization using WebSockets.

## ✨ Features

### Core Features
- **Real-time Drawing**: See other users' drawings as they draw (not after they finish)
- **Drawing Tools**: Brush and eraser with customizable colors and stroke widths
- **User Indicators**: See where other users are currently drawing with cursor positions
- **Global Undo/Redo**: Works across all users in the same room
- **User Management**: Shows who's online with assigned colors
- **Conflict Resolution**: Handles multiple users drawing in overlapping areas
- **Performance Metrics**: Real-time FPS and latency display

### Technical Features
- **Vanilla JavaScript**: No frontend frameworks (React/Vue)
- **Native Canvas API**: All drawing operations implemented from scratch
- **WebSocket Communication**: Real-time bidirectional communication using Socket.io
- **Path Optimization**: Smooth drawing with efficient canvas operations
- **Mobile Support**: Touch events for drawing on mobile devices

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

1. **Clone or navigate to the project directory**:
   ```bash
   cd /vercel/sandbox
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the server**:
   ```bash
   npm start
   ```

4. **Open your browser**:
   - Navigate to `http://localhost:3000`
   - Open multiple browser windows/tabs to test collaborative drawing
   - You can also test from different devices on the same network

### Testing with Multiple Users

1. Open the application in multiple browser windows or tabs
2. Each user will be assigned a unique color and username
3. Start drawing in one window and watch it appear in real-time in other windows
4. Try the undo/redo functionality - it works globally across all users
5. Test cursor tracking by moving your mouse in one window

## 📁 Project Structure

```
collaborative-canvas/
├── client/                 # Frontend files
│   ├── index.html         # Main HTML file
│   ├── style.css          # Styling
│   ├── canvas.js          # Canvas drawing logic
│   ├── websocket.js       # WebSocket client
│   └── main.js            # App initialization & coordination
├── server/                # Backend files
│   ├── server.js          # Express + Socket.io server
│   ├── rooms.js           # Room management
│   └── drawing-state.js   # Canvas state management
├── package.json           # Dependencies
├── README.md              # This file
└── ARCHITECTURE.md        # Technical architecture documentation
```

## 🎮 Usage

### Drawing Tools
- **Brush**: Click the brush button or press `B` to draw
- **Eraser**: Click the eraser button or press `E` to erase
- **Color**: Use the color picker or click preset colors
- **Stroke Width**: Adjust the slider to change brush/eraser size

### Actions
- **Undo**: Click the undo button or press `Ctrl+Z`
- **Redo**: Click the redo button or press `Ctrl+Y`
- **Clear Canvas**: Click the clear button (affects all users)

### Keyboard Shortcuts
- `B` - Switch to brush tool
- `E` - Switch to eraser tool
- `Ctrl+Z` - Undo last action
- `Ctrl+Y` - Redo last undone action

## 🔧 Configuration

### Port Configuration
By default, the server runs on port 3000. To change it:

```bash
PORT=8080 npm start
```

### Environment Variables
Create a `.env` file in the root directory:

```env
PORT=3000
NODE_ENV=production
```

## 🧪 Testing

### Manual Testing
1. Open multiple browser windows at `http://localhost:3000`
2. Test drawing synchronization
3. Test undo/redo functionality
4. Test cursor tracking
5. Test clear canvas functionality
6. Monitor performance metrics (FPS, latency)

### Performance Testing
- The app displays real-time FPS and latency metrics in the sidebar
- Test with multiple users (5-10) to observe performance
- Monitor network traffic in browser DevTools

## 🐛 Known Limitations

1. **Canvas Persistence**: Canvas state is not persisted to a database. When the server restarts, all drawings are lost.
2. **Scalability**: Current implementation stores all operations in memory. For production, consider using Redis or a database.
3. **Undo/Redo Stack**: Redo stack is cleared when a new operation is performed (standard behavior).
4. **Mobile Optimization**: While touch events are supported, the UI is optimized for desktop.
5. **Browser Compatibility**: Tested on Chrome, Firefox, and Safari. May have issues on older browsers.

## 🚀 Deployment

### Heroku Deployment

1. Create a `Procfile`:
   ```
   web: node server/server.js
   ```

2. Deploy:
   ```bash
   heroku create your-app-name
   git push heroku main
   ```

### Vercel Deployment

1. Install Vercel CLI:
   ```bash
   npm i -g vercel
   ```

2. Deploy:
   ```bash
   vercel
   ```

Note: For Vercel, you may need to configure serverless functions differently.

## 📊 Performance Metrics

- **FPS**: Displays current frames per second for canvas rendering
- **Latency**: Shows WebSocket round-trip time in milliseconds
- **Connection Status**: Indicates if connected to the server

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📝 License

MIT License - feel free to use this project for learning or commercial purposes.

## 👨‍💻 Development

### Development Mode
```bash
npm run dev
```

### Code Structure
- **Client-side**: Modular ES6 classes for canvas and WebSocket management
- **Server-side**: Express.js with Socket.io for real-time communication
- **State Management**: Server maintains authoritative state for all rooms

### Adding New Features

To add a new drawing tool:
1. Add button in `client/index.html`
2. Implement drawing logic in `client/canvas.js`
3. Add tool handling in `client/main.js`
4. Update server event handlers if needed

## 📞 Support

For issues or questions:
1. Check the ARCHITECTURE.md for technical details
2. Review the code comments
3. Open an issue on GitHub

## ⏱️ Time Spent

Estimated development time: 8-10 hours
- Planning & Architecture: 1 hour
- Backend Implementation: 2 hours
- Frontend Canvas Logic: 3 hours
- WebSocket Integration: 2 hours
- UI/UX Polish: 1 hour
- Testing & Documentation: 1-2 hours

---

**Built with ❤️ using Vanilla JavaScript, Node.js, and Socket.io**
