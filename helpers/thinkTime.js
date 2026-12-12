import { sleep } from 'k6';
import { THINK_TIME_MIN, THINK_TIME_MAX } from '../config/env.js';

// Think time: pausa aleatória entre as ações, simulando o tempo que uma pessoa
// leva para ler a tela e decidir o próximo clique.
export function pensar(min = THINK_TIME_MIN, max = THINK_TIME_MAX) {
  sleep(min + Math.random() * (max - min));
}
