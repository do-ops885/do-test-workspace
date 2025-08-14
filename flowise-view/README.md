# Flowise View

A comprehensive flowise view system for managing and orchestrating AI agents in development workspace projects. This system provides a unified interface for agent collaboration, task execution, and workflow management.

## Features

- **Agent Registry**: Dynamic agent discovery and management
- **Agent Orchestration**: Coordinated agent workflows and task execution
- **Flowise View Generation**: Complete system view through agent collaboration
- **RESTful API**: Comprehensive API for agent management and interaction
- **Real-time Monitoring**: Performance metrics and health monitoring
- **Extensible Architecture**: SOLID principles with clean architecture
- **Security First**: Authentication, authorization, and security best practices
- **Comprehensive Documentation**: API documentation and user guides

## Quick Start

### Prerequisites

- Node.js 16.0.0 or higher
- npm or yarn package manager
- MongoDB (if using database features)
- Redis (if using caching features)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd flowise-view
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Access the application**
   - API: http://localhost:3000
   - Health Check: http://localhost:3000/health
   - API Documentation: http://localhost:3000/api/docs (if enabled)

## API Endpoints

### Core Endpoints

#### Health Check
```bash
GET /health
```

#### Generate Flowise View
```bash
GET /api/flowise/view
```

#### Get All Agents
```bash
GET /api/flowise/agents
```

#### Get Specific Agent
```bash
GET /api/flowise/agents/:id
```

#### Execute Agent Task
```bash
POST /api/flowise/agents/:id/execute
Content-Type: application/json

{
  "task": "task-name",
  "params": {
    "key": "value"
  }
}
```

#### Get Workflows
```bash
GET /api/flowise/workflows
```

#### Get Specific Workflow
```bash
GET /api/flowise/workflows/:id
```

#### Get Metrics
```bash
GET /api/flowise/metrics
```

#### Agent Collaboration
```bash
POST /api/flowise/collaborate
Content-Type: application/json

{
  "agents": ["agent-id-1", "agent-id-2"],
  "task": "collaborative-task",
  "context": {
    "key": "value"
  }
}
```

#### Get Capabilities
```bash
GET /api/flowise/capabilities
```

## Agent System

### Available Agents

1. **Agent Forge** - Enterprise-grade AI agent forge using SPARC methodology
2. **Domain Expert** - Business domain knowledge and rules enforcement
3. **Tech Stack Specialist** - Technology-specific implementation expertise
4. **Architecture Guardian** - Architectural integrity and pattern enforcement
5. **SOLID Champion** - Code structure principles and best practices
6. **Quality Assurance Engineer** - Testing strategies and validation
7. **DevOps Orchestrator** - Deployment and infrastructure management
8. **Security Specialist** - Security patterns and compliance
9. **Performance Engineer** - Optimization and monitoring
10. **Documentation Curator** - Technical writing and knowledge management

### Agent Capabilities

Each agent has specific capabilities and can execute tasks within their domain:

- **Domain Expert**: requirements-analysis, domain-modeling, business-rule-validation
- **Tech Stack Specialist**: technology-evaluation, implementation-guidance, performance-optimization
- **Architecture Guardian**: architecture-design, pattern-enforcement, integration-design
- **SOLID Champion**: code-structure, design-patterns, quality-validation
- **Quality Assurance Engineer**: testing-strategies, validation, quality-metrics
- **DevOps Orchestrator**: deployment, infrastructure, monitoring
- **Security Specialist**: security-assessment, compliance, vulnerability-testing
- **Performance Engineer**: performance-testing, optimization, monitoring
- **Documentation Curator**: documentation, knowledge-management, content-strategy

## Configuration

### Environment Variables

Key environment variables that can be configured:

```env
# Server Configuration
PORT=3000
NODE_ENV=development
LOG_LEVEL=info

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=24h

# API Keys
API_KEYS=your-api-key-1,your-api-key-2

# Agent Configuration
AGENT_TIMEOUT=30000
AGENT_MAX_RETRIES=3
AGENT_HEALTH_CHECK_INTERVAL=60000

# Feature Flags
FEATURE_AUTHENTICATION=true
FEATURE_RATE_LIMITING=true
FEATURE_MONITORING=true
```

### Configuration Files

- `src/core/agent-registry.js` - Agent discovery and management
- `src/core/agent-orchestrator.js` - Agent coordination and workflows
- `src/middleware/` - Authentication, validation, and error handling
- `src/routes/` - API route definitions
- `src/agents/` - Individual agent implementations

## Development

### Project Structure

```
flowise-view/
├── src/
│   ├── core/                 # Core system components
│   │   ├── agent-registry.js
│   │   ├── agent-orchestrator.js
│   │   └── flowise-engine.js
│   ├── agents/               # Agent implementations
│   │   ├── base-agent.js
│   │   ├── domain-expert.js
│   │   ├── tech-stack-specialist.js
│   │   └── ...
│   ├── routes/               # API routes
│   │   ├── flowise-routes.js
│   │   ├── agent-routes.js
│   │   └── health-routes.js
│   ├── middleware/           # Express middleware
│   │   ├── auth-middleware.js
│   │   ├── validation-middleware.js
│   │   └── error-handler.js
│   ├── utils/                # Utility functions
│   ├── monitoring/           # Monitoring and metrics
│   └── index.js              # Main application file
├── tests/                    # Test files
├── docs/                     # Documentation
├── logs/                     # Log files
├── scripts/                  # Utility scripts
├── package.json
├── .env.example
└── README.md
```

