'use strict';
var assert = require('assert');
var cr = require('../js/comissao-regras.js');
var er = require('../js/estoque-regras.js');
var est = require('../js/caixa-estorno.js');

function itemMao(pct, valor) {
    return {
        tipo: 'mao',
        tipoMao: 'servico',
        desc: 'Alinhamento',
        valor: valor,
        funcionarioId: 'f1',
        comissaoPct: pct,
        comissaoValor: +(valor * pct / 100).toFixed(2)
    };
}

function osBase(extra) {
    return Object.assign({
        id: 'os-1',
        status: 'Entregue',
        statusPagamento: 'EM ABERTO',
        entrada: '2026-12-10',
        total: 200,
        valorRecebido: 0,
        itens: [itemMao(10, 200)]
    }, extra || {});
}

function dbCom(os, caixa) {
    return {
        atendimentos: [os],
        orcamentos: [],
        caixa: caixa || [],
        caixaBanco: [],
        funcionarios: [{ id: 'f1', comissaoServicoPct: 10, comissaoPct: 40 }],
        produtos: [{ id: 'p1', nome: 'Amortecedor', qtd: 10 }],
        fechamentosComissao: [],
        ajustesComissao: [],
        historicoEstoque: []
    };
}

/* a) agendada, não paga, orçamento e garantia sem recebimento = 0; parcial 100/200 só sobre 100 */
var agendada = osBase({ id: 'os-ag', status: 'Agendado', statusPagamento: 'PAGO', valorRecebido: 200 });
var dbA = dbCom(agendada, [{ tipo: 'entrada', valor: 200, atendimentoId: 'os-ag' }]);
assert.strictEqual(cr.somaComissaoDocumento(agendada, dbA, 'atendimentoId'), 0, 'a) OS agendada gera comissao zero');

var naoPaga = osBase({ id: 'os-np', statusPagamento: 'EM ABERTO', valorRecebido: 0 });
assert.strictEqual(cr.somaComissaoDocumento(naoPaga, dbCom(naoPaga, []), 'atendimentoId'), 0, 'a) OS nao paga gera comissao zero');

var orc = { id: 'orc-1', tipo: 'ORCAMENTO', statusPagamento: 'PAGO', valor: 200, valorRecebido: 200, dataEmissao: '2026-12-10', itens: [itemMao(10, 200)] };
assert.strictEqual(cr.somaComissaoDocumento(orc, { orcamentos: [orc], caixa: [{ tipo: 'entrada', valor: 200, vendaId: 'orc-1' }] }, 'vendaId'), 0, 'a) orcamento gera comissao zero');

var garantia = osBase({ id: 'os-g', ehGarantia: true, tipoLancamento: 'GARANTIA', statusPagamento: 'EM ABERTO', valorRecebido: 0, total: 0 });
assert.strictEqual(cr.somaComissaoDocumento(garantia, dbCom(garantia, []), 'atendimentoId'), 0, 'a) garantia sem recebimento gera comissao zero');

var parcial = osBase({ id: 'os-p', statusPagamento: 'PARCIAL', valorRecebido: 100, total: 200 });
var dbP = dbCom(parcial, [{ id: 'cx-p', tipo: 'entrada', valor: 100, atendimentoId: 'os-p' }]);
assert.strictEqual(cr.somaComissaoDocumento(parcial, dbP, 'atendimentoId'), 10, 'a) parcial 100 de 200 gera comissao so sobre 100');
var itensP = cr.itensComissaoDocumento(parcial, dbP, { campoId: 'atendimentoId', origem: 'os' });
assert.strictEqual(itensP[0].baseRecebida, 100);
assert.strictEqual(itensP[0].valor, 10);

