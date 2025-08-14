const jwt = require('jsonwebtoken');
const { ApiError } = require('./error-handler');

/**
 * Authentication middleware
 * @param {Object} options - Authentication options
 * @returns {Function} Express middleware function
 */
const authenticate = (options = {}) => {
  return async (req, res, next) => {
    try {
      // Get token from header
      const authHeader = req.headers.authorization;
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new ApiError('No token provided', 401);
      }
      
      const token = authHeader.split(' ')[1];
      
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default-secret');
      
      // Add user to request object
      req.user = decoded;
      
      // Check role-based access if specified
      if (options.roles && !options.roles.includes(decoded.role)) {
        throw new ApiError('Insufficient permissions', 403);
      }
      
      next();
    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        return next(new ApiError('Invalid token', 401));
      }
      
      if (error.name === 'TokenExpiredError') {
        return next(new ApiError('Token expired', 401));
      }
      
      next(error);
    }
  };
};

/**
 * Role-based access control middleware
 * @param {Array<string>} roles - Allowed roles
 * @returns {Function} Express middleware function
 */
const authorize = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError('Authentication required', 401));
    }
    
    if (!roles.includes(req.user.role)) {
      return next(new ApiError('Insufficient permissions', 403));
    }
    
    next();
  };
};

/**
 * Optional authentication middleware
 * @returns {Function} Express middleware function
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default-secret');
      req.user = decoded;
    }
    
    next();
  } catch (error) {
    // Continue without authentication for optional auth
    next();
  }
};

/**
 * API key authentication middleware
 * @param {Object} options - API key options
 * @returns {Function} Express middleware function
 */
const apiKeyAuth = (options = {}) => {
  return async (req, res, next) => {
    try {
      // Get API key from header or query parameter
      const apiKey = req.headers['x-api-key'] || req.query.api_key;
      
      if (!apiKey) {
        throw new ApiError('API key required', 401);
      }
      
      // Validate API key (this should be replaced with actual validation logic)
      const validApiKeys = process.env.API_KEYS ? process.env.API_KEYS.split(',') : [];
      
      if (!validApiKeys.includes(apiKey)) {
        throw new ApiError('Invalid API key', 401);
      }
      
      // Add API key info to request
      req.apiKey = {
        key: apiKey,
        type: 'api-key'
      };
      
      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * JWT token generation
 * @param {Object} payload - Token payload
 * @param {Object} options - Token options
 * @returns {string} JWT token
 */
const generateToken = (payload, options = {}) => {
  const defaultOptions = {
    expiresIn: '24h',
    algorithm: 'HS256'
  };
  
  const tokenOptions = { ...defaultOptions, ...options };
  
  return jwt.sign(payload, process.env.JWT_SECRET || 'default-secret', tokenOptions);
};

/**
 * Refresh token generation
 * @param {Object} payload - Token payload
 * @returns {string} Refresh token
 */
const generateRefreshToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET || 'default-refresh-secret', {
    expiresIn: '7d',
    algorithm: 'HS256'
  });
};

/**
 * Token verification
 * @param {string} token - JWT token
 * @param {string} secret - Secret key (optional)
 * @returns {Object} Decoded token payload
 */
const verifyToken = (token, secret = null) => {
  return jwt.verify(token, secret || process.env.JWT_SECRET || 'default-secret');
};

/**
 * Refresh token verification
 * @param {string} refreshToken - Refresh token
 * @returns {Object} Decoded token payload
 */
const verifyRefreshToken = (refreshToken) => {
  return jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || 'default-refresh-secret');
};

/**
 * Extract token from request
 * @param {Object} req - Express request object
 * @returns {string|null} Extracted token or null
 */
const extractToken = (req) => {
  const authHeader = req.headers.authorization;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }
  
  return null;
};

/**
 * Check if user has specific permission
 * @param {Object} user - User object
 * @param {string} permission - Permission to check
 * @returns {boolean} True if user has permission
 */
const hasPermission = (user, permission) => {
  if (!user || !user.permissions) {
    return false;
  }
  
  return user.permissions.includes(permission) || user.permissions.includes('*');
};

/**
 * Permission-based authorization middleware
 * @param {string} permission - Required permission
 * @returns {Function} Express middleware function
 */
const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError('Authentication required', 401));
    }
    
    if (!hasPermission(req.user, permission)) {
      return next(new ApiError('Insufficient permissions', 403));
    }
    
    next();
  };
};

/**
 * Rate limiting by user
 * @param {Object} rateLimiter - Rate limiter instance
 * @returns {Function} Express middleware function
 */
const rateLimitByUser = (rateLimiter) => {
  return async (req, res, next) => {
    try {
      const key = req.user ? `user_${req.user.id}` : `ip_${req.ip}`;
      await rateLimiter.consume(key);
      next();
    } catch (error) {
      next(new ApiError('Too many requests', 429));
    }
  };
};

/**
 * Session validation middleware
 * @returns {Function} Express middleware function
 */
const validateSession = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new ApiError('Authentication required', 401));
    }
    
    // Check if user session is valid (this should be replaced with actual session validation logic)
    const isValidSession = true; // Replace with actual validation
    
    if (!isValidSession) {
      return next(new ApiError('Session expired or invalid', 401));
    }
    
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * CORS middleware with authentication
 * @param {Object} options - CORS options
 * @returns {Function} Express middleware function
 */
const corsWithAuth = (options = {}) => {
  return (req, res, next) => {
    // Set CORS headers
    res.header('Access-Control-Allow-Origin', options.origin || '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    res.header('Access-Control-Allow-Credentials', 'true');
    
    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
    } else {
      next();
    }
  };
};

/**
 * Security headers middleware
 * @returns {Function} Express middleware function
 */
const securityHeaders = (req, res, next) => {
  // Security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Content-Security-Policy', "default-src 'self'");
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  
  next();
};

/**
 * Request logging middleware
 * @param {Object} logger - Logger instance
 * @returns {Function} Express middleware function
 */
const requestLogger = (logger) => {
  return (req, res, next) => {
    const start = Date.now();
    
    // Log request
    logger.info('Request received', {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      userId: req.user?.id,
      timestamp: new Date().toISOString()
    });
    
    // Override res.end to log response
    const originalEnd = res.end;
    res.end = function(chunk, encoding) {
      const duration = Date.now() - start;
      
      // Log response
      logger.info('Response sent', {
        method: req.method,
        url: req.originalUrl,
        statusCode: res.statusCode,
        duration,
        userId: req.user?.id,
        timestamp: new Date().toISOString()
      });
      
      originalEnd.call(this, chunk, encoding);
    };
    
    next();
  };
};

module.exports = {
  authenticate,
  authorize,
  optionalAuth,
  apiKeyAuth,
  generateToken,
  generateRefreshToken,
  verifyToken,
  verifyRefreshToken,
  extractToken,
  hasPermission,
  requirePermission,
  rateLimitByUser,
  validateSession,
  corsWithAuth,
  securityHeaders,
  requestLogger
};