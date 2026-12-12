import { SharedArray } from 'k6/data';

// Data Driven Test: a massa de buscas é lida UMA vez do arquivo externo e compartilhada
// entre todos os VUs (SharedArray evita uma cópia do arquivo na memória de cada VU).
export const buscas = new SharedArray('buscas de produtos', function () {
  return JSON.parse(open('../data/buscas.json'));
});

export function buscaAleatoria() {
  return buscas[Math.floor(Math.random() * buscas.length)];
}
