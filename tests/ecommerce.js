// Teste de carga principal da E-commerce Performance Lab API
// Como rodar: veja o README (seção "Passo a passo para executar")

import { check, fail } from 'k6';
import http from 'k6/http';
import { BASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD } from '../config/env.js';
import { scenarios } from '../config/scenarios.js';
import { thresholds } from '../config/thresholds.js';
import { login } from '../services/authService.js';
import { jornadaCompra } from '../scenarios/compraModeloFechado.js';
import { navegacaoCatalogo } from '../scenarios/catalogoModeloAberto.js';
import { cadastroProdutos } from '../scenarios/adminCadastroProdutos.js';

export const options = { scenarios, thresholds };

// setup(): roda UMA única vez, antes de os usuários virtuais começarem.
// 1) confere se a API está no ar; 2) faz login do administrador; 3) carrega as categorias.
// O objeto retornado chega como parâmetro ("dados") nas funções dos cenários.
export function setup() {
  const status = http.get(`${BASE_URL}/status`, { tags: { name: 'setup' } });
  if (status.status !== 200) {
    fail(`API fora do ar em ${BASE_URL} (status ${status.status}). Rode "npm start" em outro terminal.`);
  }

  const adminToken = login(ADMIN_EMAIL, ADMIN_PASSWORD);
  if (!adminToken) fail('Não foi possível fazer login do administrador no setup().');

  const categorias = http.get(`${BASE_URL}/categories`, { tags: { name: 'setup' } });
  check(categorias, { 'setup: categorias carregadas': (r) => r.status === 200 });
  const categoryIds = (categorias.json('items') || []).map((c) => c.id);

  return { adminToken, categoryIds };
}

// Funções de cada cenário (ligadas pela propriedade "exec" em config/scenarios.js)
export function compraModeloFechado() {
  jornadaCompra();
}

export function catalogoModeloAberto(dados) {
  navegacaoCatalogo(dados);
}

export function adminCadastroProdutos(dados) {
  cadastroProdutos(dados);
}
