const fs = require('fs').promises;
const path = require('path');
const winston = require('winston');
const _ = require('lodash');

/**
 * Agent Registry - Manages agent discovery, loading, and lifecycle
 * Follows SOLID principles with single responsibility for agent management
 */
class AgentRegistry {
  constructor() {
    this.agents = new Map();
    this.agentConfigs = new Map();
    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
      ),
      transports: [
        new winston.transports.File({ filename: 'logs/agent-registry.log' }),
        new winston.transports.Console()
      ]
    });
    
    this.agentDirectory = path.join(__dirname, '../agents');
    this.initialized = false;
  }

  /**
   * Initialize the agent registry
   */
  async initialize() {
    if (this.initialized) {
      this.logger.warn('Agent registry already initialized');
      return;
    }

    try {
      this.logger.info('Initializing agent registry...');
      await this.loadAgentConfigs();
      await this.initializeAgents();
      this.initialized = true;
      this.logger.info(`Agent registry initialized with ${this.agents.size} agents`);
    } catch (error) {
      this.logger.error('Failed to initialize agent registry:', error);
      throw error;
    }
  }

  /**
   * Load agent configurations from the agent directory
   */
  async loadAgentConfigs() {
    try {
      const configFiles = await fs.readdir(this.agentDirectory);
      const jsFiles = configFiles.filter(file => file.endsWith('.js') && file !== 'base-agent.js');

      for (const file of jsFiles) {
        try {
          const agentPath = path.join(this.agentDirectory, file);
          const AgentClass = require(agentPath);
          
          if (typeof AgentClass === 'function' && AgentClass.prototype instanceof BaseAgent) {
            const agentConfig = AgentClass.getConfig();
            this.agentConfigs.set(agentConfig.id, {
              class: AgentClass,
              config: agentConfig,
              filePath: agentPath
            });
            this.logger.info(`Loaded agent config: ${agentConfig.name} (${agentConfig.id})`);
          }
        } catch (error) {
          this.logger.error(`Failed to load agent config from ${file}:`, error);
        }
      }
    } catch (error) {
      this.logger.error('Failed to load agent configs:', error);
      throw error;
    }
  }

  /**
   * Initialize all agents
   */
  async initializeAgents() {
    for (const [agentId, agentData] of this.agentConfigs) {
      try {
        const agent = new agentData.class();
        await agent.initialize();
        this.agents.set(agentId, agent);
        this.logger.info(`Initialized agent: ${agentData.config.name}`);
      } catch (error) {
        this.logger.error(`Failed to initialize agent ${agentId}:`, error);
      }
    }
  }

  /**
   * Get all registered agents
   * @returns {Array} Array of agent information
   */
  getAllAgents() {
    const agents = [];
    for (const [agentId, agent] of this.agents) {
      const config = this.agentConfigs.get(agentId)?.config || {};
      agents.push({
        id: agentId,
        name: config.name || 'Unknown',
        description: config.description || 'No description',
        version: config.version || '1.0.0',
        capabilities: agent.getCapabilities() || [],
        status: agent.getStatus() || 'unknown',
        lastActivity: agent.getLastActivity() || null
      });
    }
    return agents;
  }

  /**
   * Get agent by ID
   * @param {string} agentId - Agent identifier
   * @returns {Object|null} Agent information or null if not found
   */
  getAgent(agentId) {
    const agent = this.agents.get(agentId);
    if (!agent) {
      return null;
    }

    const config = this.agentConfigs.get(agentId)?.config || {};
    return {
      id: agentId,
      name: config.name || 'Unknown',
      description: config.description || 'No description',
      version: config.version || '1.0.0',
      capabilities: agent.getCapabilities() || [],
      status: agent.getStatus() || 'unknown',
      lastActivity: agent.getLastActivity() || null,
      config: config
    };
  }

  /**
   * Get agent count
   * @returns {number} Number of registered agents
   */
  getAgentCount() {
    return this.agents.size;
  }

  /**
   * Get agents by capability
   * @param {string} capability - Capability to filter by
   * @returns {Array} Array of agents with the specified capability
   */
  getAgentsByCapability(capability) {
    return this.getAllAgents().filter(agent => 
      agent.capabilities.includes(capability)
    );
  }

  /**
   * Get agents by status
   * @param {string} status - Status to filter by
   * @returns {Array} Array of agents with the specified status
   */
  getAgentsByStatus(status) {
    return this.getAllAgents().filter(agent => agent.status === status);
  }

  /**
   * Execute task on agent
   * @param {string} agentId - Agent identifier
   * @param {string} task - Task to execute
   * @param {Object} params - Task parameters
   * @returns {Promise<Object>} Task execution result
   */
  async executeTask(agentId, task, params = {}) {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`Agent ${agentId} not found`);
    }

    try {
      this.logger.info(`Executing task '${task}' on agent ${agentId}`);
      const result = await agent.executeTask(task, params);
      this.logger.info(`Task '${task}' completed on agent ${agentId}`);
      return result;
    } catch (error) {
      this.logger.error(`Task '${task}' failed on agent ${agentId}:`, error);
      throw error;
    }
  }

  /**
   * Get agent health status
   * @returns {Object} Health status of all agents
   */
  getHealthStatus() {
    const health = {
      total: this.agents.size,
      healthy: 0,
      unhealthy: 0,
      unknown: 0,
      agents: {}
    };

    for (const [agentId, agent] of this.agents) {
      const status = agent.getStatus() || 'unknown';
      health.agents[agentId] = {
        status: status,
        lastActivity: agent.getLastActivity() || null,
        capabilities: agent.getCapabilities() || []
      };

      if (status === 'healthy') {
        health.healthy++;
      } else if (status === 'unhealthy') {
        health.unhealthy++;
      } else {
        health.unknown++;
      }
    }

    return health;
  }

  /**
   * Reload agent configurations
   */
  async reload() {
    this.logger.info('Reloading agent registry...');
    this.agents.clear();
    this.agentConfigs.clear();
    this.initialized = false;
    await this.initialize();
  }

  /**
   * Shutdown agent registry
   */
  async shutdown() {
    this.logger.info('Shutting down agent registry...');
    
    for (const [agentId, agent] of this.agents) {
      try {
        await agent.shutdown();
        this.logger.info(`Shutdown agent: ${agentId}`);
      } catch (error) {
        this.logger.error(`Failed to shutdown agent ${agentId}:`, error);
      }
    }

    this.agents.clear();
    this.agentConfigs.clear();
    this.initialized = false;
    this.logger.info('Agent registry shutdown complete');
  }
}

// Export singleton instance
module.exports = new AgentRegistry();

// Import BaseAgent at the end to avoid circular dependency
const BaseAgent = require('../agents/base-agent');