### Scripts

```bash
# Development
npm run dev          # Start development server
npm run start        # Start production server

# Testing
npm test             # Run all tests
npm run test:watch   # Run tests in watch mode
npm run test:coverage # Run tests with coverage

# Code Quality
npm run lint         # Run ESLint
npm run lint:fix     # Fix ESLint issues

# Documentation
npm run docs         # Generate API documentation

# Build
npm run build        # Run lint and tests
```

### Adding New Agents

To add a new agent to the system:

1. **Create agent file** in `src/agents/`:
   ```javascript
   const BaseAgent = require('./base-agent');

   class NewAgent extends BaseAgent {
     static getConfig() {
       return {
         id: 'new-agent',
         name: 'New Agent',
         description: 'Description of the new agent',
         capabilities: ['capability-1', 'capability-2']
       };
     }

     async onInitialize() {
       // Agent initialization logic
     }

     async onExecuteTask(task, params) {
       // Task execution logic
       return this.createResponse(true, result, 'Task completed');
     }

     async onShutdown() {
       // Agent shutdown logic
     }
   }

   module.exports = NewAgent;
   ```

2. **Agent will be automatically discovered** by the Agent Registry

3. **Test the agent** by calling its capabilities through the API

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Run specific test file
npm test -- --grep "Agent Registry"

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

### Test Structure

```
tests/
├── unit/                    # Unit tests
│   ├── agents/
│   ├── core/
│   └── utils/
├── integration/             # Integration tests
│   ├── api/
│   └── workflows/
├── e2e/                     # End-to-end tests
│   ├── api/
│   └── agent-collaboration/
└── performance/             # Performance tests
    ├── load/
    └── stress/
```

## Deployment

### Docker Deployment

1. **Build Docker image**
   ```bash
   docker build -t flowise-view .
   ```

2. **Run with Docker Compose**
   ```bash
   docker-compose up -d
   ```

### Production Deployment

1. **Environment Setup**
   ```bash
   export NODE_ENV=production
   export JWT_SECRET=your-production-secret
   export PORT=8080
   ```

2. **Install dependencies**
   ```bash
   npm install --production
   ```

3. **Start the application**
   ```bash
   npm start
   ```

### PM2 Deployment

1. **Install PM2**
   ```bash
   npm install -g pm2
   ```

2. **Start with PM2**
   ```bash
   pm2 start src/index.js --name flowise-view
   ```

3. **Configure PM2**
   ```bash
   pm2 startup
   pm2 save
   ```

## Monitoring

### Health Checks

The application provides comprehensive health checks:

```bash
GET /health
```

Response:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-01-01T00:00:00.000Z",
    "service": "flowise-view-api",
    "version": "1.0.0",
    "uptime": 3600,
    "memory": {
      "rss": 134217728,
      "heapTotal": 8388608,
      "heapUsed": 4194304
    },
    "agents": {
      "total": 10,
      "healthy": 10,
      "unhealthy": 0,
      "unknown": 0
    }
  }
}
```

### Metrics

Performance and operational metrics are available at:

```bash
GET /api/flowise/metrics
```

### Logging

Logs are written to both files and console:

- `logs/combined.log` - All logs
- `logs/error.log` - Error logs only
- `logs/agent-registry.log` - Agent registry logs
- `logs/agent-orchestrator.log` - Agent orchestrator logs

## Security

### Authentication

The API supports multiple authentication methods:

1. **JWT Authentication**
   ```bash
   POST /api/auth/login
   Content-Type: application/json

   {
     "email": "user@example.com",
     "password": "password"
   }
   ```

2. **API Key Authentication**
   ```bash
   GET /api/flowise/agents
   X-API-Key: your-api-key
   ```

### Authorization

Role-based access control with permissions:

- **Admin**: Full system access
- **User**: Limited access to specific features
- **Agent**: Agent-specific access

### Security Features

- JWT token authentication
- API key authentication
- Role-based access control
- Request rate limiting
- Input validation and sanitization
- Security headers (Helmet.js)
- CORS configuration
- Request logging and monitoring

## Contributing

### Development Workflow

1. **Fork the repository**
2. **Create feature branch**
   ```bash
   git checkout -b feature/new-feature
   ```
3. **Make changes and add tests**
4. **Run tests and linting**
   ```bash
   npm run build
   ```
5. **Commit changes**
   ```bash
   git commit -m "Add new feature"
   ```
6. **Push to branch**
   ```bash
   git push origin feature/new-feature
   ```
7. **Create Pull Request**

### Code Style

- Use ESLint configuration
- Follow JavaScript Standard Style
- Write meaningful commit messages
- Add JSDoc comments for public methods
- Write comprehensive tests

### Pull Request Process

1. **Update documentation** if needed
2. **Add tests** for new functionality
3. **Ensure all tests pass**
4. **Update README** if applicable
5. **Request review** from maintainers

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:

- **Documentation**: Check the `/docs` directory
- **Issues**: Create an issue on GitHub
- **Discussions**: Join GitHub discussions
- **Email**: support@example.com

## Changelog

### Version 1.0.0
- Initial release
- Agent registry and orchestration system
- RESTful API for agent management
- Flowise view generation
- Comprehensive monitoring and metrics
- Security and authentication features
- Extensible agent architecture

---

**Flowise View** - Empowering AI agent collaboration and orchestration in development workspace projects.