import { io } from 'socket.io-client';

class SocketService {
  constructor() {
    this.socket = null;
    this.listeners = new Map();
    this.currentUser = null;
  }

  // Singleton pattern - ensure only one instance
  static getInstance() {
    if (!SocketService.instance) {
      SocketService.instance = new SocketService();
    }
    return SocketService.instance;
  }

  // Initialize socket connection only when user is available
  initialize(user = null) {
    this.currentUser = user;
    
    if (!user) {
      console.log('No user provided, skipping socket initialization');
      return null;
    }

    if (this.socket && this.socket.connected) {
      console.log('Socket already connected for user:', user.id);
      return this.socket;
    }

    if (this.socket) {
      console.log('Socket exists but disconnected, cleaning up...');
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }

    console.log('Initializing new socket connection for user:', user.id);
    this.socket = io('http://localhost:5001', {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
      maxReconnectionAttempts: 5
    });

    this.setupDefaultListeners();
    
    // Set user online immediately after connection
    this.socket.on('connect', () => {
      console.log('Socket connected, setting user online:', user.id);
      this.socket.emit('userOnline', user.id);
    });

    return this.socket;
  }

  // Setup default socket listeners
  setupDefaultListeners() {
    if (!this.socket) return;

    // Remove all existing listeners first
    this.socket.removeAllListeners();

    this.socket.on('disconnect', () => {
      console.log('Disconnected from chat server');
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    this.socket.on('reconnect', (attemptNumber) => {
      console.log(`Reconnected to chat server after ${attemptNumber} attempts`);
      if (this.currentUser) {
        this.socket.emit('userOnline', this.currentUser.id);
      }
    });
  }

  // Get current socket instance
  getSocket() {
    return this.socket;
  }

  // Check if socket is connected
  isConnected() {
    return this.socket && this.socket.connected;
  }

  // Add event listener with cleanup
  on(event, callback) {
    if (!this.socket) {
      console.warn('Socket not initialized, cannot add listener for:', event);
      return;
    }

    // Remove existing listener for this event if it exists
    this.socket.off(event);

    // Add new listener
    this.socket.on(event, callback);

    // Store listener for cleanup
    this.listeners.set(event, callback);
  }

  // Remove event listener
  off(event) {
    if (!this.socket) return;

    this.socket.off(event);
    this.listeners.delete(event);
  }

  // Emit event
  emit(event, data) {
    if (!this.socket) {
      console.warn('Socket not initialized, cannot emit event:', event);
      return;
    }

    if (!this.socket.connected) {
      console.warn('Socket not connected, cannot emit event:', event);
      return;
    }

    this.socket.emit(event, data);
  }

  // Disconnect socket
  disconnect() {
    if (this.socket) {
      console.log('Disconnecting socket...');
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
      this.listeners.clear();
      this.currentUser = null;
    }
  }

  // Join room
  joinRoom(roomId) {
    this.emit('joinRoom', roomId);
  }

  // Send message
  sendMessage(messageData) {
    this.emit('sendMessage', messageData);
  }

  // Send typing indicator
  sendTyping(roomId, userId, isTyping) {
    this.emit('typing', { roomId, userId, isTyping });
  }

  // Mark message as read
  markAsRead(messageId, chatId) {
    this.emit('markAsRead', { messageId, chatId });
  }

  // Set user online (now handled automatically on connect)
  setUserOnline(userId) {
    if (this.isConnected()) {
      this.emit('userOnline', userId);
    }
  }
}

// Export singleton instance
export default SocketService.getInstance();