/* b) percentual congelado; 0% configurado e zero de verdade */
var antiga = osBase({ id: 'os-old', statusPagamento: 'PAGO', valorRecebido: 200, itens: [itemMao(10, 200)] });
var dbB = dbCom(antiga, [{ tipo: 'entrada', valor: 200, atendimentoId: 'os-old' }]);
assert.strictEqual(cr.somaComissaoDocumento(antiga, dbB, 'atendimentoId'), 20, 'b) comissao usa 10% gravado');
dbB.funcionarios[0].comissaoServicoPct = 50;
dbB.funcionarios[0].comissaoPct = 50;
assert.strictEqual(cr.somaComissaoDocumento(antiga, dbB, 'atendimentoId'), 20, 'b) mudar cadastro nao altera documento antigo');
assert.strictEqual(cr.pctCadastroTipo({ comissaoServicoPct: 0, comissaoPct: 40 }, 'servico'), 0, 'b) 0% configurado nao cai no legado');
var zero = osBase({ id: 'os-z', statusPagamento: 'PAGO', valorRecebido: 200, itens: [itemMao(0, 200)] });
var dbZ = dbCom(zero, [{ tipo: 'entrada', valor: 200, atendimentoId: 'os-z' }]);
dbZ.funcionarios[0].comissaoServicoPct = 0;
dbZ.funcionarios[0].comissaoPct = 40;
assert.strictEqual(cr.somaComissaoDocumento(zero, dbZ, 'atendimentoId'), 0, 'b) 0% gravado gera comissao zero');

/* c) fechar e repetir bloqueia; estorno depois gera ajuste no aberto */
var paga = osBase({ id: 'os-f', statusPagamento: 'PAGO', valorRecebido: 200 });
var dbC = dbCom(paga, [{ id: 'cx-f', tipo: 'entrada', valor: 200, atendimentoId: 'os-f' }]);
var fec1 = cr.fecharComissaoPeriodo(dbC, { funcionarioId: 'f1', inicio: '2026-12-01', fim: '2026-12-31', criadoEm: '2026-12-20T12:00:00.000Z' });
assert.ok(fec1.ok, 'c) primeiro fechamento grava');
assert.strictEqual(fec1.fechamento.itens.length, 1);
assert.strictEqual(fec1.fechamento.itens[0].documentoId, 'os-f');
assert.strictEqual(fec1.fechamento.itens[0].valorRecebido, 200);
assert.strictEqual(fec1.fechamento.itens[0].pct, 10);
assert.strictEqual(fec1.fechamento.itens[0].comissao, 20);
var fec2 = cr.fecharComissaoPeriodo(dbC, { funcionarioId: 'f1', inicio: '2026-12-01', fim: '2026-12-31' });
assert.strictEqual(fec2.ok, false, 'c) repetir fechamento bloqueia');
assert.strictEqual(fec2.codigo, 'duplicado');
assert.strictEqual(fec2.existente.id, fec1.fechamento.id);
assert.strictEqual(dbC.fechamentosComissao.length, 1, 'c) nao duplica fechamento');

var estadoEst = {
    atendimentos: dbC.atendimentos,
    orcamentos: [],
    caixa: dbC.caixa,
    caixaBanco: [],
    pendentes: [],
    historicoEstornos: []
};
var rEst = est.estornarUmLancamento(estadoEst, 'cx-f', { motivo: 'teste', quem: 'teste', quando: '2026-12-21T12:00:00.000Z', novoEstornoId: 'est-1' });
assert.ok(rEst.ok, 'c) estorno do recebimento');
dbC.caixa = estadoEst.caixa;
var fechadoAntes = JSON.stringify(dbC.fechamentosComissao[0]);
var ajustes = cr.registrarAjusteComissaoEstorno(dbC, paga, 'atendimentoId', { motivo: 'estorno', quando: '2026-12-21T12:00:00.000Z' });
assert.strictEqual(ajustes.length, 1, 'c) estorno fechado gera ajuste');
assert.strictEqual(ajustes[0].valor, -20);
assert.strictEqual(ajustes[0].periodoAberto, true);
assert.strictEqual(JSON.stringify(dbC.fechamentosComissao[0]), fechadoAntes, 'c) fechamento nao e reescrito');

/* d) editar mantendo peca nao devolve; remover devolve uma vez; agendada nao baixa; cancelar venda baixada devolve uma vez */
var dbD = {
    produtos: [{ id: 'p1', nome: 'Amortecedor', qtd: 10 }],
    historicoEstoque: []
};
var osNova = { id: 'os-e', status: 'Em andamento', itens: [{ produtoId: 'p1', qtd: 2, baixaEstoque: true }] };
er.aplicarEstoqueOsRegras(dbD, osNova, null, { p1: 2 });
assert.strictEqual(dbD.produtos[0].qtd, 8, 'd) OS executada baixa uma vez');

