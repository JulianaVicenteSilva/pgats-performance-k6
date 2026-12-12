# Evidências — Endpoints fora do SLO na API de eCommerce

**Projeto:** pgats-performance-k6 · **Ferramenta:** k6 v1.4.2 · **Data das execuções:** 12/12/2026, na máquina da autora (teste principal às 13:52; testes isolados entre 14:15 e 14:20)
**API:** E-commerce Performance Lab API rodando localmente em `http://localhost:3000`

## 1. Resumo

O SLO definido para **todos** os endpoints é:

- duração média das requests **≤ 400 ms**;
- taxa de erros da aplicação **≤ 1%**.

Os testes de carga encontraram **4 endpoints** que violam o SLO:

| # | Endpoint | Request realizada | Problema | Valor medido | SLO |
|---|---|---|---|---|---|
| 1 | `GET /products` | `GET /products?page=N&limit=20` | Lentidão | média **731,22 ms** (teste principal) / **611,53 ms** (isolado) | ≤ 400 ms |
| 2 | `GET /search/products` | `GET /search/products?q=notebook&page=1&limit=20` | Lentidão | média **1,76 s** (teste principal) / **1,32 s** (isolado) | ≤ 400 ms |
| 3 | `GET /orders` | `GET /orders` com `Authorization: Bearer <token>` | Erros HTTP 503 | **30,43%** de erros (teste principal) / **24,06%** (isolado) | ≤ 1% |
| 4 | `POST /orders` | `POST /orders` com `Authorization: Bearer <token>` e carrinho com 1 item | Erros HTTP 503 | **89,61%** de erros (teste principal) / **88,91%** (isolado) | ≤ 1% |

Todos os demais endpoints testados ficaram com média abaixo de 35 ms e 0% de erros na mesma carga,
o que mostra que o problema é específico desses 4 endpoints e não do ambiente de teste.

## 2. Como os testes foram feitos

Foram feitos dois tipos de teste, e os dois chegaram à mesma conclusão:

**a) Teste principal (`tests/ecommerce.js`)** — carga mista e realista, rodando 3 cenários ao mesmo tempo:
modelo fechado (30 VUs fazendo a jornada de compra), modelo aberto (15 iterações/s navegando no catálogo)
e um administrador cadastrando produtos. Duração: 2 min 30 s. Total de 10.489 requests (≈ 66 req/s).
O teste foi executado duas vezes em 12/12/2026 (13:42 e 13:52) com resultados praticamente iguais
(`GET /products` 733 ms e 731 ms; `GET /search/products` 1,75 s e 1,76 s; `GET /orders` 25,54% e 30,43% de erros;
`POST /orders` 88,56% e 89,61% de erros), o que mostra que os problemas se repetem e não são acaso.
Os números deste documento são os da execução das 13:52.
Cada request recebe uma tag `endpoint`, e existe um threshold por endpoint, o que aponta exatamente
qual endpoint quebrou o SLO.

**b) Teste isolado do bônus (`tests/bonus.js`)** — carga em **um endpoint por vez**, modelo aberto
(`ramping-arrival-rate`): começa em 10 it/s, sobe até 70 it/s em 20 s, mantém 70 it/s por 30 s e desce até 0 em 20 s.
Os 4 testes foram executados em sequência, um endpoint de cada vez. Todas as requests enviadas são **válidas** (usuário cadastrado,
token válido, produto existente e com estoque), portanto os erros são da aplicação, e não causados pelo teste.

Thresholds usados para validar o SLO (`config/thresholds.js` e `tests/bonus.js`):

```js
[`http_req_duration{endpoint:${endpoint}}`]: ['avg<400'],   // duração média ≤ 400 ms
[`http_req_failed{endpoint:${endpoint}}`]:   ['rate<0.01'], // erros ≤ 1%
[`erros_aplicacao{endpoint:${endpoint}}`]:   ['rate<0.01'], // só respostas 5xx
```

A métrica customizada `erros_aplicacao` (`helpers/metricas.js`) conta **apenas respostas 5xx**,
separando erro da aplicação de erro de requisição inválida (4xx):

```js
export function registrarErroAplicacao(res, endpoint) {
  errosAplicacao.add(res.status >= 500 || res.status === 0, { endpoint });
}
```

## 3. Evidência do teste principal

Resumo do terminal da execução de 12/12/2026 às 13:52 — duração e taxa de falhas por endpoint (o mesmo teste, a mesma carga).
Saída completa em `relatorios/resultado-carga.txt`:

![Métricas HTTP por endpoint no teste principal](img/term-carga-http.png)

Thresholds que falharam (linha final do k6):

