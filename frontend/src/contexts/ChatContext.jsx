import React, { createContext, useContext, useReducer, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';
import socketService from '../socket';

const ChatContext = createContext();

const chatReducer = (state, action) => {
  switch (action.type) {
    case 'SET_SOCKET':
      return { ...state, socket: action.payload };
    case 'SET_MESSAGES':
      return { ...state, messages: action.payload };
    case 'ADD_MESSAGE':
      // Prevent duplicate messages
      const messageExists = state.messages.some(m => m._id === action.payload._id);
      if (messageExists) {
        console.log('Duplicate message prevented:', action.payload._id);
        return state;
      }
      return {
        ...state,
        messages: [...state.messages, action.payload]
      };
    case 'SET_ONLINE_USERS':
      return { ...state, onlineUsers: action.payload };
    case 'ADD_ONLINE_USER':
      return { ...state, onlineUsers: [...state.onlineUsers, action.payload] };
    case 'REMOVE_ONLINE_USER':
      return {
        ...state,
        onlineUsers: state.onlineUsers.filter(id => id !== action.payload)
      };
    case 'SET_TYPING_USERS':
      return { ...state, typingUsers: action.payload };
    case 'SET_USER_TYPING':
      return {
        ...state,
        typingUsers: { ...state.typingUsers, [action.payload.userId]: action.payload.isTyping }
      };
    case 'SET_SELECTED_USER':
      return { ...state, selectedUser: action.payload };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    default:
      return state;
  }
};

const initialState = {
  socket: null,
  messages: [],
  onlineUsers: [],
  typingUsers: {},
  selectedUser: null,
  loading: false,
  error: null
};

export const ChatProvider = ({ children }) => {
  const [state, dispatch] = useReducer(chatReducer, initialState);
  const { user } = useAuth();
  const socketInitializedRef = useRef(false);

  useEffect(() => {
    // Prevent multiple socket initializations
    if (socketInitializedRef.current) {
      console.log('Socket already initialized, skipping...');
      return;
    }

    // Only initialize socket when user is available and has an id
    if (!user || !user.id) {
      console.log('No user or user.id available, skipping socket initialization');
      return;
    }

    console.log('Initializing socket service for user:', user.id);
    const socket = socketService.initialize(user);
    
    socketInitializedRef.current = true;
    dispatch({ type: 'SET_SOCKET', payload: socket });

    // Setup event listeners
    setupSocketListeners();

    return () => {
      // Don't disconnect on unmount to maintain singleton
      console.log('ChatContext unmounting, keeping socket alive for singleton');
    };
  }, [user]); // Only re-run when user changes

  const setupSocketListeners = () => {
    const socket = socketService.getSocket();
    if (!socket) return;

    // Remove existing listeners before adding new ones
    socketService.off('userOnline');
    socketService.off('userOffline');
    socketService.off('receiveMessage');
    socketService.off('newMessage');
    socketService.off('userTyping');
    socketService.off('messageRead');

    // Add new listeners
    socketService.on('userOnline', (userId) => {
      dispatch({ type: 'ADD_ONLINE_USER', payload: userId });
    });

    socketService.on('userOffline', (userId) => {
      dispatch({ type: 'REMOVE_ONLINE_USER', payload: userId });
    });

    socketService.on('receiveMessage', (data) => {
      console.log('Received message:', data);
      // Only add message if it's not an optimistic message
      if (!data.isOptimistic) {
        dispatch({ type: 'ADD_MESSAGE', payload: data.message || data });
      }
    });

    socketService.on('newMessage', (data) => {
      console.log('New message received:', data);
      // Only add message if it's not an optimistic message
      if (!data.isOptimistic) {
        dispatch({ type: 'ADD_MESSAGE', payload: data.message || data });
      }
    });

    socketService.on('userTyping', (data) => {
      console.log('User typing received:', data);
      // Update typing state for the specific user
      dispatch({ 
        type: 'SET_USER_TYPING', 
        payload: { 
          userId: data.senderId, 
          isTyping: data.isTyping 
        } 
      });
    });

    socketService.on('messageRead', (messageId) => {
      dispatch({ type: 'UPDATE_MESSAGE_READ', payload: messageId });
    });
  };

  const connectSocket = (userId) => {
    // Socket is now automatically set online on connection
    if (socketService.isConnected()) {
      console.log('Socket already connected and user online');
    }
  };

  const joinRoom = (roomId) => {
    socketService.joinRoom(roomId);
  };

  const sendMessage = (messageData) => {
    socketService.sendMessage(messageData);
  };

  const sendTypingIndicator = (roomId, userId, isTyping) => {
    socketService.sendTyping(roomId, userId, isTyping);
  };

  const markMessageAsRead = (messageId, chatId) => {
    socketService.markAsRead(messageId, chatId);
  };

  const fetchMessages = async (userId) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const response = await axios.get(`http://localhost:5001/api/messages/${userId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('chatToken')}` }
      });
      
      dispatch({ type: 'SET_MESSAGES', payload: response.data.data });
      return response.data;
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.response?.data?.message || 'Failed to fetch messages' });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const sendChatMessage = async (receiverId, content) => {
    try {
      // Create unique room ID for both users
      const roomId = [user.id, receiverId].sort().join('_');
      
      // Join the room first
      socketService.joinRoom(roomId);

      // Optimistic UI update - add message immediately
      const optimisticMessage = {
        _id: Date.now().toString(), // Temporary ID
        message: content,
        senderId: user.id,
        receiverId: receiverId,
        timestamp: new Date(),
        read: false,
        isOptimistic: true // Flag for optimistic update
      };
      
      // Add to messages state immediately
      dispatch({ type: 'ADD_MESSAGE', payload: optimisticMessage });
      
      const response = await axios.post('http://localhost:5001/api/messages', {
        receiverId,
        message: content
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('chatToken')}` }
      });

      // Replace optimistic message with real message from server
      const realMessage = response.data.data;
      
      // Remove optimistic message and add real message
      const currentMessages = state.messages.filter(msg => !msg.isOptimistic);
      dispatch({ type: 'SET_MESSAGES', payload: [...currentMessages, realMessage] });

      // Send via socket for real-time updates (room will handle delivery to both users)
      const messageData = {
        roomId: roomId,
        message: realMessage,
        senderId: user.id,
        receiverId
      };

      sendMessage(messageData);
      return response.data;
    } catch (error) {
      // Remove optimistic message on error
      const currentMessages = state.messages.filter(msg => !msg.isOptimistic);
      dispatch({ type: 'SET_MESSAGES', payload: currentMessages });
      
      dispatch({ type: 'SET_ERROR', payload: error.response?.data?.message || 'Failed to send message' });
      throw error;
    }
  };

  const deleteConversation = async (userId) => {
    try {
      await axios.delete(`http://localhost:5001/api/conversation/${userId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('chatToken')}` }
      });
      
      dispatch({ type: 'SET_SELECTED_USER', payload: null });
      dispatch({ type: 'SET_MESSAGES', payload: [] });
      return true;
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.response?.data?.message || 'Failed to delete conversation' });
      throw error;
    }
  };

  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  const setSelectedUser = (user) => {
    dispatch({ type: 'SET_SELECTED_USER', payload: user });
  };

  const value = {
    ...state,
    connectSocket,
    joinRoom,
    sendMessage,
    sendTypingIndicator,
    markMessageAsRead,
    fetchMessages,
    sendChatMessage,
    deleteConversation,
    setSelectedUser,
    clearError
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};
