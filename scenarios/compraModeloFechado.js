import { group } from 'k6';
import { gerarUsuario, numeroEntre } from '../helpers/geradorDados.js';
import { jsonSeguro } from '../helpers/http.js';
import { pensar } from '../helpers/thinkTime.js';
import { cadastrarUsuario, login } from '../services/authService.js';
import { listarProdutos, consultarProduto } from '../services/catalogoService.js';
import { adicionarItem, consultarCarrinho } from '../services/carrinhoService.js';
import { criarPedido, listarPedidos, consultarPedido } from '../services/pedidoService.js';

// Jornada de compra completa (executada no MODELO FECHADO - ramping-vus).
// Cada iteração representa um cliente novo: cadastra, faz login, navega, compra e confere o pedido.
export function jornadaCompra() {
  const usuario = gerarUsuario(); // dados únicos gerados dinamicamente
  let token;

  group('01 - Cadastro e login', () => {
    cadastrarUsuario(usuario);
    pensar();
    // O token gerado no login é reaproveitado em todas as requests autenticadas abaixo
    token = login(usuario.email, usuario.password);
  });

  if (!token) return; // sem token não há como seguir a jornada
  pensar();

  let productId;
  group('02 - Navegação no catálogo', () => {
    const lista = listarProdutos({ page: numeroEntre(1, 50), limit: 20 });
    const itens = jsonSeguro(lista, 'items') || [];
    // Reaproveita o id de um produto retornado na listagem; se a listagem falhar, usa um id do seed
    productId = itens.length ? itens[numeroEntre(0, itens.length - 1)].id : numeroEntre(1, 5000);
    pensar();
    consultarProduto(productId);
  });
  pensar();

  group('03 - Carrinho', () => {
    adicionarItem(productId, numeroEntre(1, 2), token);
    pensar();
    consultarCarrinho(token);
  });
  pensar();

  group('04 - Pedido', () => {
    const pedido = criarPedido(token);
    // Reaproveita o id do pedido criado para consultá-lo em seguida
    const pedidoId = pedido.status === 201 ? jsonSeguro(pedido, 'id') : null;
    pensar();
    listarPedidos(token);
    if (pedidoId) {
      pensar();
      consultarPedido(pedidoId, token);
    }
  });
  pensar();
}
