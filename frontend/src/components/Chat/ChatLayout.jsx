import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MessageCircle, Users, Settings, LogOut } from 'lucide-react';
import { Button } from '../ui/Button';
import UserList from './UserList';
import ChatWindow from './ChatWindow';
import { useChat } from '../../contexts/ChatContext';
import { useAuth } from '../../contexts/AuthContext';
import { generateAvatar } from '../../lib/utils';

const ChatLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showUserList, setShowUserList] = useState(true);
  const [isMobileView, setIsMobileView] = useState(false);
  const { user, logout } = useAuth();
  const { selectedUser, setSelectedUser } = useChat();

  useEffect(() => {
    if (user) {
      // Connect socket when user is available
    }
  }, [user]);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobileView(mobile);
      
      // Auto-close sidebar on mobile when user is selected
      if (mobile && selectedUser) {
        setSidebarOpen(false);
      } else if (!mobile) {
        setSidebarOpen(true);
      }
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, [selectedUser]);

  const handleLogout = async () => {
    await logout();
    setSelectedUser(null);
  };

  const handleBack = () => {
    setSelectedUser(null);
    // On mobile, show sidebar when going back
    if (isMobileView) {
      setSidebarOpen(true);
    }
  };

  const handleUserSelect = (user) => {
    setSelectedUser(user);
    // On mobile, hide sidebar when user is selected
    if (isMobileView) {
      setSidebarOpen(false);
    }
  };

  return (
    <div className="h-screen bg-background text-foreground flex pt-16">
      {/* Mobile Menu Button - Only show when no user is selected */}
      {isMobileView && !selectedUser && (
        <div className="fixed top-20 left-4 z-50">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="bg-card/80 backdrop-blur-sm"
          >
            <MessageCircle className="w-5 h-5" />
          </Button>
        </div>
      )}

      {/* Sidebar - Hide on mobile when user is selected */}
      {(!isMobileView || (isMobileView && !selectedUser)) && (
        <>
          <motion.div
            initial={false}
            animate={{ 
              x: isMobileView ? (sidebarOpen ? 0 : -320) : 0,
              width: isMobileView ? 320 : 'auto'
            }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className={`
              ${isMobileView ? 'fixed' : 'relative'} 
              h-full bg-card border-r border-border 
              ${isMobileView ? 'z-40 shadow-2xl' : 'w-80'}
              flex flex-col
            `}
          >
            {/* Sidebar Header */}
            <div className="p-4 border-b border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-semibold">
                    {generateAvatar(user?.username)}
                  </div>
                  <div>
                    <div className="font-semibold text-foreground">
                      {user?.username}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Online
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowUserList(!showUserList)}
                    className={showUserList ? 'bg-accent' : ''}
                  >
                    {showUserList ? <MessageCircle className="w-4 h-4" /> : <Users className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            </div>

            {/* Sidebar Content */}
            <div className="flex-1 overflow-hidden flex flex-col">
              {showUserList ? (
                <UserList onUserSelect={handleUserSelect} />
              ) : (
                <div className="flex-1 flex flex-col">
                  {/* Welcome Section */}
                  <div className="p-6 text-center border-b border-border">
                    <motion.div
                      initial={{ scale: 0.9 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.5 }}
                    >
                      <div className="text-6xl mb-4">💬</div>
                      <h2 className="text-2xl font-bold text-gradient mb-2">Chat App</h2>
                      <p className="text-muted-foreground mb-4">
                        Select a user to start messaging
                      </p>
                      <div className="grid grid-cols-3 gap-3 max-w-xs mx-auto">
                        <motion.div
                          whileHover={{ scale: 1.05 }}
                          className="glass p-3 rounded-xl text-center"
                        >
                          <div className="text-2xl mb-2">🔍</div>
                          <div className="text-xs text-muted-foreground">Search Users</div>
                        </motion.div>
                        <motion.div
                          whileHover={{ scale: 1.05 }}
                          className="glass p-3 rounded-xl text-center"
                        >
                          <div className="text-2xl mb-2">💬</div>
                          <div className="text-xs text-muted-foreground">Real-time</div>
                        </motion.div>
                        <motion.div
                          whileHover={{ scale: 1.05 }}
                          className="glass p-3 rounded-xl text-center"
                        >
                          <div className="text-2xl mb-2">🔒</div>
                          <div className="text-xs text-muted-foreground">Secure</div>
                        </motion.div>
                      </div>
                    </motion.div>
                  </div>

                  {/* Recent Chats */}
                  <div className="flex-1 overflow-y-auto p-4">
                    <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
                      Recent Chats
                    </h3>
                    <div className="space-y-2">
                      <motion.div
                        whileHover={{ scale: 1.02 }}
                        className="glass p-3 rounded-xl cursor-pointer hover:bg-accent/50 transition-all duration-200"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-muted text-muted-foreground rounded-full flex items-center justify-center font-semibold">
                            ?
                          </div>
                          <div className="flex-1">
                            <div className="font-medium text-foreground">
                              Select a user to start chatting
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Choose from the user list
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>

          {/* Mobile Overlay */}
          {isMobileView && sidebarOpen && (
            <div
              className="fixed inset-0 bg-black/50 z-30"
              onClick={() => setSidebarOpen(false)}
            />
          )}
        </>
      )}

      {/* Main Chat Area */}
      <div className={`flex-1 flex flex-col ${isMobileView && !selectedUser ? 'hidden' : ''}`}>
        {selectedUser ? (
          <ChatWindow 
            selectedUser={selectedUser}
            onBack={handleBack}
          />
        ) : (
          <div className="h-full flex items-center justify-center bg-gradient-to-br from-background via-background/95 to-primary/10 p-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-center max-w-md"
            >
              <div className="text-8xl mb-6">💬</div>
              <h2 className="text-3xl font-bold text-gradient mb-4">Welcome to Chat App</h2>
              <p className="text-muted-foreground mb-8">
                Select a user to start chatting
              </p>
              <div className="grid grid-cols-3 gap-4">
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  className="glass p-4 rounded-xl"
                >
                  <div className="text-3xl mb-2">🔍</div>
                  <div className="text-xs text-muted-foreground">Find Users</div>
                </motion.div>
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  className="glass p-4 rounded-xl"
                >
                  <div className="text-3xl mb-2">💬</div>
                  <div className="text-xs text-muted-foreground">Real-time Chat</div>
                </motion.div>
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  className="glass p-4 rounded-xl"
                >
                  <div className="text-3xl mb-2">🔒</div>
                  <div className="text-xs text-muted-foreground">Private & Secure</div>
                </motion.div>
              </div>
              
              {!isMobileView && (
                <Button
                  onClick={() => setShowUserList(true)}
                  className="mt-8"
                >
                  <Users className="w-4 h-4 mr-2" />
                  Find Users
                </Button>
              )}
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatLayout;
