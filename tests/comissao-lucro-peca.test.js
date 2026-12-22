'use strict';
var assert = require('assert');
var cr = require('../js/comissao-regras.js');

function pecaNova(pct, extra) {
    var it = Object.assign({
        tipo: 'peca',
        desc: 'Fiação Completa VW Parati',
        qtd: 1,
        custoUnit: 115,
        valorUnit: 350,
        custo: 115,
        valor: 350,
        funcionarioId: 'f1',
        tipoMao: 'servico',
        comissaoPct: pct,
        comissaoSobreLucro: true
    }, extra || {});
    it.comissaoBase = cr.baseLucroPeca(it);
    return it;
}

function osPaga(item, extra) {
    return Object.assign({
        id: 'os-peca',
        status: 'Entregue',
        statusPagamento: 'PAGO',
        entrada: '2026-12-10',
        totalBruto: 350,
        total: 350,
        valorRecebido: 350,
        itens: [item]
    }, extra || {});
}

function dbDe(os, recebido) {
    return {
        atendimentos: [os],
        orcamentos: [],
        caixa: [{ id: 'cx-1', tipo: 'entrada', valor: recebido, atendimentoId: os.id }],
        caixaBanco: [],
        funcionarios: [{
            id: 'f1',
            comissaoAlinhamentoPct: 20,
            comissaoServicoPct: 10,
            comissaoAmortecedorPct: 12,
            comissaoPct: 20
        }]
    };
}

/* a) peça custo 115 venda 350: 15% = 35,25 e 10% = 23,50 */
var item15 = pecaNova(15);
assert.strictEqual(cr.baseLucroPeca(item15), 235, 'a) base de lucro 235');
assert.strictEqual(cr.comissaoCheiaItem(item15).valor, 35.25, 'a) 15% sobre lucro = 35,25');
assert.notStrictEqual(cr.comissaoCheiaItem(item15).valor, 52.5, 'a) nao usa a venda cheia');
var item10 = pecaNova(10);
assert.strictEqual(cr.comissaoCheiaItem(item10).valor, 23.5, 'a) 10% sobre lucro = 23,50');

var os15 = osPaga(item15);
assert.strictEqual(cr.somaComissaoDocumento(os15, dbDe(os15, 350), 'atendimentoId'), 35.25, 'a) fechamento usa a mesma conta');

/* b) alinhamento 20% e serviço 10% no mesmo funcionário, cada um no seu tipo */
var func = { id: 'f1', comissaoAlinhamentoPct: 20, comissaoServicoPct: 10, comissaoPct: 20 };
assert.strictEqual(cr.pctCadastroTipo(func, 'alinhamento'), 20, 'b) alinhamento usa 20%');
assert.strictEqual(cr.pctCadastroTipo(func, 'servico'), 10, 'b) servico usa 10%');
assert.strictEqual(cr.pctCadastroTipo(func, 'amortecedor'), 20, 'b) amortecedor sem campo proprio cai so no legado');
assert.strictEqual(cr.pctCadastroTipo({ comissaoAlinhamentoPct: 20, comissaoServicoPct: 0, comissaoPct: 20 }, 'servico'), 0, 'b) 0% de servico nao cai no alinhamento nem no legado');
var stubNovo = { id: 'f1', nome: 'Func', atualizadoEm: '2026-12-22', comissaoAlinhamentoPct: 20 };
var cadastro = { id: 'f1', comissaoAlinhamentoPct: 20, comissaoServicoPct: 10, comissaoPct: 10 };
var mesclado = cr.mesclarCamposComissaoFuncionario(stubNovo, cadastro);
assert.strictEqual(cr.pctCadastroTipo(mesclado, 'servico'), 10, 'b) cadastro incompleto nao apaga o percentual de servico');
assert.strictEqual(cr.pctCadastroTipo(mesclado, 'alinhamento'), 20);

var itemServ = pecaNova(cr.pctCadastroTipo(func, 'servico'));
var itemAlin = pecaNova(cr.pctCadastroTipo(func, 'alinhamento'), { tipoMao: 'alinhamento' });
assert.strictEqual(cr.comissaoCheiaItem(itemServ).pct, 10, 'b) peca em servico fica 10%');
assert.strictEqual(cr.comissaoCheiaItem(itemAlin).pct, 20, 'b) peca em alinhamento fica 20%');
assert.strictEqual(cr.comissaoCheiaItem(itemServ).valor, 23.5);
assert.strictEqual(cr.comissaoCheiaItem(itemAlin).valor, 47);

