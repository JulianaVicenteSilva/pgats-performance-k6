import { check } from 'k6';
import { api, jsonSeguro } from '../helpers/http.js';

export function adicionarItem(productId, quantity, token) {
  const res = api.post('/cart/items', { productId, quantity }, 'POST /cart/items', token);
  check(res, {
    'carrinho: item adicionado (201)': (r) => r.status === 201,
  });
  return res;
}

export function consultarCarrinho(token) {
  const res = api.get('/cart', 'GET /cart', token);
  check(res, {
    'carrinho: status 200': (r) => r.status === 200,
    'carrinho: possui itens': (r) => (jsonSeguro(r, 'items') || []).length > 0,
  });
  return res;
}
