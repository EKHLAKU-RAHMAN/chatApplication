const User = require('../models/User');

const socketHandler = (io) => {
  const onlineUsers = new Map();
  const userSockets = new Map();

  io.on('connection', (socket) => {
    console.log(`🔗 User connected: ${socket.id}`);

    // User comes online
    socket.on('userOnline', async (userId) => {
      try {
        // Update user online status in database
        await User.findByIdAndUpdate(userId, { 
          isOnline: true, 
          lastSeen: new Date() 
        });

        // Store socket mapping
        onlineUsers.set(userId, socket.id);
        userSockets.set(socket.id, userId);

        // Notify other users
        socket.broadcast.emit('userOnline', userId);
        
        console.log(`🟢 User ${userId} is now online`);
      } catch (error) {
        console.error('Error setting user online:', error);
      }
    });

    // User connection
    socket.on('userConnected', (userId) => {
      if (!userId) {
        console.log('⚠️ No userId provided for userConnected event');
        return;
      }
      
      socket.userId = userId;
      userSockets.set(userId, socket.id);
      onlineUsers.set(userId, socket.id);
      
      console.log(`🟢 User ${userId} is now online`);
      
      // Notify all clients about online user
      socket.broadcast.emit('userOnline', userId);
    });

    // Join chat room
    socket.on('joinRoom', (roomId) => {
      socket.join(roomId);
      console.log(`📱 User joined room: ${roomId}`);
    });

    // Send message
    socket.on('sendMessage', async (data) => {
      try {
        const { roomId, message, senderId, receiverId } = data;
        
        console.log(`💬 Sending message from ${senderId} to ${receiverId} in room ${roomId}`);
        
        // Create unique room ID for both users
        const uniqueRoomId = [senderId, receiverId].sort().join('_');
        
        // Make sure both users are in the room
        socket.join(uniqueRoomId);
        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) {
          io.sockets.sockets.get(receiverSocketId)?.join(uniqueRoomId);
        }
        
        // Emit message to the room (both sender and receiver will receive it)
        io.to(uniqueRoomId).emit('receiveMessage', {
          message,
          senderId,
          receiverId,
          timestamp: new Date()
        });

        console.log(`✅ Message sent to room: ${uniqueRoomId}`);
        console.log(`📡 Sender socket: ${socket.id}, Receiver socket: ${receiverSocketId}`);
      } catch (error) {
        console.error('Error sending message:', error);
      }
    });

    // Typing indicator
    socket.on('typing', (data) => {
      const { roomId, userId, isTyping } = data;
      
      // Validate data
      if (!userId || !socket.userId) {
        console.log('⚠️ Missing userId in typing event');
        return;
      }
      
      // Find the receiver's socket ID (not the sender)
      const receiverSocketId = onlineUsers.get(userId);
      
      if (receiverSocketId) {
        // Emit typing event only to the receiver
        io.to(receiverSocketId).emit('userTyping', { 
          senderId: socket.userId,
          isTyping 
        });
        console.log(`📝 Typing indicator sent from ${socket.userId} to ${userId}: ${isTyping}`);
      } else {
        console.log(`📴 Receiver ${userId} is offline, not sending typing indicator`);
      }
    });

    // Mark message as read
    socket.on('markAsRead', (data) => {
      const { messageId, roomId } = data;
      
      // Notify sender that message was read
      socket.to(roomId).emit('messageRead', messageId);
      
      console.log(`✅ Message ${messageId} marked as read`);
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      try {
        const userId = userSockets.get(socket.id);
        
        if (userId) {
          // Update user offline status in database
          await User.findByIdAndUpdate(userId, { 
            isOnline: false, 
            lastSeen: new Date() 
          });

          // Remove from online users
          onlineUsers.delete(userId);
          userSockets.delete(socket.id);

          // Notify other users
          socket.broadcast.emit('userOffline', userId);
          
          console.log(`🔴 User ${userId} is now offline`);
        }

        console.log(`❌ User disconnected: ${socket.id}`);
      } catch (error) {
        console.error('Error handling disconnect:', error);
      }
    });
  });

  // Get online users count
  const getOnlineUsersCount = () => onlineUsers.size;

  return {
    getOnlineUsersCount,
    onlineUsers
  };
};

module.exports = socketHandler;
