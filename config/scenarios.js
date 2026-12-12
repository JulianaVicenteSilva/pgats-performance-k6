import { PERFIL } from './env.js';

// Perfis de carga. "smoke" é rápido (só para conferir se o script funciona);
// "carga" é o teste de verdade. Valores podem ser trocados por variáveis de ambiente
// (VUS, TAXA, RAMPA, DURACAO) sem mexer no código.
const perfis = {
  smoke: { vus: 2, taxa: 2, rampa: '10s', duracao: '20s' },
  carga: { vus: 30, taxa: 15, rampa: '30s', duracao: '1m30s' },
};

const base = perfis[PERFIL] || perfis.carga;
const VUS = Number(__ENV.VUS || base.vus);
const TAXA = Number(__ENV.TAXA || base.taxa);
const RAMPA = __ENV.RAMPA || base.rampa;
const DURACAO = __ENV.DURACAO || base.duracao;

export const scenarios = {
  // 1. MODELO FECHADO: a carga é a quantidade de usuários virtuais (VUs) simultâneos.
  //    Um VU só começa uma nova jornada quando termina a anterior.
  compra_modelo_fechado: {
    executor: 'ramping-vus',
    exec: 'compraModeloFechado',
    startVUs: 0,
    stages: [
      { duration: RAMPA, target: VUS }, // Ramp-up: sobe de 0 até VUS usuários
      { duration: DURACAO, target: VUS }, // Platô: mantém VUS usuários
      { duration: RAMPA, target: 0 }, // Ramp-down: desce até 0
    ],
    gracefulRampDown: '10s',
  },

  // 2. MODELO ABERTO: a carga é o throughput (novas iterações por segundo),
  //    não importa se a API está respondendo rápido ou devagar.
  catalogo_modelo_aberto: {
    executor: 'ramping-arrival-rate',
    exec: 'catalogoModeloAberto',
    startRate: 0,
    timeUnit: '1s',
    preAllocatedVUs: Math.max(10, TAXA * 2),
    maxVUs: Math.max(50, TAXA * 10),
    stages: [
      { duration: RAMPA, target: TAXA }, // Ramp-up: sobe até TAXA iterações/s
      { duration: DURACAO, target: TAXA }, // Platô: mantém TAXA iterações/s
      { duration: RAMPA, target: 0 }, // Ramp-down: desce até 0
    ],
  },

  // 3. Administrador cadastrando produtos com o token gerado no setup()
  admin_cadastro_produtos: {
    executor: 'constant-vus',
    exec: 'adminCadastroProdutos',
    vus: 1,
    duration: DURACAO,
    startTime: RAMPA,
  },
};