```
thresholds on metrics 'checks, erros_aplicacao, http_req_duration,
http_req_duration{endpoint:GET /products}, http_req_duration{endpoint:GET /search/products},
http_req_failed, http_req_failed{endpoint:GET /orders}, http_req_failed{endpoint:POST /orders},
tempo_busca_produtos, tempo_listagem_produtos' have been crossed
```

Web dashboard desta execução: `relatorios/dashboard-ecommerce.html` (abrir no navegador).

## 4. Evidência por endpoint (teste isolado)

### 4.1 `GET /products` — lentidão

Request realizada (`tests/bonus.js`):

```js
res = api.get(`/products?page=${numeroEntre(1, 50)}&limit=20`, 'GET /products');
```

Resultado: **3.599 requests, média de 611,53 ms** (mediana 801,72 ms, p95 813,04 ms), 0% de erros.
O threshold `avg<400` falhou.

![Thresholds GET /products](img/term-products.png)

Web dashboard desta execução (abrir no navegador): `relatorios/bonus-products.html`

### 4.2 `GET /search/products` — lentidão

Request realizada:

```js
res = api.get('/search/products?q=notebook&page=1&limit=20', 'GET /search/products');
```

Resultado: **3.557 requests, média de 1,32 s** (mediana 2 s, p95 2,01 s), 0% de erros.
Com a lentidão, o k6 precisou subir até 142 VUs e ainda assim descartou 42 iterações
(`dropped_iterations`) por não conseguir manter a taxa.

![Thresholds GET /search/products](img/term-search.png)

Web dashboard desta execução (abrir no navegador): `relatorios/bonus-search.html`

### 4.3 `GET /orders` — erros 503

Request realizada (token gerado no `setup()`, um usuário por VU):

```js
res = api.get('/orders', 'GET /orders', token);
```

Resultado: **3.599 requests, 866 com erro (24,06%)**, todas com status **503 Service Unavailable**.
Duração média de 58,11 ms (o problema aqui é erro, não lentidão).

![Thresholds GET /orders](img/term-orders.png)

Web dashboard desta execução (abrir no navegador): `relatorios/bonus-orders.html`

### 4.4 `POST /orders` — erros 503

Request realizada (adiciona 1 item válido ao carrinho e fecha o pedido):

```js
api.post('/cart/items', { productId: numeroEntre(1, 5000), quantity: 1 }, 'POST /cart/items', token);
res = api.post('/orders', undefined, 'POST /orders', token);
```

Resultado: **3.599 pedidos, 3.200 com erro (88,91%)**, todos com status **503**.
Na mesma execução o `POST /cart/items` teve 0% de erros, ou seja, o carrinho estava válido.

![Thresholds POST /orders](img/term-checkout.png)

Web dashboard desta execução (abrir no navegador): `relatorios/bonus-checkout.html`

Exemplo de resposta com erro, reproduzida manualmente com `curl` durante um pico de requisições:

```
HTTP/1.1 503 Service Unavailable
{"error":"Falha temporária ao processar a solicitação"}
```

E o log da API registra o erro: `Error: Falha temporária ao processar a solicitação`.

## 5. Causa provável (análise do código da API)

O arquivo `src/utils/performance.js` aplica um "perfil" de comportamento conforme a quantidade de
requisições por segundo que a API está recebendo:

| Endpoint | Perfil | Comportamento |
|---|---|---|
| `GET /products` | `gradual-latency` | 50 ms até 30 req/s → 200 ms até 60 → **800 ms** até 100 → **2,5 s** acima |
| `GET /search/products` | `abrupt-latency` | 50 ms até 60 req/s → **2 s** acima |
| `GET /orders` | `gradual-errors` | 0% até 30 req/s → 15% até 60 → **30%** até 100 → **80%** acima |
| `POST /orders` | `abrupt-errors` | 0% até 10 req/s → **90%** acima |

Os valores medidos batem com esse comportamento: com ≈ 50–70 req/s, o `/products` ficou em 800 ms,
a busca em 2 s, o `GET /orders` com ~25% de erros e o `POST /orders` com ~90% de erros.

## 6. Conclusão

Com carga de cerca de 50 a 70 requisições por segundo, a API viola o SLO em **4 endpoints**:
**2 por lentidão** (`GET /products` e `GET /search/products`, média acima de 400 ms) e
**2 por erros** (`GET /orders` e `POST /orders`, com 503 acima de 1%). Os outros endpoints
continuaram respondendo rápido e sem erros na mesma carga.

### Como reproduzir

```bash
npm install
npm start                    # terminal 1 (reinicie antes de cada teste do bônus)
npm run k6:carga             # terminal 2 – teste principal
npm run k6:bonus:products
npm run k6:bonus:search
npm run k6:bonus:orders
npm run k6:bonus:checkout
```
