# Testes de Performance com K6 — API de eCommerce

Trabalho do curso PGATS: projeto de teste de performance com **k6** na
[E-commerce Performance Lab API](https://github.com/tiagotaq/ecommerce_performance_lab_api).

O código da API foi copiado **sem alterações** para a pasta `src/`, então este repositório
tem tudo o que é preciso: a API e os testes de carga.

## Sumário

1. [Estrutura do projeto](#1-estrutura-do-projeto)
2. [Passo a passo para executar (do zero)](#2-passo-a-passo-para-executar-do-zero)
3. [Onde cada conceito foi aplicado no código](#3-onde-cada-conceito-foi-aplicado-no-código)
4. [Bônus: endpoints fora do SLO](#4-bônus-endpoints-fora-do-slo)
5. [Variáveis de ambiente disponíveis](#5-variáveis-de-ambiente-disponíveis)

---

## 1. Estrutura do projeto

```
pgats-performance-k6/
├── src/                      # Código da API de eCommerce (Node.js + Express)
├── config/
│   ├── env.js                # Variáveis de ambiente (URL da API, credenciais, perfil)
│   ├── scenarios.js          # Cenários: modelo fechado, modelo aberto e admin (com stages)
│   └── thresholds.js         # Thresholds (SLO global e por endpoint)
├── data/
│   └── buscas.json           # Massa de dados externa (filtros de busca)
├── helpers/
│   ├── geradorDados.js       # Geração de dados únicos (usuário e produto)
│   ├── http.js               # Camada HTTP: URL, headers, token e tags
│   ├── massaDados.js         # Leitura da massa com SharedArray
│   ├── metricas.js           # Métricas customizadas (Trend, Rate, Counter)
│   └── thinkTime.js          # Think time (sleep aleatório)
├── services/                 # Uma função por endpoint, com os checks
│   ├── authService.js
│   ├── catalogoService.js
│   ├── carrinhoService.js
│   └── pedidoService.js
├── scenarios/                # Fluxos de usuário (jornadas)
│   ├── compraModeloFechado.js
│   ├── catalogoModeloAberto.js
│   └── adminCadastroProdutos.js
├── tests/
│   ├── ecommerce.js          # TESTE PRINCIPAL (setup + cenários)
│   ├── bonus.js              # Teste do bônus (um endpoint por vez)
│   └── api.test.js           # Testes unitários da API (vieram com ela)
├── relatorios/               # Web dashboards (.html) e saídas do terminal (.txt)
└── docs/
    ├── EVIDENCIAS_BONUS.md   # Documento de evidências do bônus
    └── img/                  # Prints usados nas evidências
```

---

## 2. Passo a passo para executar (do zero)

> Os comandos abaixo foram pensados para **Windows**. Pode usar o **Git Bash** (vem junto com o Git)
> ou o **PowerShell** — os comandos são os mesmos.

### Passo 1 — Instalar os programas (só na primeira vez)

| Programa | Para que serve | Como instalar | Como conferir |
|---|---|---|---|
| **Node.js** (versão LTS) | Rodar a API | Baixe em <https://nodejs.org> e clique em "Avançar" até o fim | `node -v` |
| **k6** | Rodar o teste de carga | No PowerShell: `winget install k6 --source winget` (ou baixe o instalador `.msi` em <https://grafana.com/docs/k6/latest/set-up/install-k6/>) | `k6 version` |
| **Git** | Baixar o projeto | Baixe em <https://git-scm.com> | `git --version` |

Depois de instalar, **feche e abra o terminal de novo** para ele reconhecer os programas.
Se os três comandos da última coluna mostrarem uma versão, está tudo certo.

### Passo 2 — Baixar o projeto

```bash
git clone https://github.com/JulianaVicenteSilva/pgats-performance-k6.git
cd pgats-performance-k6
```

### Passo 3 — Instalar as dependências da API (só na primeira vez)

```bash
npm install
```

### Passo 4 — Subir a API (Terminal 1)

```bash
npm start
```

Deve aparecer: `E-commerce Performance Lab API disponível em http://localhost:3000`.
**Deixe esse terminal aberto** — se fechar, a API para.
(Para conferir, abra <http://localhost:3000/status> no navegador.)

### Passo 5 — Rodar o teste (Terminal 2)

Abra **um segundo terminal**, entre na pasta do projeto e rode:

```bash
# 5.1 Teste rápido (~40 s), só para ver se está tudo funcionando
npm run k6:smoke

# 5.2 Teste de carga completo (~2 min 40 s) + gera o web dashboard em HTML
npm run k6:carga
```

O `npm run k6:carga` é um atalho para:

```bash
k6 run --out web-dashboard=export=relatorios/dashboard-ecommerce.html tests/ecommerce.js
```

Enquanto o teste roda, dá para acompanhar os gráficos ao vivo em <http://127.0.0.1:5665>.

### Passo 6 — Ver o resultado

- **No terminal**: no fim aparece o resumo. Na seção `THRESHOLDS`, `✓` = dentro do SLO e `✗` = fora do SLO.
- **No navegador**: abra o arquivo `relatorios/dashboard-ecommerce.html` (duplo clique).

> ⚠️ **É esperado que alguns thresholds falhem.** A API tem endpoints com lentidão e erros
> propositais (é o objetivo do bônus). Quando um threshold falha, o k6 termina com código 99 e
> o npm mostra `npm error code 99` / `ERR!` no final. **Isso não é erro no teste**: é o k6
> avisando que encontrou endpoints fora do SLO.

### Passo 7 (opcional) — Rodar os testes do bônus

Cada comando aplica carga em um único endpoint e gera um dashboard próprio em `relatorios/`.
Para resultados limpos, **reinicie a API antes de cada um** (no Terminal 1: `Ctrl + C` e depois `npm start`).

```bash
npm run k6:bonus:products   # GET /products         -> relatorios/bonus-products.html
npm run k6:bonus:search     # GET /search/products  -> relatorios/bonus-search.html
npm run k6:bonus:orders     # GET /orders           -> relatorios/bonus-orders.html
npm run k6:bonus:checkout   # POST /orders          -> relatorios/bonus-checkout.html
```

### Problemas comuns

| Mensagem | O que fazer |
|---|---|
| `k6: command not found` / `k6 não é reconhecido` | O k6 não foi instalado, ou o terminal foi aberto antes da instalação. Feche e abra o terminal. |
| `API fora do ar em http://localhost:3000` | A API não está rodando. Volte ao Passo 4. |
| `EADDRINUSE: address already in use :::3000` | Já existe uma API aberta em outro terminal. Feche-a (`Ctrl + C`) ou use só aquela. |
| `npm error code 99` no final do teste | Normal: thresholds falharam porque a API tem endpoints lentos/com erro (veja o aviso do Passo 6). |

---

## 3. Onde cada conceito foi aplicado no código

| Conceito | Onde foi aplicado | Como funciona |
|---|---|---|
| **Rampup e Rampdown (stages)** | `config/scenarios.js` — propriedade `stages` dos cenários `compra_modelo_fechado` e `catalogo_modelo_aberto` | Cada cenário tem 3 etapas: sobe a carga de 0 até o alvo (ramp-up), mantém (platô) e desce até 0 (ramp-down). |
| **Think Time (sleep)** | `helpers/thinkTime.js` (função `pensar()`), usada em todos os arquivos de `scenarios/` | `sleep()` com tempo aleatório entre 0,5 s e 1,5 s entre as ações, simulando o tempo que uma pessoa leva para ler a tela e clicar. |
| **Checks** | Arquivos de `services/` (ex.: `services/pedidoService.js`) | Cada request confere status HTTP e conteúdo da resposta, ex.: `'pedido: status 201'`, `'login: retorna token'`, `'busca: retorna lista'`. |
| **Thresholds** | `config/thresholds.js` | SLO global (`http_req_duration avg<400`, `http_req_failed rate<0.01`), threshold de `checks`, das métricas customizadas e **um threshold por endpoint** (`http_req_duration{endpoint:GET /products}` etc.), que mostram exatamente qual endpoint violou o SLO. |
| **Geração dinâmica de dados únicos** | `helpers/geradorDados.js` (`gerarUsuario()`, `gerarProduto()`), usado em `scenarios/compraModeloFechado.js` e `scenarios/adminCadastroProdutos.js` | O e-mail do usuário (que não pode se repetir) é montado com horário + número global da iteração + bytes aleatórios (`k6/crypto`). Ex.: `k6.1765487400123412a9f3c1@teste.local`. O nome do produto segue a mesma regra. |
| **Reaproveitamento de dados de outra request** | `scenarios/compraModeloFechado.js` e `scenarios/catalogoModeloAberto.js` | O **token** devolvido pelo `POST /auth/login` é enviado no header `Authorization: Bearer` do carrinho e dos pedidos. Também são reaproveitados: o `id` de um produto da listagem (usado no carrinho), o `id` do pedido criado (usado no `GET /orders/{id}`) e o `id` de um produto da busca (usado no `GET /products/{id}/stock`). |
| **Variáveis de ambiente** | `config/env.js` e `config/scenarios.js` | `__ENV.BASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `PERFIL`, `VUS`, `TAXA`, `RAMPA`, `DURACAO`, `THINK_TIME_MIN/MAX`, todas com valor padrão. Ex.: `k6 run -e BASE_URL=http://localhost:3000 -e VUS=50 tests/ecommerce.js`. |
| **Massa de dados externa com SharedArray (Data Driven Test)** | `helpers/massaDados.js` lê `data/buscas.json`; usado em `scenarios/catalogoModeloAberto.js` | O arquivo é lido uma única vez e compartilhado entre todos os VUs. Cada iteração sorteia uma linha (termo, categoria, preço mínimo e máximo) e usa nos filtros de `GET /products` e `GET /search/products`. |
| **Função setup** | `tests/ecommerce.js` (função `setup()`) e `tests/bonus.js` | Roda uma vez antes da carga: confere se a API está no ar (`/status`), faz login do administrador e carrega as categorias. O retorno (`adminToken`, `categoryIds`) é recebido pelos cenários — o admin cadastra produtos **sem** fazer login de novo. No `bonus.js`, o setup cria um usuário e um token por VU. |
| **Métricas customizadas** | `helpers/metricas.js` | `Trend`: `tempo_busca_produtos`, `tempo_listagem_produtos`, `tempo_criacao_pedido`, `tempo_listagem_pedidos`. `Rate`: `erros_aplicacao` (só respostas 5xx = erro da aplicação, não do teste). `Counter`: `usuarios_cadastrados`, `pedidos_criados`, `produtos_cadastrados`. |
| **Modelo fechado (quantidade de VUs)** | `config/scenarios.js` — cenário `compra_modelo_fechado`, executor `ramping-vus` | A carga é o número de usuários simultâneos (padrão: 30). Cada VU faz a jornada de compra completa e só começa outra quando termina. |
| **Modelo aberto (throughput)** | `config/scenarios.js` — cenário `catalogo_modelo_aberto`, executor `ramping-arrival-rate` (e o cenário do `tests/bonus.js`) | A carga é a quantidade de iterações iniciadas por segundo (padrão: 15/s), mesmo que a API fique lenta. O k6 cria mais VUs (até `maxVUs`) para manter a taxa. |
| **Modularização** | Pastas `config/`, `data/`, `helpers/`, `services/`, `scenarios/` e `tests/` | Configuração, dados, utilitários, chamadas de endpoint e fluxos ficam separados. O `tests/ecommerce.js` só junta as peças. |

### Trechos do código

**Stages (ramp-up / ramp-down) — `config/scenarios.js`**
```js
stages: [
  { duration: RAMPA, target: VUS },   // Ramp-up
  { duration: DURACAO, target: VUS }, // Platô
  { duration: RAMPA, target: 0 },     // Ramp-down
],
```

**SharedArray — `helpers/massaDados.js`**
```js
export const buscas = new SharedArray('buscas de produtos', function () {
  return JSON.parse(open('../data/buscas.json'));
});
```

**Reaproveitamento do token — `scenarios/compraModeloFechado.js`**
```js
token = login(usuario.email, usuario.password);
...
adicionarItem(productId, numeroEntre(1, 2), token);
const pedido = criarPedido(token);
```

**Threshold por endpoint — `config/thresholds.js`**
```js
for (const endpoint of ENDPOINTS) {
  porEndpoint[`http_req_duration{endpoint:${endpoint}}`] = ['avg<400'];
  porEndpoint[`http_req_failed{endpoint:${endpoint}}`] = ['rate<0.01'];
}
```

---

## 4. Bônus: endpoints fora do SLO

SLO: duração média até **400 ms** e no máximo **1%** de erros da aplicação.
Foram encontrados **4 endpoints** fora do SLO:

| Endpoint | Problema | Teste principal (`ecommerce.js`) | Teste isolado (`bonus.js`, 70 it/s) |
|---|---|---|---|
| `GET /products` | Lentidão | média **731,22 ms** | média **611,53 ms** |
| `GET /search/products` | Lentidão | média **1,76 s** | média **1,32 s** |
| `GET /orders` | Erros 503 | **30,43%** de erros | **24,06%** de erros |
| `POST /orders` | Erros 503 | **89,61%** de erros | **88,91%** de erros |

Os demais endpoints ficaram com média abaixo de 35 ms e 0% de erros. Testes executados em 12/12/2026.

O documento completo, com requests, prints e métricas, está em
[`docs/EVIDENCIAS_BONUS.md`](docs/EVIDENCIAS_BONUS.md). Os dashboards estão em `relatorios/`.

---

## 5. Variáveis de ambiente disponíveis

Passe com `-e NOME=valor` no comando do k6 (funciona em qualquer terminal).

| Variável | Padrão | Para que serve |
|---|---|---|
| `BASE_URL` | `http://localhost:3000` | Endereço da API |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@ecommerce.local` / `123456` | Login do administrador no `setup()` |
| `PERFIL` | `carga` | `smoke` (rápido) ou `carga` |
| `VUS` | 30 | Usuários do modelo fechado |
| `TAXA` | 15 (70 no bônus) | Iterações por segundo do modelo aberto |
| `RAMPA` / `DURACAO` | `30s` / `1m30s` | Tempo de ramp-up/down e do platô |
| `THINK_TIME_MIN` / `THINK_TIME_MAX` | 0.5 / 1.5 | Faixa do think time (segundos) |
| `ENDPOINT` | `products` | Só no `bonus.js`: `products`, `search`, `orders` ou `checkout` |

Exemplo:

```bash
k6 run -e VUS=50 -e TAXA=20 -e DURACAO=2m tests/ecommerce.js
```