var osEdit = { id: 'os-e', status: 'Em andamento', itens: [{ produtoId: 'p1', qtd: 2, baixaEstoque: true }] };
er.aplicarEstoqueOsRegras(dbD, osEdit, { status: 'Em andamento', estoqueBaixado: { p1: 2 } }, { p1: 2 });
assert.strictEqual(dbD.produtos[0].qtd, 8, 'd) editar mantendo a peca nao devolve estoque');

var osRem = { id: 'os-e', status: 'Em andamento', itens: [] };
er.aplicarEstoqueOsRegras(dbD, osRem, { status: 'Em andamento', estoqueBaixado: { p1: 2 } }, {});
assert.strictEqual(dbD.produtos[0].qtd, 10, 'd) remover a peca devolve uma vez');
er.aplicarEstoqueOsRegras(dbD, osRem, { status: 'Em andamento', estoqueBaixado: {} }, {});
assert.strictEqual(dbD.produtos[0].qtd, 10, 'd) segunda edicao sem a peca nao devolve de novo');

var dbAg = { produtos: [{ id: 'p1', nome: 'Amortecedor', qtd: 10 }], historicoEstoque: [] };
var osAg = { id: 'os-ag2', status: 'Agendado', itens: [{ produtoId: 'p1', qtd: 2 }] };
er.aplicarEstoqueOsRegras(dbAg, osAg, null, { p1: 2 });
assert.strictEqual(dbAg.produtos[0].qtd, 10, 'd) OS agendada nao baixa');
assert.strictEqual(osAg.estoqueReservado.p1, 2);
assert.deepStrictEqual(osAg.estoqueBaixado, {});

var osExec = { id: 'os-ag2', status: 'Em andamento', itens: [{ produtoId: 'p1', qtd: 2 }] };
er.aplicarEstoqueOsRegras(dbAg, osExec, { status: 'Agendado', estoqueBaixado: {}, estoqueReservado: { p1: 2 } }, { p1: 2 });
assert.strictEqual(dbAg.produtos[0].qtd, 8, 'd) sair de agendada baixa uma vez');

var dbV = { produtos: [{ id: 'p1', nome: 'Amortecedor', qtd: 10 }], historicoEstoque: [] };
var venda = { id: 'vd-1', tipo: 'VENDA', itens: [{ produtoId: 'p1', qtd: 3 }] };
er.aplicarEstoqueVendaRegras(dbV, venda, null);
assert.strictEqual(dbV.produtos[0].qtd, 7, 'd) venda baixa');
var vendaEdit = { id: 'vd-1', tipo: 'VENDA', itens: [{ produtoId: 'p1', qtd: 3 }] };
er.aplicarEstoqueVendaRegras(dbV, vendaEdit, venda);
assert.strictEqual(dbV.produtos[0].qtd, 7, 'd) editar venda mantendo item nao devolve');
var dev1 = er.devolverEstoqueDocumento(dbV, vendaEdit, { docTipo: 'venda', motivo: 'cancelamento', quando: '2026-12-21T12:00:00.000Z' });
assert.ok(dev1.devolvido);
assert.strictEqual(dbV.produtos[0].qtd, 10, 'd) cancelar venda baixada devolve uma vez');
var dev2 = er.devolverEstoqueDocumento(dbV, vendaEdit, { docTipo: 'venda', motivo: 'cancelamento', quando: '2026-12-21T12:05:00.000Z' });
assert.strictEqual(dev2.jaDevolvido, true);
assert.strictEqual(dbV.produtos[0].qtd, 10, 'd) segundo cancelamento nao devolve de novo');
assert.ok(dbV.historicoEstoque.some(function (h) { return h && h.tipo === 'devolucao-documento' && h.docId === 'vd-1'; }), 'd) devolucao fica registrada');

console.log('comissao-estoque: provas a-d ok');
