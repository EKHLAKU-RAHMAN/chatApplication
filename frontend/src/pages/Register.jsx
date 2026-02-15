import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MessageCircle, Lock, Mail, User, Eye, EyeOff } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';

const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { register, loading: authLoading, error, clearError } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    if (error) clearError();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.username || !formData.email || !formData.password) return;
    if (formData.password !== formData.confirmPassword) return;

    setLoading(true);
    try {
      await register(formData.username, formData.email, formData.password);
      navigate('/login');
    } catch (error) {
      console.error('Registration error:', error);
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = () => {
    return formData.username && 
           formData.email && 
           formData.password && 
           formData.confirmPassword &&
           formData.password === formData.confirmPassword;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-primary/10 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        {/* Logo Section */}
        <div className="text-center mb-8">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            className="w-16 h-16 mx-auto mb-4 text-primary"
          >
            <MessageCircle className="w-full h-full" />
          </motion.div>
          <h1 className="text-3xl font-bold text-gradient mb-2">Chat App</h1>
          <p className="text-muted-foreground">Join the conversation</p>
        </div>

        {/* Register Form */}
        <div className="glass rounded-2xl p-8 space-y-5">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-semibold text-foreground mb-2">Create Account 🎉</h2>
            <p className="text-muted-foreground text-sm">Start connecting with friends today</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              type="text"
              name="username"
              label="Username"
              placeholder="Choose a username"
              icon="user"
              value={formData.username}
              onChange={handleChange}
              disabled={loading || authLoading}
              required
            />

            <Input
              type="email"
              name="email"
              label="Email Address"
              placeholder="Enter your email"
              icon="email"
              value={formData.email}
              onChange={handleChange}
              disabled={loading || authLoading}
              required
            />

            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                name="password"
                label="Password"
                placeholder="Create a strong password"
                icon="password"
                value={formData.password}
                onChange={handleChange}
                disabled={loading || authLoading}
                required
              />
              <motion.button
                type="button"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-9 text-muted-foreground hover:text-foreground transition-colors duration-200"
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5" />
                ) : (
                  <Eye className="w-5 h-5" />
                )}
              </motion.button>
            </div>

            <div className="relative">
              <Input
                type={showConfirmPassword ? 'text' : 'password'}
                name="confirmPassword"
                label="Confirm Password"
                placeholder="Confirm your password"
                icon="password"
                value={formData.confirmPassword}
                onChange={handleChange}
                disabled={loading || authLoading}
                required
              />
              <motion.button
                type="button"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-9 text-muted-foreground hover:text-foreground transition-colors duration-200"
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-5 h-5" />
                ) : (
                  <Eye className="w-5 h-5" />
                )}
              </motion.button>
            </div>

            {formData.password !== formData.confirmPassword && formData.confirmPassword && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-destructive/10 border border-destructive/20 text-destructive p-3 rounded-lg text-sm"
              >
                ⚠️ Passwords do not match
              </motion.div>
            )}

            {error && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-destructive/10 border border-destructive/20 text-destructive p-3 rounded-lg text-sm"
              >
                {error}
              </motion.div>
            )}

            <Button
              type="submit"
              loading={loading || authLoading}
              disabled={!isFormValid()}
              className="w-full py-3 text-base font-semibold hover-lift"
              onClick={handleSubmit}
            >
              {loading || authLoading ? '🔄 Creating Account...' : '🎉 Create Account'}
            </Button>
          </form>

          <div className="text-center">
            <p className="text-muted-foreground text-sm">
              Already have an account?{' '}
              <Link 
                to="/login" 
                className="text-primary hover:text-primary/80 font-medium transition-colors"
              >
                Sign in here →
              </Link>
            </p>
          </div>
        </div>

        {/* Features */}
        <div className="mt-8 grid grid-cols-3 gap-4 text-center">
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="glass p-4 rounded-xl"
          >
            <div className="text-2xl mb-2">👥</div>
            <div className="text-xs text-muted-foreground">Add Friends</div>
          </motion.div>
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="glass p-4 rounded-xl"
          >
            <div className="text-2xl mb-2">💬</div>
            <div className="text-xs text-muted-foreground">Chat Real-time</div>
          </motion.div>
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="glass p-4 rounded-xl"
          >
            <div className="text-2xl mb-2">🔒</div>
            <div className="text-xs text-muted-foreground">Private & Secure</div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
};

export default Register;
