import { group } from 'k6';
import { gerarProduto, numeroEntre } from '../helpers/geradorDados.js';
import { jsonSeguro } from '../helpers/http.js';
import { pensar } from '../helpers/thinkTime.js';
import { usuarioAutenticado } from '../services/authService.js';
import { cadastrarProduto, atualizarProduto } from '../services/catalogoService.js';

// Administrador cadastrando produtos. NÃO faz login aqui: reaproveita o token
// gerado na função setup(), que o k6 entrega como parâmetro para o cenário.
export function cadastroProdutos(dadosSetup) {
  const token = dadosSetup.adminToken;

  group('Admin - cadastro de produtos', () => {
    usuarioAutenticado(token);
    pensar();

    const produto = gerarProduto(dadosSetup.categoryIds); // nome único gerado dinamicamente
    const res = cadastrarProduto(produto, token);
    const id = jsonSeguro(res, 'id');
    pensar();

    if (id) {
      atualizarProduto(id, { stock: produto.stock + numeroEntre(1, 50) }, token);
    }
  });
  pensar(1, 2);
}
