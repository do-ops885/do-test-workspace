const winston = require('winston');

/**
 * Base Agent Class - Abstract base class for all agents
 * Follows SOLID principles with single responsibility for agent behavior
 */
class BaseAgent {
  constructor() {
    this.id = this.constructor.name.toLowerCase().replace('agent', '').replace(/([A-Z])/g, '-$1').toLowerCase();
    this.name = this.constructor.name.replace(/([A-Z])/g, ' $1').trim();
    this.status = 'initializing';
    this.capabilities = [];
    this.lastActivity = null;
    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
      ),
      transports: [
        new winston.transports.File({ filename: `logs/${this.id}.log` }),
        new winston.transports.Console()
      ]
    });
  }

  /**
   * Initialize the agent
   * @returns {Promise<void>}
   */
  async initialize() {
    try {
      this.logger.info(`Initializing agent: ${this.name}`);
      await this.onInitialize();
      this.status = 'healthy';
      this.updateActivity();
      this.logger.info(`Agent initialized: ${this.name}`);
    } catch (error) {
      this.status = 'unhealthy';
      this.logger.error(`Failed to initialize agent ${this.name}:`, error);
      throw error;
    }
  }

  /**
   * Execute a task
   * @param {string} task - Task to execute
   * @param {Object} params - Task parameters
   * @returns {Promise<Object>} Task execution result
   */
  async executeTask(task, params = {}) {
    try {
      this.logger.info(`Executing task: ${task}`);
      this.updateActivity();
      
      if (!this.canExecuteTask(task)) {
        throw new Error(`Agent ${this.name} cannot execute task: ${task}`);
      }

      const result = await this.onExecuteTask(task, params);
      this.logger.info(`Task completed: ${task}`);
      return result;
    } catch (error) {
      this.logger.error(`Task failed: ${task}`, error);
      throw error;
    }
  }

  /**
   * Shutdown the agent
   * @returns {Promise<void>}
   */
  async shutdown() {
    try {
      this.logger.info(`Shutting down agent: ${this.name}`);
      await this.onShutdown();
      this.status = 'shutdown';
      this.updateActivity();
      this.logger.info(`Agent shutdown: ${this.name}`);
    } catch (error) {
      this.logger.error(`Failed to shutdown agent ${this.name}:`, error);
      throw error;
    }
  }

  /**
   * Get agent capabilities
   * @returns {Array<string>} Array of agent capabilities
   */
  getCapabilities() {
    return [...this.capabilities];
  }

  /**
   * Get agent status
   * @returns {string} Agent status
   */
  getStatus() {
    return this.status;
  }

  /**
   * Get last activity timestamp
   * @returns {Date|null} Last activity timestamp
   */
  getLastActivity() {
    return this.lastActivity;
  }

  /**
   * Check if agent can execute a task
   * @param {string} task - Task to check
   * @returns {boolean} True if agent can execute the task
   */
  canExecuteTask(task) {
    return this.capabilities.includes(task);
  }

  /**
   * Update last activity timestamp
   */
  updateActivity() {
    this.lastActivity = new Date();
  }

  /**
   * Get agent configuration
   * @returns {Object} Agent configuration
   */
  static getConfig() {
    return {
      id: 'base-agent',
      name: 'Base Agent',
      description: 'Abstract base class for all agents',
      version: '1.0.0',
      capabilities: [],
      dependencies: [],
      config: {}
    };
  }

  /**
   * Abstract method for agent initialization
   * @returns {Promise<void>}
   */
  async onInitialize() {
    throw new Error('onInitialize must be implemented by subclass');
  }

  /**
   * Abstract method for task execution
   * @param {string} task - Task to execute
   * @param {Object} params - Task parameters
   * @returns {Promise<Object>} Task execution result
   */
  async onExecuteTask(task, params) {
    throw new Error('onExecuteTask must be implemented by subclass');
  }

  /**
   * Abstract method for agent shutdown
   * @returns {Promise<void>}
   */
  async onShutdown() {
    throw new Error('onShutdown must be implemented by subclass');
  }

  /**
   * Validate task parameters
   * @param {Object} params - Parameters to validate
   * @param {Object} schema - Validation schema
   * @returns {Object} Validated parameters
   */
  validateParams(params, schema) {
    const Joi = require('joi');
    const { error, value } = schema.validate(params);
    if (error) {
      throw new Error(`Parameter validation failed: ${error.details[0].message}`);
    }
    return value;
  }

  /**
   * Create standardized response
   * @param {boolean} success - Whether the operation was successful
   * @param {Object} data - Response data
   * @param {string} message - Response message
   * @returns {Object} Standardized response object
   */
  createResponse(success = true, data = null, message = '') {
    return {
      success,
      data,
      message,
      timestamp: new Date().toISOString(),
      agent: this.name,
      agentId: this.id
    };
  }

  /**
   * Handle errors consistently
   * @param {Error} error - Error to handle
   * @param {string} context - Context where the error occurred
   * @returns {Object} Error response
   */
  handleError(error, context = '') {
    this.logger.error(`Error in ${context}:`, error);
    return this.createResponse(false, null, error.message);
  }

  /**
   * Log agent activity
   * @param {string} level - Log level
   * @param {string} message - Log message
   * @param {Object} meta - Additional metadata
   */
  logActivity(level, message, meta = {}) {
    this.logger.log(level, message, {
      agent: this.name,
      agentId: this.id,
      status: this.status,
      ...meta
    });
  }

  /**
   * Check agent health
   * @returns {Promise<Object>} Health status
   */
  async checkHealth() {
    try {
      const health = await this.onHealthCheck();
      return {
        status: 'healthy',
        ...health,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Abstract method for health check
   * @returns {Promise<Object>} Health check result
   */
  async onHealthCheck() {
    return {
      capabilities: this.capabilities,
      status: this.status,
      lastActivity: this.lastActivity
    };
  }

  /**
   * Get agent metrics
   * @returns {Object} Agent metrics
   */
  getMetrics() {
    return {
      agentId: this.id,
      agentName: this.name,
      status: this.status,
      capabilities: this.capabilities,
      lastActivity: this.lastActivity,
      uptime: this.lastActivity ? Date.now() - this.lastActivity.getTime() : 0
    };
  }
}

module.exports = BaseAgent;