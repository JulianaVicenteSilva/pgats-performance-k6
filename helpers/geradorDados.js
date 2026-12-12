import { randomBytes } from 'k6/crypto';
import exec from 'k6/execution';

// Geração dinâmica de dados que NÃO podem se repetir (o e-mail é chave única na API).
// O identificador junta: horário da execução + id global da iteração (único entre todos os VUs
// e cenários) + bytes aleatórios. Assim, nem duas execuções diferentes geram o mesmo e-mail.

function hexAleatorio(tamanho) {
  const bytes = new Uint8Array(randomBytes(tamanho));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

let contadorSetup = 0;

export function identificadorUnico() {
  let iteracao;
  try {
    iteracao = exec.scenario.iterationInTest; // dentro de um cenário
  } catch (e) {
    iteracao = `s${contadorSetup++}`; // dentro do setup() não existe cenário ainda
  }
  return `${Date.now()}${iteracao}${hexAleatorio(3)}`;
}

const nomes = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fabio', 'Gabi', 'Heitor', 'Iris', 'Joao'];
const sobrenomes = ['Silva', 'Souza', 'Costa', 'Lima', 'Pereira', 'Oliveira', 'Santos', 'Rocha'];

function item(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

export function gerarUsuario() {
  const id = identificadorUnico();
  return {
    name: `${item(nomes)} ${item(sobrenomes)}`,
    email: `k6.${id}@teste.local`,
    password: `Senha@${hexAleatorio(4)}`,
  };
}

export function gerarProduto(categoryIds) {
  const id = identificadorUnico();
  return {
    name: `Produto K6 ${id}`,
    description: `Produto criado pelo teste de carga (${id})`,
    categoryId: item(categoryIds),
    price: Number((Math.random() * 4900 + 100).toFixed(2)),
    stock: Math.floor(Math.random() * 400) + 100,
  };
}

export function numeroEntre(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
