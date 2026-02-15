import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useChat } from '../contexts/ChatContext';
import { useAuth } from '../contexts/AuthContext';
import ChatLayout from '../components/Chat/ChatLayout';

const Dashboard = () => {
  const { user, isAuthenticated } = useAuth();
  const { connectSocket } = useChat();
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect if not authenticated
    if (!isAuthenticated || !user) {
      navigate('/login');
      return;
    }

    // Connect socket when user is available and authenticated
    if (user && isAuthenticated) {
      console.log('Connecting socket for user:', user);
      connectSocket(user.id);
    }
  }, [user, isAuthenticated, navigate, connectSocket]);

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-12 h-12 text-primary"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <ChatLayout />
      </motion.div>
    </div>
  );
};

export default Dashboard;
