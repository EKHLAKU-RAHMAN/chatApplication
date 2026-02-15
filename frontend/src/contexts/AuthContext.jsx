import React, { createContext, useContext, useReducer, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

const authReducer = (state, action) => {
  switch (action.type) {
    case 'LOGIN_START':
      return { ...state, loading: true, error: null };
    case 'LOGIN_SUCCESS':
      return { 
        ...state, 
        loading: false, 
        user: action.payload.user, 
        token: action.payload.token,
        isAuthenticated: true,
        error: null 
      };
    case 'LOGIN_FAILURE':
      return { 
        ...state, 
        loading: false, 
        error: action.payload,
        isAuthenticated: false 
      };
    case 'LOGOUT':
      return { 
        ...state, 
        user: null, 
        token: null, 
        isAuthenticated: false,
        error: null 
      };
    case 'REGISTER_START':
      return { ...state, loading: true, error: null };
    case 'REGISTER_SUCCESS':
      return { 
        ...state, 
        loading: false, 
        user: action.payload.user, 
        token: action.payload.token,
        isAuthenticated: true,
        error: null 
      };
    case 'REGISTER_FAILURE':
      return { 
        ...state, 
        loading: false, 
        error: action.payload,
        isAuthenticated: false 
      };
    case 'INITIALIZE_AUTH':
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        isAuthenticated: action.payload.isAuthenticated,
        loading: false
      };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    default:
      return state;
  }
};

const initialState = {
  user: null,
  token: localStorage.getItem('chatToken'),
  isAuthenticated: false,
  loading: true,
  error: null
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    // Initialize auth from localStorage
    const initializeAuth = async () => {
      const token = localStorage.getItem('chatToken');
      
      if (token) {
        try {
          // Set axios default header
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          
          // Verify token with backend
          const response = await axios.get('http://localhost:5001/api/auth/me');
          
          if (response.data.success) {
            dispatch({
              type: 'INITIALIZE_AUTH',
              payload: {
                user: response.data.data.user,
                token,
                isAuthenticated: true
              }
            });
          } else {
            // Token is invalid, remove it
            localStorage.removeItem('chatToken');
            delete axios.defaults.headers.common['Authorization'];
            dispatch({
              type: 'INITIALIZE_AUTH',
              payload: {
                user: null,
                token: null,
                isAuthenticated: false
              }
            });
          }
        } catch (error) {
          // Token is invalid or expired, remove it
          console.log('Token verification failed:', error.response?.data?.message || 'Invalid token');
          localStorage.removeItem('chatToken');
          delete axios.defaults.headers.common['Authorization'];
          dispatch({
            type: 'INITIALIZE_AUTH',
            payload: {
              user: null,
              token: null,
              isAuthenticated: false
            }
          });
        }
      } else {
        dispatch({
          type: 'INITIALIZE_AUTH',
          payload: {
            user: null,
            token: null,
            isAuthenticated: false
          }
        });
      }
    };

    initializeAuth();
  }, []);

  useEffect(() => {
    if (state.token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${state.token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [state.token]);

  const login = async (email, password) => {
    try {
      dispatch({ type: 'LOGIN_START' });
      const response = await axios.post('http://localhost:5001/api/auth/login', { email, password });
      
      localStorage.setItem('chatToken', response.data.data.token);
      
      dispatch({
        type: 'LOGIN_SUCCESS',
        payload: {
          user: response.data.data.user,
          token: response.data.data.token
        }
      });
      
      return response.data;
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Login failed';
      dispatch({
        type: 'LOGIN_FAILURE',
        payload: errorMessage
      });
      throw error;
    }
  };

  const register = async (username, email, password) => {
    try {
      dispatch({ type: 'REGISTER_START' });
      const response = await axios.post('http://localhost:5001/api/auth/register', {
        username,
        email,
        password
      });
      
      localStorage.setItem('chatToken', response.data.data.token);
      
      dispatch({
        type: 'REGISTER_SUCCESS',
        payload: {
          user: response.data.data.user,
          token: response.data.data.token
        }
      });
      
      return response.data;
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Registration failed';
      dispatch({
        type: 'REGISTER_FAILURE',
        payload: errorMessage
      });
      throw error;
    }
  };

  const logout = async () => {
    try {
      if (state.user) {
        await axios.post('http://localhost:5001/api/auth/logout', {}, {
          headers: { Authorization: `Bearer ${state.token}` }
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('chatToken');
      dispatch({ type: 'LOGOUT' });
    }
  };

  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  const value = {
    ...state,
    login,
    register,
    logout,
    clearError
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
