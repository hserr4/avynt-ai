const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'AVYNT Orchestrator API',
      version: '1.0.0',
      description: 'Backend central de integração e controle da plataforma AVYNT AI',
      contact: {
        name: 'AVYNT AI Team',
        email: 'support@avynt.ai'
      }
    },
    servers: [
      {
        url: 'http://avynt-orchestrator:3000',
        description: 'Servidor de desenvolvimento (Coolify)'
      },
      {
        url: 'http://localhost:3000',
        description: 'Servidor local'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Token JWT obtido via /api/v1/auth/login'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            email: { type: 'string', example: 'usuario@empresa.com' },
            name: { type: 'string', example: 'João Silva' },
            role: { type: 'string', enum: ['user', 'admin'], example: 'user' },
            created_at: { type: 'string', format: 'date-time' }
          }
        },
        Task: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            user_id: { type: 'integer', example: 1 },
            title: { type: 'string', example: 'Criar planilha financeira' },
            description: { type: 'string', example: 'Planilha com receitas e despesas' },
            status: { type: 'string', enum: ['pending', 'queued', 'running', 'waiting_approval', 'completed', 'failed', 'cancelled'], example: 'pending' },
            agent: { type: 'string', example: 'openhands' },
            result: { type: 'string', nullable: true },
            artifact_url: { type: 'string', nullable: true },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' }
          }
        },
        Agent: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'openhands' },
            name: { type: 'string', example: 'OpenHands' },
            type: { type: 'string', example: 'execution_engine' },
            status: { type: 'string', example: 'available' },
            description: { type: 'string', example: 'Execução técnica em workspace isolado' }
          }
        },
        Approval: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            task_id: { type: 'integer', example: 1 },
            action: { type: 'string', example: 'publish_application' },
            status: { type: 'string', enum: ['pending', 'approved', 'rejected'], example: 'pending' },
            approver_id: { type: 'integer', nullable: true },
            decided_at: { type: 'string', format: 'date-time', nullable: true },
            created_at: { type: 'string', format: 'date-time' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string', example: 'Mensagem de erro' },
            detail: { type: 'string', nullable: true }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ]
  },
  apis: ['./apps/orchestrator-api/src/index.js']
};

module.exports = swaggerOptions;
