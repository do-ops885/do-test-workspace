const Joi = require('joi');
const { ApiError } = require('./error-handler');

/**
 * Request validation middleware
 * @param {Object} schema - Joi validation schema
 * @param {string} target - Target to validate ('body', 'params', 'query')
 * @returns {Function} Express middleware function
 */
const validateRequest = (schema, target = 'body') => {
  return (req, res, next) => {
    const { error } = schema.validate(req[target]);
    
    if (error) {
      error.isJoi = true;
      return next(error);
    }
    
    next();
  };
};

/**
 * Validate request body
 * @param {Object} schema - Joi validation schema
 * @returns {Function} Express middleware function
 */
const validateBody = (schema) => {
  return validateRequest(schema, 'body');
};

/**
 * Validate request parameters
 * @param {Object} schema - Joi validation schema
 * @returns {Function} Express middleware function
 */
const validateParams = (schema) => {
  return validateRequest(schema, 'params');
};

/**
 * Validate query parameters
 * @param {Object} schema - Joi validation schema
 * @returns {Function} Express middleware function
 */
const validateQuery = (schema) => {
  return validateRequest(schema, 'query');
};

/**
 * Common validation schemas
 */
const schemas = {
  // Agent validation schemas
  agentId: Joi.string()
    .pattern(/^[a-z0-9-]+$/)
    .required()
    .messages({
      'string.pattern.base': 'Agent ID must contain only lowercase letters, numbers, and hyphens',
      'any.required': 'Agent ID is required'
    }),

  agentTask: Joi.object({
    task: Joi.string()
      .required()
      .messages({
        'any.required': 'Task is required'
      }),
    params: Joi.object()
      .default({})
      .messages({
        'object.base': 'Params must be an object'
      })
  }),

  // Workflow validation schemas
  workflowId: Joi.string()
    .pattern(/^workflow-\d+-[a-z0-9]+$/)
    .required()
    .messages({
      'string.pattern.base': 'Workflow ID must be in format workflow-timestamp-id',
      'any.required': 'Workflow ID is required'
    }),

  // Collaboration validation schemas
  collaboration: Joi.object({
    agents: Joi.array()
      .items(Joi.string().pattern(/^[a-z0-9-]+$/))
      .min(1)
      .required()
      .messages({
        'array.min': 'At least one agent is required',
        'any.required': 'Agents are required'
      }),
    task: Joi.string()
      .required()
      .messages({
        'any.required': 'Task is required'
      }),
    context: Joi.object()
      .default({})
      .messages({
        'object.base': 'Context must be an object'
      })
  }),

  // Pagination validation schemas
  pagination: Joi.object({
    page: Joi.number()
      .integer()
      .min(1)
      .default(1)
      .messages({
        'number.base': 'Page must be a number',
        'number.integer': 'Page must be an integer',
        'number.min': 'Page must be at least 1'
      }),
    limit: Joi.number()
      .integer()
      .min(1)
      .max(100)
      .default(10)
      .messages({
        'number.base': 'Limit must be a number',
        'number.integer': 'Limit must be an integer',
        'number.min': 'Limit must be at least 1',
        'number.max': 'Limit must be at most 100'
      }),
    sort: Joi.string()
      .default('createdAt')
      .messages({
        'string.base': 'Sort must be a string'
      }),
    order: Joi.string()
      .valid('asc', 'desc')
      .default('desc')
      .messages({
        'any.only': 'Order must be either "asc" or "desc"'
      })
  }),

  // Search validation schemas
  search: Joi.object({
    query: Joi.string()
      .min(1)
      .max(100)
      .required()
      .messages({
        'string.min': 'Search query must be at least 1 character',
        'string.max': 'Search query must be at most 100 characters',
        'any.required': 'Search query is required'
      }),
    filters: Joi.object()
      .default({})
      .messages({
        'object.base': 'Filters must be an object'
      }),
    ...schemas.pagination
  }),

  // ID validation schema
  id: Joi.string()
    .pattern(/^[a-f0-9]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'ID must be a valid 24-character hex string',
      'any.required': 'ID is required'
    }),

  // Date validation schemas
  dateRange: Joi.object({
    startDate: Joi.date()
      .iso()
      .required()
      .messages({
        'date.format': 'Start date must be in ISO format',
        'any.required': 'Start date is required'
      }),
    endDate: Joi.date()
      .iso()
      .min(Joi.ref('startDate'))
      .required()
      .messages({
        'date.format': 'End date must be in ISO format',
        'date.min': 'End date must be after start date',
        'any.required': 'End date is required'
      })
  }),

  // File upload validation schemas
  fileUpload: Joi.object({
    fieldname: Joi.string()
      .required()
      .messages({
        'any.required': 'Field name is required'
      }),
    originalname: Joi.string()
      .required()
      .messages({
        'any.required': 'Original filename is required'
      }),
    encoding: Joi.string()
      .required()
      .messages({
        'any.required': 'Encoding is required'
      }),
    mimetype: Joi.string()
      .pattern(/^(image|application|text)\/.+/)
      .required()
      .messages({
        'string.pattern.base': 'Invalid MIME type',
        'any.required': 'MIME type is required'
      }),
    size: Joi.number()
      .max(10 * 1024 * 1024) // 10MB
      .required()
      .messages({
        'number.max': 'File size must be less than 10MB',
        'any.required': 'File size is required'
      })
  }),

  // User validation schemas
  user: Joi.object({
    name: Joi.string()
      .min(2)
      .max(50)
      .required()
      .messages({
        'string.min': 'Name must be at least 2 characters',
        'string.max': 'Name must be at most 50 characters',
        'any.required': 'Name is required'
      }),
    email: Joi.string()
      .email()
      .required()
      .messages({
        'string.email': 'Email must be a valid email address',
        'any.required': 'Email is required'
      }),
    password: Joi.string()
      .min(8)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .required()
      .messages({
        'string.min': 'Password must be at least 8 characters',
        'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
        'any.required': 'Password is required'
      }),
    role: Joi.string()
      .valid('admin', 'user', 'agent')
      .default('user')
      .messages({
        'any.only': 'Role must be one of: admin, user, agent'
      })
  }),

  // Authentication validation schemas
  login: Joi.object({
    email: Joi.string()
      .email()
      .required()
      .messages({
        'string.email': 'Email must be a valid email address',
        'any.required': 'Email is required'
      }),
    password: Joi.string()
      .required()
      .messages({
        'any.required': 'Password is required'
      })
  }),

  // Configuration validation schemas
  configuration: Joi.object({
    key: Joi.string()
      .min(1)
      .max(100)
      .required()
      .messages({
        'string.min': 'Key must be at least 1 character',
        'string.max': 'Key must be at most 100 characters',
        'any.required': 'Key is required'
      }),
    value: Joi.alternatives()
      .try(Joi.string(), Joi.number(), Joi.boolean(), Joi.object(), Joi.array())
      .required()
      .messages({
        'any.required': 'Value is required'
      }),
    description: Joi.string()
      .max(500)
      .messages({
        'string.max': 'Description must be at most 500 characters'
      }),
    type: Joi.string()
      .valid('string', 'number', 'boolean', 'object', 'array')
      .required()
      .messages({
        'any.only': 'Type must be one of: string, number, boolean, object, array',
        'any.required': 'Type is required'
      })
  })
};

