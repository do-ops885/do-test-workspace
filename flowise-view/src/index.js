const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const dotenv = require('dotenv');
const winston = require('winston');
const agentRegistry = require('./core/agent-registry');
const agentOrchestrator = require('./core/agent-orchestrator');
const flowiseRoutes = require('./routes/flowise-routes');
const { errorHandler } = require('./middleware/error-handler');

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Configure Winston logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'flowise-view' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString()
  });
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'flowise-view',
    version: process.env.npm_package_version || '1.0.0'
  });
});

// API Routes
app.use('/api/flowise', flowiseRoutes);

// Agent registry endpoint
app.get('/api/agents', (req, res) => {
  try {
    const agents = agentRegistry.getAllAgents();
    res.status(200).json({
      success: true,
      data: agents,
      count: agents.length
    });
  } catch (error) {
    logger.error('Error fetching agents:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch agents'
    });
  }
});

// Agent details endpoint
app.get('/api/agents/:id', (req, res) => {
  try {
    const agent = agentRegistry.getAgent(req.params.id);
    if (!agent) {
      return res.status(404).json({
        success: false,
        error: 'Agent not found'
      });
    }
    res.status(200).json({
      success: true,
      data: agent
    });
  } catch (error) {
    logger.error('Error fetching agent:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch agent'
    });
  }
});

// Flowise view endpoint
app.get('/api/flowise/view', async (req, res) => {
  try {
    const flowiseView = await agentOrchestrator.generateFlowiseView();
    res.status(200).json({
      success: true,
      data: flowiseView
    });
  } catch (error) {
    logger.error('Error generating flowise view:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate flowise view'
    });
  }
});

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
});

// Start server
app.listen(PORT, () => {
  logger.info(`Flowise View server running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  logger.info(`Agent Registry initialized with ${agentRegistry.getAgentCount()} agents`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

module.exports = app;