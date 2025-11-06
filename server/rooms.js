/**
 * RoomManager - Manages user rooms and their metadata
 */
export class RoomManager {
  constructor() {
    this.rooms = new Map();
  }

  /**
   * Add a user to a room
   */
  addUser(roomName, userId, username, color) {
    if (!this.rooms.has(roomName)) {
      this.rooms.set(roomName, new Map());
    }
    
    const room = this.rooms.get(roomName);
    room.set(userId, {
      id: userId,
      username,
      color,
      joinedAt: Date.now()
    });
  }

  /**
   * Remove a user from a room
   */
  removeUser(roomName, userId) {
    if (this.rooms.has(roomName)) {
      const room = this.rooms.get(roomName);
      room.delete(userId);
      
      // Clean up empty rooms
      if (room.size === 0) {
        this.rooms.delete(roomName);
      }
    }
  }

  /**
   * Get all users in a room
   */
  getUsers(roomName) {
    if (!this.rooms.has(roomName)) {
      return [];
    }
    
    const room = this.rooms.get(roomName);
    return Array.from(room.values());
  }

  /**
   * Get user count in a room
   */
  getUserCount(roomName) {
    if (!this.rooms.has(roomName)) {
      return 0;
    }
    return this.rooms.get(roomName).size;
  }

  /**
   * Check if user is in room
   */
  isUserInRoom(roomName, userId) {
    if (!this.rooms.has(roomName)) {
      return false;
    }
    return this.rooms.get(roomName).has(userId);
  }

  /**
   * Get all active rooms
   */
  getAllRooms() {
    return Array.from(this.rooms.keys());
  }
}
