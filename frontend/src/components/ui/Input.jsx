import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';
import { Search, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';

const Input = React.forwardRef(({ 
  className, 
  type = 'text', 
  placeholder, 
  error, 
  label, 
  icon, 
  disabled = false,
  ...props 
}, ref) => {
  const [showPassword, setShowPassword] = React.useState(false);
  const [isFocused, setIsFocused] = React.useState(false);

  const togglePassword = () => {
    setShowPassword(!showPassword);
  };

  const getIcon = () => {
    switch (icon) {
      case 'search':
        return <Search className="w-4 h-4" />;
      case 'email':
        return <Mail className="w-4 h-4" />;
      case 'password':
        return showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />;
      case 'user':
        return <User className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const inputClasses = cn(
    'w-full px-4 py-3 bg-background border border-input rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-primary transition-all duration-200',
    error && 'border-destructive focus:border-destructive',
    disabled && 'opacity-50 cursor-not-allowed',
    className
  );

  return (
    <div className="relative">
      {label && (
        <label className="block text-sm font-medium text-foreground mb-2">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
            {getIcon()}
          </div>
        )}
        <motion.input
          whileFocus={{ scale: 1.02 }}
          transition={{ duration: 0.2 }}
          type={type === 'password' && !showPassword ? 'password' : type}
          placeholder={placeholder}
          disabled={disabled}
          className={cn(inputClasses, icon && 'pl-10')}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          ref={ref}
          {...props}
        />
        {type === 'password' && (
          <button
            type="button"
            onClick={togglePassword}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      {error && (
        <motion.p
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-destructive text-sm mt-1"
        >
          {error}
        </motion.p>
      )}
    </div>
  );
});

Input.displayName = 'Input';

export { Input };
