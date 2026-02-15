import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Circle, MoreVertical, Trash2, ArrowLeft, MessageCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useChat } from '../../contexts/ChatContext';
import { useAuth } from '../../contexts/AuthContext';
import { formatTime, generateAvatar } from '../../lib/utils';

const ChatWindow = ({ selectedUser, onBack }) => {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState(null);
  const messagesEndRef = useRef(null);
  const { 
    messages, 
    sendChatMessage, 
    sendTypingIndicator, 
    deleteConversation,
    onlineUsers,
    typingUsers
  } = useChat();
  const { user } = useAuth();

  useEffect(() => {
    if (selectedUser) {
      // Auto-scroll to bottom when new messages arrive
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [messages, selectedUser]);

  const handleSendMessage = async () => {
    if (!message.trim() || !selectedUser) return;

    // Stop typing indicator when sending message
    if (typingTimeout) {
      clearTimeout(typingTimeout);
      setTypingTimeout(null);
    }
    sendTypingIndicator('chat-room', selectedUser._id || selectedUser.id, false);

    setLoading(true);
    try {
      await sendChatMessage(selectedUser._id || selectedUser.id, message);
      setMessage('');
      
      // Auto-scroll after sending
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (error) {
      console.error('Send message error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleTyping = (value) => {
    setMessage(value);
    
    if (!selectedUser) return;
    
    const isCurrentlyTyping = value.trim().length > 0;
    
    // Clear existing timeout
    if (typingTimeout) {
      clearTimeout(typingTimeout);
    }

    if (isCurrentlyTyping) {
      // Send typing indicator immediately
      sendTypingIndicator('chat-room', selectedUser._id || selectedUser.id, true);
      
      // Set timeout to stop typing after 1.5 seconds of inactivity
      const timeout = setTimeout(() => {
        sendTypingIndicator('chat-room', selectedUser._id || selectedUser.id, false);
        setTypingTimeout(null);
      }, 1500);
      
      setTypingTimeout(timeout);
    } else {
      // Send stop typing immediately if message is cleared
      sendTypingIndicator('chat-room', selectedUser._id || selectedUser.id, false);
      setTypingTimeout(null);
    }
  };

  const handleDeleteConversation = async () => {
    if (!selectedUser) return;
    
    if (window.confirm('Are you sure you want to delete this conversation? This action cannot be undone.')) {
      try {
        await deleteConversation(selectedUser._id || selectedUser.id);
        onBack();
      } catch (error) {
        console.error('Delete conversation error:', error);
      }
    }
  };

  const isUserOnline = (userId) => {
    return onlineUsers.includes(userId);
  };

  const isUserTyping = () => {
    if (!selectedUser) return false;
    // Show typing indicator only if the selected user is typing (not current user)
    return typingUsers[selectedUser._id || selectedUser.id] === true;
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (typingTimeout) {
        clearTimeout(typingTimeout);
      }
    };
  }, [typingTimeout]);

  return (
    <div className="h-full flex flex-col">
      {/* Chat Header */}
      <div className="glass p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-8 h-8 bg-secondary text-secondary-foreground rounded-full flex items-center justify-center font-semibold">
                {generateAvatar(selectedUser?.username)}
              </div>
              {isUserOnline(selectedUser?._id || selectedUser?.id) && (
                <Circle className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-background rounded-full" />
              )}
            </div>
            <div>
              <div className="font-medium text-foreground">
                {selectedUser?.username}
              </div>
              <div className="text-xs text-muted-foreground">
                {isUserOnline(selectedUser?._id || selectedUser?.id) ? '🟢 Online' : '🔴 Offline'}
              </div>
            </div>
          </div>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDeleteConversation}
            className="shrink-0 text-destructive hover:text-destructive"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="text-6xl mb-4">💬</div>
              <h3 className="text-xl font-semibold text-foreground mb-2">Start Conversation</h3>
              <p className="text-muted-foreground mb-4">
                Send your first message to {selectedUser?.username}
              </p>
              <div className="glass p-4 rounded-xl max-w-xs mx-auto">
                <div className="text-2xl mb-2">👋</div>
                <div className="text-sm text-muted-foreground">
                  Say hello and break the ice!
                </div>
              </div>
            </motion.div>
          </div>
        ) : (
          <AnimatePresence>
            {messages.map((msg, index) => {
              const isSent = msg.senderId === user.id || msg.senderId?._id === user.id;
              const showAvatar = index === 0 || messages[index - 1]?.senderId !== msg.senderId;
              
              return (
                <motion.div
                  key={msg._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className={`flex ${isSent ? 'justify-end' : 'justify-start'} mb-4`}
                >
                  {showAvatar && !isSent && (
                    <div className="w-8 h-8 bg-secondary text-secondary-foreground rounded-full flex items-center justify-center font-semibold mr-2 flex-shrink-0">
                      {generateAvatar(msg.senderId?.username || selectedUser?.username)}
                    </div>
                  )}
                  <div className={`max-w-xs lg:max-w-md ${isSent ? 'order-first' : 'order-last'}`}>
                    <div className={`glass p-3 rounded-2xl ${isSent ? 'bg-primary text-primary-foreground' : 'bg-card text-card-foreground'}`}>
                      <p className="text-sm break-words">
                        {msg.message}
                      </p>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-xs opacity-70">
                          {formatTime(msg.timestamp)}
                        </span>
                        {isSent && (
                          <span className="text-xs opacity-70 ml-2">
                            {msg.read ? '✓✓' : '✓'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {showAvatar && isSent && (
                    <div className="w-8 h-8 bg-secondary text-secondary-foreground rounded-full flex items-center justify-center font-semibold ml-2 flex-shrink-0">
                      {generateAvatar(user?.username)}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing Indicator - Only show for selected user */}
      <AnimatePresence>
        {isUserTyping() && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="px-4 pb-2"
          >
            <div className="flex items-center gap-2">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
              </div>
              <span className="text-sm text-muted-foreground">
                {selectedUser?.username} is typing...
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Message Input */}
      <div className="glass p-4 border-t border-border">
        <div className="flex gap-2">
          <Input
            type="text"
            placeholder={`Message ${selectedUser?.username}...`}
            value={message}
            onChange={(e) => handleTyping(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={loading}
            className="flex-1"
          />
          <Button
            loading={loading}
            disabled={!message.trim()}
            onClick={handleSendMessage}
            className="shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ChatWindow;
