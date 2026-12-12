import { group } from 'k6';
import { buscaAleatoria } from '../helpers/massaDados.js';
import { numeroEntre } from '../helpers/geradorDados.js';
import { jsonSeguro } from '../helpers/http.js';
import { pensar } from '../helpers/thinkTime.js';
import {
  listarProdutos,
  buscarProdutos,
  consultarEstoque,
  consultarCategoria,
} from '../services/catalogoService.js';

// Navegação anônima no catálogo (executada no MODELO ABERTO - ramping-arrival-rate).
// Os filtros vêm da massa de dados externa (data/buscas.json) lida via SharedArray.
export function navegacaoCatalogo(dadosSetup) {
  const busca = buscaAleatoria();

  group('Catálogo - filtros e busca', () => {
    listarProdutos({
      category: busca.categoria,
      minPrice: busca.precoMin,
      maxPrice: busca.precoMax,
      limit: 10,
    });
    pensar(0.2, 0.6);

    const resultado = buscarProdutos({ q: busca.termo, limit: 10 });
    const itens = jsonSeguro(resultado, 'items') || [];
    pensar(0.2, 0.6);

    // Reaproveita um produto retornado pela busca para consultar o estoque dele
    const produtoId = itens.length ? itens[0].id : numeroEntre(1, 5000);
    consultarEstoque(produtoId);
    pensar(0.2, 0.6);

    // Usa uma categoria carregada na função setup()
    const categorias = dadosSetup.categoryIds;
    consultarCategoria(categorias[numeroEntre(0, categorias.length - 1)]);
  });
}