/* c) custo maior ou igual à venda gera comissão zero */
var prejuizo = pecaNova(15, { custoUnit: 350, valorUnit: 350, custo: 350, valor: 350 });
assert.strictEqual(cr.baseLucroPeca(prejuizo), 0, 'c) custo igual a venda zera a base');
assert.strictEqual(cr.comissaoCheiaItem(prejuizo).valor, 0, 'c) comissao zero');
var custoMaior = pecaNova(15, { custoUnit: 400, valorUnit: 350, custo: 400, valor: 350 });
assert.strictEqual(cr.baseLucroPeca(custoMaior), 0, 'c) custo maior nao gera base negativa');
assert.strictEqual(cr.comissaoCheiaItem(custoMaior).valor, 0);

/* d) quantidade 2 dobra a base de lucro */
var q2 = pecaNova(15, { qtd: 2, custo: 230, valor: 700 });
assert.strictEqual(cr.baseLucroPeca(q2), 470, 'd) quantidade 2 dobra a base');
assert.strictEqual(cr.comissaoCheiaItem(q2).valor, 70.5, 'd) comissao dobra com a quantidade');

/* e) parcial de metade do recebido gera metade da comissão */
var osParc = osPaga(pecaNova(15), {
    id: 'os-parc-peca',
    statusPagamento: 'PARCIAL',
    valorRecebido: 175,
    total: 350
});
var dbParc = dbDe(osParc, 175);
assert.strictEqual(cr.somaComissaoDocumento(osParc, dbParc, 'atendimentoId'), 17.63, 'e) metade do recebido gera metade da comissao');
var itensParc = cr.itensComissaoDocumento(osParc, dbParc, { campoId: 'atendimentoId', origem: 'os' });
assert.strictEqual(itensParc[0].baseRecebida, 117.5);
assert.strictEqual(itensParc[0].valor, 17.63);

/* desconto reduz a base; item antigo sem custo nao inventa lucro */
var osDesc = osPaga(pecaNova(15), { totalBruto: 350, total: 315, valorRecebido: 315 });
assert.strictEqual(cr.fatorDescontoDoc(osDesc), 0.9);
assert.strictEqual(cr.comissaoCheiaItem(osDesc.itens[0], osDesc).base, 211.5);
assert.strictEqual(cr.somaComissaoDocumento(osDesc, dbDe(osDesc, 315), 'atendimentoId'), 31.73);

var antiga = {
    tipo: 'peca',
    desc: 'Peca antiga',
    valor: 350,
    funcionarioId: 'f1',
    tipoMao: 'servico',
    comissaoPct: 15,
    comissaoValor: 52.5
};
assert.strictEqual(cr.itemTemCustoGravado(antiga), false);
assert.strictEqual(cr.baseItemComissao(antiga), 350, 'item antigo sem custo continua na venda');
assert.strictEqual(cr.comissaoCheiaItem(antiga).valor, 52.5, 'item antigo sem custo nao inventa lucro');
var osAntiga = osPaga(antiga, { id: 'os-antiga' });
var itensAnt = cr.itensComissaoDocumento(osAntiga, dbDe(osAntiga, 350), { campoId: 'atendimentoId', origem: 'os' });
assert.strictEqual(itensAnt[0].semCustoAntigo, true, 'relatorio marca item antigo sem custo');

var venda = {
    id: 'vd-peca',
    tipo: 'VENDA',
    statusPagamento: 'PAGO',
    dataEmissao: '2026-12-10',
    valor: 350,
    total: 350,
    valorRecebido: 350,
    itens: [{
        origem: 'estoque',
        desc: 'Fiação Completa VW Parati',
        qtd: 1,
        custo: 115,
        venda: 350,
        total: 350,
        funcionarioId: 'f1',
        tipoMao: 'servico',
        comissaoPct: 15,
        comissaoSobreLucro: true,
        comissaoBase: 235
    }]
};
assert.strictEqual(cr.somaComissaoDocumento(venda, {
    orcamentos: [venda],
    caixa: [{ tipo: 'entrada', valor: 350, vendaId: 'vd-peca' }]
}, 'vendaId'), 35.25, 'venda direta usa a mesma conta de lucro');

console.log('comissao-lucro-peca: provas a-e ok');
