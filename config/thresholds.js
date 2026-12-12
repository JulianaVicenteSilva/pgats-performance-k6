// Thresholds = critérios de aprovação do teste.
// SLO da API: duração média até 400 ms e no máximo 1% de erros, para TODOS os endpoints.

// Cada request recebe a tag "endpoint" com um destes nomes (veja helpers/http.js)
export const ENDPOINTS = [
  'POST /auth/register',
  'POST /auth/login',
  'GET /auth/me',
  'GET /categories/{id}',
  'GET /products',
  'GET /products/{id}',
  'GET /products/{id}/stock',
  'POST /products',
  'PATCH /products/{id}',
  'GET /search/products',
  'POST /cart/items',
  'GET /cart',
  'POST /orders',
  'GET /orders',
  'GET /orders/{id}',
];

// Um threshold por endpoint: assim o resumo do k6 aponta exatamente qual endpoint quebrou o SLO
const porEndpoint = {};
for (const endpoint of ENDPOINTS) {
  porEndpoint[`http_req_duration{endpoint:${endpoint}}`] = ['avg<400'];
  porEndpoint[`http_req_failed{endpoint:${endpoint}}`] = ['rate<0.01'];
}

export const thresholds = {
  // SLO global
  http_req_duration: ['avg<400', 'p(95)<1000'],
  http_req_failed: ['rate<0.01'],
  checks: ['rate>0.95'],

  // Métricas customizadas (helpers/metricas.js)
  erros_aplicacao: ['rate<0.01'],
  tempo_busca_produtos: ['avg<400'],
  tempo_listagem_produtos: ['avg<400'],
  tempo_criacao_pedido: ['avg<400'],
  tempo_listagem_pedidos: ['avg<400'],

  // SLO por endpoint
  ...porEndpoint,
};
