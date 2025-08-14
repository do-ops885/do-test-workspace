const express = require('express');
const winston = require('winston');
const agentOrchestrator = require('../core/agent-orchestrator');
const agentRegistry = require('../core/agent-registry');
const { validateRequest } = require('../middleware/validation-middleware');
const { authenticate } = require('../middleware/auth-middleware');

const router = express.Router();
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/flowise-routes.log' }),
    new winston.transports.Console()
  ]
});

/**
 * @route GET /api/flowise/view
 * @desc Generate complete flowise view
 * @access Public
 */
router.get('/view', async (req, res) => {
  try {
    logger.info('Generating flowise view request received');
    
    const startTime = Date.now();
    const flowiseView = await agentOrchestrator.generateFlowiseView();
    const executionTime = Date.now() - startTime;
    
    logger.info(`Flowise view generated successfully in ${executionTime}ms`);
    
    res.status(200).json({
      success: true,
      data: flowiseView,
      metadata: {
        executionTime,
        timestamp: new Date().toISOString(),
        request_id: req.headers['x-request-id'] || 'unknown'
      }
    });
    
  } catch (error) {
    logger.error('Error generating flowise view:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate flowise view',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @route GET /api/flowise/agents
 * @desc Get all available agents
 * @access Public
 */
router.get('/agents', async (req, res) => {
  try {
    logger.info('Get agents request received');
    
    const agents = agentRegistry.getAllAgents();
    
    res.status(200).json({
      success: true,
      data: agents,
      metadata: {
        count: agents.length,
        timestamp: new Date().toISOString()
      }
    });
    
  } catch (error) {
    logger.error('Error getting agents:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get agents',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @route GET /api/flowise/agents/:id
 * @desc Get specific agent by ID
 * @access Public
 */
router.get('/agents/:id', async (req, res) => {
  try {
    const { id } = req.params;
    logger.info(`Get agent request received for agent: ${id}`);
    
    const agent = agentRegistry.getAgent(id);
    
    if (!agent) {
      return res.status(404).json({
        success: false,
        error: 'Agent not found',
        message: `Agent with ID '${id}' not found`,
        timestamp: new Date().toISOString()
      });
    }
    
    res.status(200).json({
      success: true,
      data: agent,
      metadata: {
        timestamp: new Date().toISOString()
      }
    });
    
  } catch (error) {
    logger.error('Error getting agent:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get agent',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @route POST /api/flowise/agents/:id/execute
 * @desc Execute task on specific agent
 * @access Public
 */
router.post('/agents/:id/execute', async (req, res) => {
  try {
    const { id } = req.params;
    const { task, params = {} } = req.body;
    
    logger.info(`Execute task request received for agent: ${id}, task: ${task}`);
    
    if (!task) {
      return res.status(400).json({
        success: false,
        error: 'Task is required',
        message: 'Task parameter is required',
        timestamp: new Date().toISOString()
      });
    }
    
    const result = await agentOrchestrator.executeCustomTask(id, task, params);
    
    res.status(200).json({
      success: true,
      data: result,
      metadata: {
        agentId: id,
        task,
        timestamp: new Date().toISOString()
      }
    });
    
  } catch (error) {
    logger.error('Error executing agent task:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to execute agent task',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @route GET /api/flowise/workflows
 * @desc Get all active workflows
 * @access Public
 */
router.get('/workflows', async (req, res) => {
  try {
    logger.info('Get workflows request received');
    
    const workflows = agentOrchestrator.getActiveWorkflows();
    
    res.status(200).json({
      success: true,
      data: workflows,
      metadata: {
        count: workflows.length,
        timestamp: new Date().toISOString()
      }
    });
    
  } catch (error) {
    logger.error('Error getting workflows:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get workflows',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @route GET /api/flowise/workflows/:id
 * @desc Get specific workflow by ID
 * @access Public
 */
router.get('/workflows/:id', async (req, res) => {
  try {
    const { id } = req.params;
    logger.info(`Get workflow request received for workflow: ${id}`);
    
    const workflow = agentOrchestrator.getWorkflow(id);
    
    if (!workflow) {
      return res.status(404).json({
        success: false,
        error: 'Workflow not found',
        message: `Workflow with ID '${id}' not found`,
        timestamp: new Date().toISOString()
      });
    }
    
    res.status(200).json({
      success: true,
      data: workflow,
      metadata: {
        timestamp: new Date().toISOString()
      }
    });
    
  } catch (error) {
    logger.error('Error getting workflow:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get workflow',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @route GET /api/flowise/metrics
 * @desc Get performance metrics
 * @access Public
 */
router.get('/metrics', async (req, res) => {
  try {
    logger.info('Get metrics request received');
    
    const metrics = agentOrchestrator.getPerformanceMetrics();
    const health = agentRegistry.getHealthStatus();
    
    res.status(200).json({
      success: true,
      data: {
        performance: metrics,
        health,
        system: {
          uptime: process.uptime(),
          memory: process.memoryUsage(),
            timestamp: new Date().toISOString()
        }
      }
    });
    
  } catch (error) {
    logger.error('Error getting metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get metrics',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @route GET /api/flowise/health
 * @desc Health check endpoint
 * @access Public
 */
router.get('/health', async (req, res) => {
  try {
    logger.info('Health check request received');
    
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'flowise-view-api',
      version: process.env.npm_package_version || '1.0.0',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      agents: agentRegistry.getHealthStatus(),
      orchestrator: {
        activeWorkflows: agentOrchestrator.getActiveWorkflows().length,
        performance: agentOrchestrator.getPerformanceMetrics()
      }
    };
    
    res.status(200).json({
      success: true,
      data: health
    });
    
  } catch (error) {
    logger.error('Error in health check:', error);
    res.status(500).json({
      success: false,
      error: 'Health check failed',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @route POST /api/flowise/collaborate
 * @desc Initiate agent collaboration
 * @access Public
 */
router.post('/collaborate', async (req, res) => {
  try {
    const { agents, task, context = {} } = req.body;
    
    logger.info('Collaboration request received', { agents, task });
    
    if (!agents || !Array.isArray(agents) || agents.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Agents are required',
        message: 'Agents parameter must be a non-empty array',
        timestamp: new Date().toISOString()
      });
    }
    
    if (!task) {
      return res.status(400).json({
        success: false,
        error: 'Task is required',
        message: 'Task parameter is required',
        timestamp: new Date().toISOString()
      });
    }
    
    // Validate agents exist and are healthy
    const validAgents = [];
    for (const agentId of agents) {
      const agent = agentRegistry.getAgent(agentId);
      if (!agent) {
        return res.status(404).json({
          success: false,
          error: 'Agent not found',
          message: `Agent with ID '${agentId}' not found`,
          timestamp: new Date().toISOString()
        });
      }
      
      if (agent.status !== 'healthy') {
        return res.status(400).json({
          success: false,
          error: 'Agent not healthy',
          message: `Agent with ID '${agentId}' is not healthy`,
          timestamp: new Date().toISOString()
        });
      }
      
      validAgents.push(agent);
    }
    
    // Execute collaboration
    const collaborationResults = [];
    for (const agent of validAgents) {
      try {
        const result = await agentOrchestrator.executeCustomTask(
          agent.id, 
          task, 
          { ...context, collaboration: true }
        );
        collaborationResults.push({
          agentId: agent.id,
          agentName: agent.name,
          success: true,
          result
        });
      } catch (error) {
        collaborationResults.push({
          agentId: agent.id,
          agentName: agent.name,
          success: false,
          error: error.message
        });
      }
    }
    
    const successfulResults = collaborationResults.filter(r => r.success);
    const failedResults = collaborationResults.filter(r => !r.success);
    
    res.status(200).json({
      success: true,
      data: {
        collaborationResults,
        summary: {
          totalAgents: validAgents.length,
          successfulAgents: successfulResults.length,
          failedAgents: failedResults.length,
          successRate: validAgents.length > 0 ? (successfulResults.length / validAgents.length) * 100 : 0
        }
      },
      metadata: {
        task,
        timestamp: new Date().toISOString()
      }
    });
    
  } catch (error) {
    logger.error('Error in collaboration:', error);
    res.status(500).json({
      success: false,
      error: 'Collaboration failed',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @route GET /api/flowise/capabilities
 * @desc Get all available capabilities across agents
 * @access Public
 */
router.get('/capabilities', async (req, res) => {
  try {
    logger.info('Get capabilities request received');
    
    const agents = agentRegistry.getAllAgents();
    const capabilities = new Map();
    
    for (const agent of agents) {
      for (const capability of agent.capabilities) {
        if (!capabilities.has(capability)) {
          capabilities.set(capability, []);
        }
        capabilities.get(capability).push({
          agentId: agent.id,
          agentName: agent.name,
          status: agent.status
        });
      }
    }
    
    const capabilitiesArray = Array.from(capabilities.entries()).map(([capability, agents]) => ({
      capability,
      agents,
      count: agents.length
    }));
    
    res.status(200).json({
      success: true,
      data: {
        capabilities: capabilitiesArray,
        summary: {
          totalCapabilities: capabilitiesArray.length,
          totalAgentCapabilities: agents.reduce((sum, agent) => sum + agent.capabilities.length, 0)
        }
      },
      metadata: {
        timestamp: new Date().toISOString()
      }
    });
    
  } catch (error) {
    logger.error('Error getting capabilities:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get capabilities',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

module.exports = router;