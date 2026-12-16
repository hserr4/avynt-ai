module.exports = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'AVYNT Orchestrator API',
      version: '1.0.0',
      description: 'API do orquestrador multiagente AVYNT AI',
    },
    servers: [
      { url: '/', description: 'This proxy instance' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/index.js'],
};
