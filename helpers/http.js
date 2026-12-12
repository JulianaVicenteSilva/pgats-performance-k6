import http from 'k6/http';
import { BASE_URL } from '../config/env.js';
import { registrarErroAplicacao } from './metricas.js';

// Camada única de acesso HTTP: monta a URL, os headers (com o token, quando houver)
// e marca cada request com a tag "endpoint", usada nos thresholds e no relatório.

function params(endpoint, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  // "name" agrupa URLs com ids diferentes (/products/1, /products/2...) em uma só linha
  return { headers, tags: { endpoint, name: endpoint } };
}

function enviar(metodo, caminho, corpo, endpoint, token) {
  const body = corpo === undefined ? null : JSON.stringify(corpo);
  const res = http.request(metodo, `${BASE_URL}${caminho}`, body, params(endpoint, token));
  registrarErroAplicacao(res, endpoint);
  return res;
}

export const api = {
  get: (caminho, endpoint, token) => enviar('GET', caminho, undefined, endpoint, token),
  post: (caminho, corpo, endpoint, token) => enviar('POST', caminho, corpo, endpoint, token),
  patch: (caminho, corpo, endpoint, token) => enviar('PATCH', caminho, corpo, endpoint, token),
};

// Lê um campo do JSON da resposta sem quebrar o teste quando a resposta não é JSON (ex.: 503)
export function jsonSeguro(res, campo) {
  try {
    return res.json(campo);
  } catch (e) {
    return undefined;
  }
}
