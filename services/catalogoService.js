import { check } from 'k6';
import { api, jsonSeguro } from '../helpers/http.js';
import {
  tempoBuscaProdutos,
  tempoListagemProdutos,
  produtosCadastrados,
} from '../helpers/metricas.js';

function query(parametros) {
  return Object.keys(parametros)
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(parametros[k])}`)
    .join('&');
}

export function listarCategorias() {
  const res = api.get('/categories', 'GET /categories');
  check(res, { 'categorias: status 200': (r) => r.status === 200 });
  return res;
}

export function consultarCategoria(id) {
  const res = api.get(`/categories/${id}`, 'GET /categories/{id}');
  check(res, { 'categoria: status 200': (r) => r.status === 200 });
  return res;
}

export function listarProdutos(filtros = {}) {
  const res = api.get(`/products?${query(filtros)}`, 'GET /products');
  tempoListagemProdutos.add(res.timings.duration);
  check(res, {
    'produtos: status 200': (r) => r.status === 200,
    'produtos: retorna lista paginada': (r) => Array.isArray(jsonSeguro(r, 'items')),
  });
  return res;
}

export function buscarProdutos(filtros) {
  const res = api.get(`/search/products?${query(filtros)}`, 'GET /search/products');
  tempoBuscaProdutos.add(res.timings.duration);
  check(res, {
    'busca: status 200': (r) => r.status === 200,
    'busca: retorna lista': (r) => Array.isArray(jsonSeguro(r, 'items')),
  });
  return res;
}

export function consultarProduto(id) {
  const res = api.get(`/products/${id}`, 'GET /products/{id}');
  check(res, { 'produto: status 200': (r) => r.status === 200 });
  return res;
}

export function consultarEstoque(id) {
  const res = api.get(`/products/${id}/stock`, 'GET /products/{id}/stock');
  check(res, {
    'estoque: status 200': (r) => r.status === 200,
    'estoque: valor numérico': (r) => typeof jsonSeguro(r, 'stock') === 'number',
  });
  return res;
}

export function cadastrarProduto(produto, token) {
  const res = api.post('/products', produto, 'POST /products', token);
  const ok = check(res, {
    'cadastro produto: status 201': (r) => r.status === 201,
    'cadastro produto: nome salvo': (r) => jsonSeguro(r, 'name') === produto.name,
  });
  if (ok) produtosCadastrados.add(1);
  return res;
}

export function atualizarProduto(id, dados, token) {
  const res = api.patch(`/products/${id}`, dados, 'PATCH /products/{id}', token);
  check(res, { 'atualizar produto: status 200': (r) => r.status === 200 });
  return res;
}
