// Variáveis de ambiente: tudo que muda entre execuções vem de __ENV,
// com um valor padrão para que o teste rode sem nenhuma configuração extra.
// Exemplo: k6 run -e BASE_URL=http://localhost:3000 -e PERFIL=smoke tests/ecommerce.js

export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

// Credenciais do usuário administrador usado na função setup()
export const ADMIN_EMAIL = __ENV.ADMIN_EMAIL || 'admin@ecommerce.local';
export const ADMIN_PASSWORD = __ENV.ADMIN_PASSWORD || '123456';

// Perfil de carga: "smoke" (rápido, só para validar o script) ou "carga" (padrão)
export const PERFIL = (__ENV.PERFIL || 'carga').toLowerCase();

// Think time (em segundos) entre as ações do usuário
export const THINK_TIME_MIN = Number(__ENV.THINK_TIME_MIN || 0.5);
export const THINK_TIME_MAX = Number(__ENV.THINK_TIME_MAX || 1.5);
