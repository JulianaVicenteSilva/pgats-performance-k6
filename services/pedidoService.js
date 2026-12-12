import { check } from 'k6';
import { api, jsonSeguro } from '../helpers/http.js';
import { tempoCriacaoPedido, tempoListagemPedidos, pedidosCriados } from '../helpers/metricas.js';

export function criarPedido(token) {
  const res = api.post('/orders', undefined, 'POST /orders', token);
  tempoCriacaoPedido.add(res.timings.duration);
  const ok = check(res, {
    'pedido: status 201': (r) => r.status === 201,
    'pedido: criado como PENDING': (r) => jsonSeguro(r, 'status') === 'PENDING',
  });
  if (ok) pedidosCriados.add(1);
  return res;
}

export function listarPedidos(token) {
  const res = api.get('/orders', 'GET /orders', token);
  tempoListagemPedidos.add(res.timings.duration);
  check(res, {
    'pedidos: status 200': (r) => r.status === 200,
    'pedidos: retorna lista': (r) => Array.isArray(jsonSeguro(r, 'items')),
  });
  return res;
}

export function consultarPedido(id, token) {
  const res = api.get(`/orders/${id}`, 'GET /orders/{id}', token);
  check(res, { 'pedido: consulta 200': (r) => r.status === 200 });
  return res;
}
