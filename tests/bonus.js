// Teste do BÔNUS: aplica carga em UM endpoint por vez para provar que ele quebra o SLO
// (duração média > 400 ms e/ou mais de 1% de erros de aplicação).
// Escolha o endpoint com a variável de ambiente ENDPOINT:
//   products  -> GET /products          (lentidão)
//   search    -> GET /search/products   (lentidão)
//   orders    -> GET /orders            (erros 503)
//   checkout  -> POST /orders           (erros 503)
// Exemplo: k6 run -e ENDPOINT=search tests/bonus.js

import { check, fail } from 'k6';
import http from 'k6/http';
import { BASE_URL } from '../config/env.js';
import { gerarUsuario, numeroEntre } from '../helpers/geradorDados.js';
import { api } from '../helpers/http.js';
import { cadastrarUsuario, login } from '../services/authService.js';

const ENDPOINT = (__ENV.ENDPOINT || 'products').toLowerCase();
const TAXA = Number(__ENV.TAXA || 70); // iterações por segundo no platô

const alvos = {
  products: { tag: 'GET /products', autenticado: false },
  search: { tag: 'GET /search/products', autenticado: false },
  orders: { tag: 'GET /orders', autenticado: true },
  checkout: { tag: 'POST /orders', autenticado: true },
};
const alvo = alvos[ENDPOINT];
if (!alvo) {
  throw new Error(`ENDPOINT inválido: "${ENDPOINT}". Use products, search, orders ou checkout.`);
}

const MAX_VUS = 150;

export const options = {
  scenarios: {
    bonus_modelo_aberto: {
      executor: 'ramping-arrival-rate',
      exec: 'bonus',
      startRate: 10,
      timeUnit: '1s',
      preAllocatedVUs: 100,
      maxVUs: MAX_VUS,
      stages: [
        { duration: '20s', target: TAXA }, // ramp-up
        { duration: '30s', target: TAXA }, // platô
        { duration: '20s', target: 0 }, // ramp-down
      ],
    },
  },
  thresholds: {
    // SLO aplicado só ao endpoint investigado
    [`http_req_duration{endpoint:${alvo.tag}}`]: ['avg<400'],
    [`http_req_failed{endpoint:${alvo.tag}}`]: ['rate<0.01'],
    [`erros_aplicacao{endpoint:${alvo.tag}}`]: ['rate<0.01'],
  },
};

// Para os endpoints autenticados, o setup cria um usuário (e um token) por VU,
// assim cada VU tem o próprio carrinho e nenhum erro é causado pelo próprio teste.
export function setup() {
  if (http.get(`${BASE_URL}/status`).status !== 200) fail(`API fora do ar em ${BASE_URL}`);
  if (!alvo.autenticado) return { tokens: [] };

  const tokens = [];
  for (let i = 0; i < MAX_VUS; i++) {
    const usuario = gerarUsuario();
    cadastrarUsuario(usuario);
    tokens.push(login(usuario.email, usuario.password));
  }
  return { tokens };
}

export function bonus(dados) {
  const token = dados.tokens[(__VU - 1) % (dados.tokens.length || 1)];
  let res;

  if (ENDPOINT === 'products') {
    res = api.get(`/products?page=${numeroEntre(1, 50)}&limit=20`, alvo.tag);
  } else if (ENDPOINT === 'search') {
    res = api.get('/search/products?q=notebook&page=1&limit=20', alvo.tag);
  } else if (ENDPOINT === 'orders') {
    res = api.get('/orders', alvo.tag, token);
  } else {
    // Request válida: coloca 1 item no carrinho e fecha o pedido
    api.post('/cart/items', { productId: numeroEntre(1, 5000), quantity: 1 }, 'POST /cart/items', token);
    res = api.post('/orders', undefined, alvo.tag, token);
  }

  check(res, {
    [`${alvo.tag}: status 2xx`]: (r) => r.status >= 200 && r.status < 300,
    [`${alvo.tag}: sem erro 5xx`]: (r) => r.status < 500,
  });
}
