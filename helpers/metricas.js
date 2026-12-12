import { Counter, Rate, Trend } from 'k6/metrics';

// Métricas customizadas (além das métricas nativas do k6)

// Trend: distribuição de tempos das operações de negócio mais importantes
export const tempoBuscaProdutos = new Trend('tempo_busca_produtos', true);
export const tempoListagemProdutos = new Trend('tempo_listagem_produtos', true);
export const tempoCriacaoPedido = new Trend('tempo_criacao_pedido', true);
export const tempoListagemPedidos = new Trend('tempo_listagem_pedidos', true);

// Rate: proporção de respostas 5xx (erros da APLICAÇÃO, não erros de requisição inválida do teste)
export const errosAplicacao = new Rate('erros_aplicacao');

// Counter: totais de negócio
export const usuariosCadastrados = new Counter('usuarios_cadastrados');
export const pedidosCriados = new Counter('pedidos_criados');
export const produtosCadastrados = new Counter('produtos_cadastrados');

// Registra, para toda resposta, se foi erro de aplicação (status 5xx), com a tag do endpoint
export function registrarErroAplicacao(res, endpoint) {
  errosAplicacao.add(res.status >= 500 || res.status === 0, { endpoint });
}
