const winston = require('winston');
const _ = require('lodash');
const agentRegistry = require('./agent-registry');

/**
 * Agent Orchestrator - Coordinates agent collaboration and task execution
 * Follows SOLID principles with single responsibility for agent coordination
 */
class AgentOrchestrator {
  constructor() {
    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
      ),
      transports: [
        new winston.transports.File({ filename: 'logs/agent-orchestrator.log' }),
        new winston.transports.Console()
      ]
    });
    
    this.activeWorkflows = new Map();
    this.taskQueue = [];
    this.agentCapabilities = new Map();
    this.collaborationHistory = [];
    this.performanceMetrics = {
      totalTasks: 0,
      completedTasks: 0,
      failedTasks: 0,
      averageExecutionTime: 0
    };
  }

  /**
   * Initialize the agent orchestrator
   */
  async initialize() {
    try {
      this.logger.info('Initializing Agent Orchestrator...');
      
      // Wait for agent registry to be ready
      await this.waitForAgentRegistry();
      
      // Build agent capabilities index
      await this.buildAgentCapabilitiesIndex();
      
      this.logger.info('Agent Orchestrator initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize Agent Orchestrator:', error);
      throw error;
    }
  }

  /**
   * Wait for agent registry to be ready
   */
  async waitForAgentRegistry() {
    const maxAttempts = 10;
    const attemptDelay = 1000; // 1 second
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const agents = agentRegistry.getAllAgents();
        if (agents.length > 0) {
          this.logger.info(`Agent registry ready with ${agents.length} agents`);
          return;
        }
      } catch (error) {
        this.logger.warn(`Agent registry not ready (attempt ${attempt}/${maxAttempts})`);
      }
      
      if (attempt < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, attemptDelay));
      }
    }
    
    throw new Error('Agent registry not ready after maximum attempts');
  }

  /**
   * Build agent capabilities index
   */
  async buildAgentCapabilitiesIndex() {
    const agents = agentRegistry.getAllAgents();
    
    for (const agent of agents) {
      this.agentCapabilities.set(agent.id, {
        name: agent.name,
        capabilities: agent.capabilities,
        status: agent.status,
        lastActivity: agent.lastActivity
      });
    }
    
    this.logger.info(`Built capabilities index for ${agents.length} agents`);
  }

  /**
   * Generate flowise view using all agents
   * @returns {Promise<Object>} Complete flowise view
   */
  async generateFlowiseView() {
    try {
      this.logger.info('Generating flowise view...');
      
      const workflowId = this.generateWorkflowId();
      const workflow = {
        id: workflowId,
        type: 'flowise-view-generation',
        startTime: new Date().toISOString(),
        status: 'running',
        phases: []
      };
      
      this.activeWorkflows.set(workflowId, workflow);
      
      // Execute workflow phases
      const phases = [
        await this.executePhase('discovery', 'Project Discovery'),
        await this.executePhase('analysis', 'Requirements Analysis'),
        await this.executePhase('design', 'Architecture Design'),
        await this.executePhase('implementation', 'Implementation Strategy'),
        await this.executePhase('validation', 'Quality Validation'),
        await this.executePhase('documentation', 'Documentation Generation')
      ];
      
      // Generate final flowise view
      const flowiseView = {
        id: workflowId,
        timestamp: new Date().toISOString(),
        phases: phases,
        summary: this.generateSummary(phases),
        agents: this.getAgentStatus(),
        metadata: {
          totalAgents: agentRegistry.getAgentCount(),
          totalPhases: phases.length,
          executionTime: this.calculateExecutionTime(workflow.startTime),
          success: phases.every(phase => phase.status === 'completed')
        }
      };
      
      workflow.status = 'completed';
      workflow.endTime = new Date().toISOString();
      workflow.result = flowiseView;
      
      this.activeWorkflows.set(workflowId, workflow);
      
      this.logger.info('Flowise view generated successfully');
      return flowiseView;
      
    } catch (error) {
      this.logger.error('Failed to generate flowise view:', error);
      throw error;
    }
  }

  /**
   * Execute a workflow phase
   * @param {string} phaseId - Phase identifier
   * @param {string} phaseName - Phase name
   * @returns {Promise<Object>} Phase execution result
   */
  async executePhase(phaseId, phaseName) {
    try {
      this.logger.info(`Executing phase: ${phaseName}`);
      
      const phase = {
        id: phaseId,
        name: phaseName,
        startTime: new Date().toISOString(),
        status: 'running',
        tasks: []
      };
      
      // Get agents for this phase
      const agents = this.getAgentsForPhase(phaseId);
      
      // Execute tasks for each agent
      for (const agent of agents) {
        const task = await this.executeAgentTask(agent, phaseId);
        phase.tasks.push(task);
      }
      
      // Validate phase completion
      const phaseValidation = this.validatePhase(phase);
      
      phase.status = phaseValidation.valid ? 'completed' : 'failed';
      phase.endTime = new Date().toISOString();
      phase.validation = phaseValidation;
      
      this.logger.info(`Phase ${phaseName} ${phase.status}`);
      return phase;
      
    } catch (error) {
      this.logger.error(`Failed to execute phase ${phaseName}:`, error);
      throw error;
    }
  }

  /**
   * Execute task on a specific agent
   * @param {Object} agent - Agent information
   * @param {string} phaseId - Phase identifier
   * @returns {Promise<Object>} Task execution result
   */
  async executeAgentTask(agent, phaseId) {
    try {
      const task = {
        agentId: agent.id,
        agentName: agent.name,
        phaseId: phaseId,
        startTime: new Date().toISOString(),
        status: 'running'
      };
      
      // Determine task based on phase
      const taskType = this.getTaskTypeForPhase(phaseId);
      const taskParams = this.getTaskParamsForPhase(phaseId);
      
      // Execute task
      const result = await agentRegistry.executeTask(agent.id, taskType, taskParams);
      
      task.status = 'completed';
      task.endTime = new Date().toISOString();
      task.result = result;
      
      // Update performance metrics
      this.updatePerformanceMetrics(task);
      
      return task;
      
    } catch (error) {
      this.logger.error(`Failed to execute task on agent ${agent.id}:`, error);
      
      return {
        agentId: agent.id,
        agentName: agent.name,
        phaseId: phaseId,
        startTime: new Date().toISOString(),
        endTime: new Date().toISOString(),
        status: 'failed',
        error: error.message
      };
    }
  }

  /**
   * Get agents for a specific phase
   * @param {string} phaseId - Phase identifier
   * @returns {Array} Array of agents for the phase
   */
  getAgentsForPhase(phaseId) {
    const phaseAgentMapping = {
      'discovery': ['domain-expert', 'agent-forge'],
      'analysis': ['domain-expert', 'tech-stack-specialist', 'architecture-guardian'],
      'design': ['architecture-guardian', 'solid-champion', 'tech-stack-specialist'],
      'implementation': ['tech-stack-specialist', 'solid-champion', 'quality-assurance'],
      'validation': ['quality-assurance', 'security-specialist', 'performance-engineer'],
      'documentation': ['documentation-curator', 'quality-assurance']
    };
    
    const agentIds = phaseAgentMapping[phaseId] || [];
    const agents = [];
    
    for (const agentId of agentIds) {
      const agent = agentRegistry.getAgent(agentId);
      if (agent && agent.status === 'healthy') {
        agents.push(agent);
      }
    }
    
    return agents;
  }

  /**
   * Get task type for a phase
   * @param {string} phaseId - Phase identifier
   * @returns {string} Task type
   */
  getTaskTypeForPhase(phaseId) {
    const phaseTaskMapping = {
      'discovery': 'requirements-analysis',
      'analysis': 'domain-modeling',
      'design': 'architecture-design',
      'implementation': 'implementation-strategy',
      'validation': 'quality-validation',
      'documentation': 'documentation-generation'
    };
    
    return phaseTaskMapping[phaseId] || 'general-task';
  }

  /**
   * Get task parameters for a phase
   * @param {string} phaseId - Phase identifier
   * @returns {Object} Task parameters
   */
  getTaskParamsForPhase(phaseId) {
    const baseParams = {
      workflowId: this.generateWorkflowId(),
      timestamp: new Date().toISOString(),
      context: 'flowise-view-generation'
    };
    
    const phaseSpecificParams = {
      'discovery': { ...baseParams, focus: 'business-requirements' },
      'analysis': { ...baseParams, focus: 'domain-analysis' },
      'design': { ...baseParams, focus: 'system-architecture' },
      'implementation': { ...baseParams, focus: 'code-structure' },
      'validation': { ...baseParams, focus: 'quality-assurance' },
      'documentation': { ...baseParams, focus: 'knowledge-management' }
    };
    
    return phaseSpecificParams[phaseId] || baseParams;
  }

  /**
   * Validate phase completion
   * @param {Object} phase - Phase object
   * @returns {Object} Validation result
   */
  validatePhase(phase) {
    const tasks = phase.tasks || [];
    const completedTasks = tasks.filter(task => task.status === 'completed');
    const failedTasks = tasks.filter(task => task.status === 'failed');
    
    return {
      valid: failedTasks.length === 0 && completedTasks.length > 0,
      completedTasks: completedTasks.length,
      failedTasks: failedTasks.length,
      totalTasks: tasks.length,
      successRate: tasks.length > 0 ? (completedTasks.length / tasks.length) * 100 : 0
    };
  }

  /**
   * Generate workflow summary
   * @param {Array} phases - Array of phases
   * @returns {Object} Summary object
   */
  generateSummary(phases) {
    const totalPhases = phases.length;
    const completedPhases = phases.filter(phase => phase.status === 'completed').length;
    const failedPhases = phases.filter(phase => phase.status === 'failed').length;
    
    const totalTasks = phases.reduce((sum, phase) => sum + (phase.tasks?.length || 0), 0);
    const completedTasks = phases.reduce((sum, phase) => 
      sum + (phase.tasks?.filter(task => task.status === 'completed').length || 0), 0);
    
    return {
      totalPhases,
      completedPhases,
      failedPhases,
      totalTasks,
      completedTasks,
      successRate: totalPhases > 0 ? (completedPhases / totalPhases) * 100 : 0,
      taskSuccessRate: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0
    };
  }

  /**
   * Get current agent status
   * @returns {Array} Array of agent status information
   */
  getAgentStatus() {
    return agentRegistry.getAllAgents().map(agent => ({
      id: agent.id,
      name: agent.name,
      status: agent.status,
      capabilities: agent.capabilities,
      lastActivity: agent.lastActivity
    }));
  }

  /**
   * Calculate execution time
   * @param {string} startTime - Start time ISO string
   * @returns {number} Execution time in milliseconds
   */
  calculateExecutionTime(startTime) {
    const start = new Date(startTime).getTime();
    const end = Date.now();
    return end - start;
  }

  /**
   * Generate workflow ID
   * @returns {string} Unique workflow ID
   */
  generateWorkflowId() {
    return `workflow-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Update performance metrics
   * @param {Object} task - Completed task
   */
  updatePerformanceMetrics(task) {
    this.performanceMetrics.totalTasks++;
    
    if (task.status === 'completed') {
      this.performanceMetrics.completedTasks++;
      
      const executionTime = this.calculateExecutionTime(task.startTime);
      const totalTime = this.performanceMetrics.averageExecutionTime * (this.performanceMetrics.completedTasks - 1);
      this.performanceMetrics.averageExecutionTime = (totalTime + executionTime) / this.performanceMetrics.completedTasks;
    } else {
      this.performanceMetrics.failedTasks++;
    }
  }

  /**
   * Get performance metrics
   * @returns {Object} Performance metrics
   */
  getPerformanceMetrics() {
    return { ...this.performanceMetrics };
  }

  /**
   * Get active workflows
   * @returns {Array} Array of active workflows
   */
  getActiveWorkflows() {
    return Array.from(this.activeWorkflows.values());
  }

  /**
   * Get workflow by ID
   * @param {string} workflowId - Workflow identifier
   * @returns {Object|null} Workflow object or null if not found
   */
  getWorkflow(workflowId) {
    return this.activeWorkflows.get(workflowId) || null;
  }

  /**
   * Execute custom task on specific agent
   * @param {string} agentId - Agent identifier
   * @param {string} task - Task to execute
   * @param {Object} params - Task parameters
   * @returns {Promise<Object>} Task execution result
   */
  async executeCustomTask(agentId, task, params = {}) {
    try {
      this.logger.info(`Executing custom task '${task}' on agent ${agentId}`);
      
      const agent = agentRegistry.getAgent(agentId);
      if (!agent) {
        throw new Error(`Agent ${agentId} not found`);
      }
      
      if (agent.status !== 'healthy') {
        throw new Error(`Agent ${agentId} is not healthy`);
      }
      
      const result = await agentRegistry.executeTask(agentId, task, params);
      
      this.logger.info(`Custom task '${task}' completed on agent ${agentId}`);
      return result;
      
    } catch (error) {
      this.logger.error(`Failed to execute custom task on agent ${agentId}:`, error);
      throw error;
    }
  }

  /**
   * Shutdown the orchestrator
   */
  async shutdown() {
    try {
      this.logger.info('Shutting down Agent Orchestrator...');
      
      // Cancel active workflows
      for (const [workflowId, workflow] of this.activeWorkflows) {
        if (workflow.status === 'running') {
          workflow.status = 'cancelled';
          workflow.endTime = new Date().toISOString();
          this.activeWorkflows.set(workflowId, workflow);
        }
      }
      
      this.logger.info('Agent Orchestrator shutdown complete');
    } catch (error) {
      this.logger.error('Failed to shutdown Agent Orchestrator:', error);
      throw error;
    }
  }
}

// Export singleton instance
module.exports = new AgentOrchestrator();