/**
 * Custom validation methods
 */
const customValidators = {
  /**
   * Validate UUID
   * @param {string} value - Value to validate
   * @param {Object} helpers - Joi helpers
   * @returns {string|Error} Validated value or error
   */
  uuid: (value, helpers) => {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(value)) {
      return helpers.error('string.uuid');
    }
    return value;
  },

  /**
   * Validate URL
   * @param {string} value - Value to validate
   * @param {Object} helpers - Joi helpers
   * @returns {string|Error} Validated value or error
   */
  url: (value, helpers) => {
    try {
      new URL(value);
      return value;
    } catch (error) {
      return helpers.error('string.url');
    }
  },

  /**
   * Validate phone number
   * @param {string} value - Value to validate
   * @param {Object} helpers - Joi helpers
   * @returns {string|Error} Validated value or error
   */
  phone: (value, helpers) => {
    const phoneRegex = /^\+?[\d\s\-\(\)]+$/;
    if (!phoneRegex.test(value)) {
      return helpers.error('string.phone');
    }
    return value;
  },

  /**
   * Validate password strength
   * @param {string} value - Value to validate
   * @param {Object} helpers - Joi helpers
   * @returns {string|Error} Validated value or error
   */
  passwordStrength: (value, helpers) => {
    const hasUpperCase = /[A-Z]/.test(value);
    const hasLowerCase = /[a-z]/.test(value);
    const hasNumbers = /\d/.test(value);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(value);
    
    if (!hasUpperCase || !hasLowerCase || !hasNumbers || !hasSpecialChar) {
      return helpers.error('string.passwordStrength');
    }
    
    return value;
  }
};

/**
 * Add custom validation methods to Joi
 */
Object.keys(customValidators).forEach(key => {
  Joi.string()[key] = customValidators[key];
});

/**
 * Validation error messages
 */
const validationMessages = {
  'string.uuid': 'Must be a valid UUID',
  'string.url': 'Must be a valid URL',
  'string.phone': 'Must be a valid phone number',
  'string.passwordStrength': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
};

/**
 * Create custom validation schema
 * @param {Object} schema - Joi schema object
 * @param {Object} options - Validation options
 * @returns {Object} Joi schema with custom messages
 */
const createSchema = (schema, options = {}) => {
  return schema.messages({
    ...validationMessages,
    ...(options.messages || {})
  });
};

/**
 * Validate array of items
 * @param {Object} itemSchema - Schema for individual items
 * @param {Object} options - Validation options
 * @returns {Function} Express middleware function
 */
const validateArray = (itemSchema, options = {}) => {
  return (req, res, next) => {
    const arraySchema = Joi.array()
      .items(itemSchema)
      .min(options.min || 0)
      .max(options.max || 1000);
    
    const { error } = arraySchema.validate(req.body);
    
    if (error) {
      error.isJoi = true;
      return next(error);
    }
    
    next();
  };
};

/**
 * Validate request headers
 * @param {Object} schema - Joi validation schema
 * @returns {Function} Express middleware function
 */
const validateHeaders = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.headers);
    
    if (error) {
      error.isJoi = true;
      return next(error);
    }
    
    next();
  };
};

module.exports = {
  validateRequest,
  validateBody,
  validateParams,
  validateQuery,
  validateArray,
  validateHeaders,
  schemas,
  createSchema,
  customValidators,
  validationMessages
};