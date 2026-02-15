import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Circle, MessageCircle, UserPlus, Users } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useChat } from '../../contexts/ChatContext';
import { useAuth } from '../../contexts/AuthContext';
import { generateAvatar, formatTime, truncateText } from '../../lib/utils';

const UserList = ({ onUserSelect }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [allUsers, setAllUsers] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const { user } = useAuth();
  const { onlineUsers, selectedUser, setSelectedUser, fetchMessages } = useChat();

  // Fetch all users on component mount and when user changes
  useEffect(() => {
    const fetchAllUsers = async () => {
      if (!user) return;
      
      setInitialLoading(true);
      try {
        const token = localStorage.getItem('chatToken');
        const response = await fetch(`http://localhost:5001/api/auth/users`, {
          method: 'GET',
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        console.log('Users fetched:', result);
        
        const filteredUsers = result.success && result.data ? 
          result.data.filter(u => u._id !== user.id && u.id !== user.id) : [];
        
        setAllUsers(filteredUsers);
        setSearchResults(filteredUsers);
      } catch (error) {
        console.error('Error fetching users:', error);
        setAllUsers([]);
        setSearchResults([]);
      } finally {
        setInitialLoading(false);
      }
    };

    fetchAllUsers();
  }, [user]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults(allUsers);
      return;
    }

    setLoading(true);
    try {
      const filtered = allUsers.filter(u => 
        u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchQuery.toLowerCase())
      ) || [];
      
      setSearchResults(filtered);
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  // Update search results when query changes
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults(allUsers);
    } else {
      handleSearch();
    }
  }, [searchQuery, allUsers]);

  const handleUserSelect = async (selectedUserItem) => {
    console.log('Selecting user:', selectedUserItem);
    
    // Use the provided onUserSelect prop if available, otherwise use the context
    if (onUserSelect) {
      onUserSelect(selectedUserItem);
    } else {
      setSelectedUser(selectedUserItem);
    }
    
    try {
      await fetchMessages(selectedUserItem._id || selectedUserItem.id);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const isUserOnline = (userId) => {
    return onlineUsers.includes(userId);
  };

  const isUserSelected = (userItem) => {
    if (!selectedUser) return false;
    return (
      (selectedUser._id && userItem._id && selectedUser._id === userItem._id) ||
      (selectedUser.id && userItem.id && selectedUser.id === userItem.id) ||
      (selectedUser._id && userItem.id && selectedUser._id === userItem.id) ||
      (selectedUser.id && userItem._id && selectedUser.id === userItem._id)
    );
  };

  const displayUsers = searchQuery.trim() ? searchResults : allUsers;

  return (
    <div className="h-full flex flex-col">
      {/* Search Section */}
      <div className="p-4 border-b border-border">
        <div className="relative">
          <Input
            type="text"
            placeholder="Search users..."
            icon="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pr-10"
          />
          <Button
            size="sm"
            variant="ghost"
            loading={loading}
            onClick={handleSearch}
            className="absolute right-2 top-1/2 transform -translate-y-1/2"
          >
            <Search className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* User List */}
      <div className="flex-1 overflow-y-auto">
        {initialLoading ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-12 h-12 text-primary mb-4"
            >
              <Users className="w-full h-full" />
            </motion.div>
            <p className="text-muted-foreground">Loading users...</p>
          </div>
        ) : displayUsers.length > 0 ? (
          <div className="p-2">
            {!searchQuery.trim() && (
              <p className="text-xs text-muted-foreground mb-2 px-2">
                {allUsers.length} user{allUsers.length !== 1 ? 's' : ''} available
              </p>
            )}
            {searchQuery.trim() && (
              <p className="text-xs text-muted-foreground mb-2 px-2">
                Found {displayUsers.length} user{displayUsers.length !== 1 ? 's' : ''}
              </p>
            )}
            <AnimatePresence>
              {displayUsers.map((userItem, index) => (
                <motion.div
                  key={userItem._id || userItem.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2, delay: index * 0.05 }}
                  className={`p-3 rounded-xl cursor-pointer transition-all duration-200 mb-2 ${
                    isUserSelected(userItem) 
                      ? 'bg-primary text-primary-foreground shadow-lg' 
                      : 'hover:bg-accent/50 hover:shadow-md'
                  }`}
                  onClick={() => handleUserSelect(userItem)}
                  whileHover={{ scale: isUserSelected(userItem) ? 1 : 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-colors ${
                        isUserSelected(userItem)
                          ? 'bg-primary-foreground text-primary'
                          : 'bg-primary text-primary-foreground'
                      }`}>
                        {generateAvatar(userItem.username)}
                      </div>
                      {isUserOnline(userItem._id || userItem.id) && (
                        <Circle className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-background rounded-full" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={`font-medium transition-colors ${
                        isUserSelected(userItem) ? 'text-primary-foreground' : 'text-foreground'
                      }`}>
                        {userItem.username}
                      </div>
                      <div className={`text-xs transition-colors ${
                        isUserSelected(userItem) ? 'text-primary-foreground/70' : 'text-muted-foreground'
                      }`}>
                        {userItem.email}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant={isUserSelected(userItem) ? 'secondary' : 'ghost'}
                      className="shrink-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleUserSelect(userItem);
                      }}
                    >
                      <MessageCircle className="w-4 h-4" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            {searchQuery.trim() ? (
              <>
                <div className="text-6xl mb-4">🔍</div>
                <h3 className="text-xl font-semibold text-foreground mb-2">No Users Found</h3>
                <p className="text-muted-foreground">
                  Try searching with different keywords
                </p>
              </>
            ) : allUsers.length === 0 ? (
              <>
                <div className="text-6xl mb-4">👥</div>
                <h3 className="text-xl font-semibold text-foreground mb-2">No Users Available Yet</h3>
                <p className="text-muted-foreground mb-4">
                  Be the first to join the chat platform!
                </p>
                <div className="glass p-4 rounded-xl max-w-xs mx-auto">
                  <div className="text-2xl mb-2">🎉</div>
                  <div className="text-sm text-muted-foreground">
                    Invite friends to join the conversation
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="text-6xl mb-4">👥</div>
                <h3 className="text-xl font-semibold text-foreground mb-2">All Users Loaded</h3>
                <p className="text-muted-foreground">
                  Click on any user to start chatting
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserList;
