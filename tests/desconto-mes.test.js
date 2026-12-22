'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

require('../js/caixa-estorno.js');
require('../js/caixa-totais.js');
require('../js/comissao-regras.js');
var dm = require('../js/desconto-mes.js');

var PER = { inicio: '2026-12-01', fim: '2026-12-31' };

function osBase(extra) {
    return Object.assign({
        id: 'os-1',
        status: 'Entregue',
        statusPagamento: 'PAGO',
        entrada: '2026-12-10',
        totalBruto: 50000,
        total: 49000,
        valorRecebido: 49000,
        descontoReais: 1000,
        itens: [{ tipo: 'peca', valor: 50000, qtd: 1 }]
    }, extra || {});
}

function dbDe(docs, caixa) {
    return {
        atendimentos: docs.atendimentos || [],
        orcamentos: docs.orcamentos || [],
        caixa: caixa || [],
        caixaBanco: []
    };
}

function ler(rel) {
    return fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
}

/* a) mês com bruto 50.000 e desconto 1.000 mostra líquido 49.000 nas três telas */
var osA = osBase();
var dbA = dbDe({ atendimentos: [osA] }, [{
    id: 'cx-a',
    tipo: 'entrada',
    valor: 49000,
    atendimentoId: 'os-1',
    competencia: '2026-12-10'
}]);
var mesA = dm.resumoDescontoPeriodo(dbA, PER);
assert.strictEqual(mesA.bruto, 50000, 'a) bruto 50000');
assert.strictEqual(mesA.desconto, 1000, 'a) desconto 1000');
assert.strictEqual(mesA.liquido, 49000, 'a) liquido 49000');

var html = ler('index.html');
var appJs = ler('js/app.js');
assert.ok(html.indexOf('id="kpiInicioBrutoMes"') >= 0 && html.indexOf('id="kpiInicioDescontoMes"') >= 0 && html.indexOf('id="kpiInicioLiquidoMes"') >= 0, 'a) painel tem os tres cards');
assert.ok(html.indexOf('id="kpiHistBrutoMes"') >= 0 && html.indexOf('id="kpiHistDescontoMes"') >= 0 && html.indexOf('id="kpiHistLiquidoMes"') >= 0, 'a) historico tem os tres cards');
assert.ok(html.indexOf('id="rofGerBrutoMes"') >= 0 && html.indexOf('id="rofGerDescontoMes"') >= 0 && html.indexOf('id="rofGerLiquidoMes"') >= 0, 'a) relatorio tem os tres cards');
assert.ok(html.indexOf('js/desconto-mes.js') >= 0, 'a) a conta unica entra no sistema');
assert.ok(appJs.indexOf("bruto: 'kpiInicioBrutoMes'") >= 0, 'a) painel usa a conta unica');
assert.ok(appJs.indexOf("bruto: 'kpiHistBrutoMes'") >= 0, 'a) historico usa a conta unica');
assert.ok(appJs.indexOf("bruto: 'rofGerBrutoMes'") >= 0, 'a) relatorio usa a conta unica');
assert.ok(appJs.indexOf('geral: mes.liquido') >= 0, 'a) resumo geral do historico usa o liquido');
assert.ok(appJs.indexOf('Líquido (bruto − desconto)') >= 0, 'a) resumo geral mostra a linha do liquido');

var els = {
    kpiInicioBrutoMes: { textContent: '' },
    kpiInicioDescontoMes: { textContent: '' },
    kpiInicioLiquidoMes: { textContent: '' },
    kpiHistBrutoMes: { textContent: '' },
    kpiHistDescontoMes: { textContent: '' },
    kpiHistLiquidoMes: { textContent: '' },
    rofGerBrutoMes: { textContent: '' },
    rofGerDescontoMes: { textContent: '' },
    rofGerLiquidoMes: { textContent: '' }
};
var ctx = {
    document: {
        getElementById: function (id) { return els[id] || null; }
    },
    moeda: function (n) { return 'R$ ' + Number(n).toFixed(2); },
    resumoDescontoPeriodo: dm.resumoDescontoPeriodo,
    hojeISO: function () { return '2026-12-22'; }
};
vm.createContext(ctx);
vm.runInContext(ler('js/desconto-mes.js'), ctx);
vm.runInContext(
    'function periodoMesCorrenteDesconto(){ var hoje = hojeISO(); return { inicio: hoje.slice(0,7)+"-01", fim: hoje }; }\n' +
    'function pintarResumoDescontoMes(db, periodo, ids) {\n' +
    '  var r = resumoDescontoPeriodo(db || {}, periodo);\n' +
    '  document.getElementById(ids.bruto).textContent = moeda(r.bruto);\n' +
    '  document.getElementById(ids.desconto).textContent = moeda(r.desconto);\n' +
    '  document.getElementById(ids.liquido).textContent = moeda(r.liquido);\n' +
    '  return r;\n' +
    '}',
    ctx
);
ctx.pintarResumoDescontoMes(dbA, PER, { bruto: 'kpiInicioBrutoMes', desconto: 'kpiInicioDescontoMes', liquido: 'kpiInicioLiquidoMes' });
ctx.pintarResumoDescontoMes(dbA, PER, { bruto: 'kpiHistBrutoMes', desconto: 'kpiHistDescontoMes', liquido: 'kpiHistLiquidoMes' });
ctx.pintarResumoDescontoMes(dbA, PER, { bruto: 'rofGerBrutoMes', desconto: 'rofGerDescontoMes', liquido: 'rofGerLiquidoMes' });
assert.strictEqual(els.kpiInicioLiquidoMes.textContent, 'R$ 49000.00', 'a) painel liquido 49000');
assert.strictEqual(els.kpiHistLiquidoMes.textContent, els.kpiInicioLiquidoMes.textContent, 'a) historico igual ao painel');
assert.strictEqual(els.rofGerLiquidoMes.textContent, els.kpiInicioLiquidoMes.textContent, 'a) relatorio igual ao painel');
assert.strictEqual(els.kpiInicioBrutoMes.textContent, els.kpiHistBrutoMes.textContent);
assert.strictEqual(els.kpiInicioDescontoMes.textContent, els.rofGerDescontoMes.textContent);

/* b) desconto em percentual e em reais somam certo */
var osB = osBase({
    id: 'os-b',
    totalBruto: 1000,
    total: 855,
    valorRecebido: 855,
    descontoReais: 50,
    descontoPerc: 10,
    descontoPercValor: 0,
    itens: [{ tipo: 'peca', valor: 1000, qtd: 1 }]
});
assert.strictEqual(dm.valorDescontoDocumento(1000, osB), 145, 'b) 50 reais + 10% depois = 145');
var dbB = dbDe({ atendimentos: [osB] }, [{
    id: 'cx-b', tipo: 'entrada', valor: 855, atendimentoId: 'os-b', competencia: '2026-12-11'
}]);
var mesB = dm.resumoDescontoPeriodo(dbB, PER);
assert.strictEqual(mesB.bruto, 1000, 'b) bruto');
assert.strictEqual(mesB.desconto, 145, 'b) desconto somado');
assert.strictEqual(mesB.liquido, 855, 'b) liquido');

var vendaB = {
    id: 'vd-b',
    tipo: 'VENDA',
    statusPagamento: 'PAGO',
    dataEmissao: '2026-12-12',
    subtotal: 2000,
    total: 1700,
    valorRecebido: 1700,
    descontoReais: 100,
    descontoPerc: 10,
    descontoPercValor: 190,
    itens: [{ origem: 'peca', total: 2000, qtd: 1, venda: 2000 }]
};
assert.strictEqual(dm.valorDescontoDocumento(2000, vendaB), 290, 'b) reais + percentual ja convertido');

/* c) orçamento e cancelada fora da soma */
var orc = {
    id: 'orc-1',
    tipo: 'ORCAMENTO',
    statusPagamento: 'PAGO',
    dataEmissao: '2026-12-08',
    subtotal: 8000,
    total: 8000,
    valorRecebido: 8000,
    descontoReais: 500
};
var canc = osBase({
    id: 'os-c',
    cancelado: true,
    statusPagamento: 'CANCELADO',
    totalBruto: 3000,
    total: 3000,
    valorRecebido: 0,
    descontoReais: 200
});
var dbC = dbDe({
    atendimentos: [osA, canc],
    orcamentos: [orc]
}, [
    { id: 'cx-a', tipo: 'entrada', valor: 49000, atendimentoId: 'os-1', competencia: '2026-12-10' },
    { id: 'cx-c', tipo: 'entrada', valor: 2800, atendimentoId: 'os-c', competencia: '2026-12-09', estornado: true }
]);
var mesC = dm.resumoDescontoPeriodo(dbC, PER);
assert.strictEqual(mesC.bruto, 50000, 'c) orcamento e cancelada fora do bruto');
assert.strictEqual(mesC.desconto, 1000, 'c) orcamento e cancelada fora do desconto');
assert.strictEqual(mesC.liquido, 49000, 'c) liquido so da OS valida');

var estornada = osBase({
    id: 'os-est',
    totalBruto: 2000,
    total: 2000,
    valorRecebido: 0,
    descontoReais: 100
});
var dbEst = dbDe({ atendimentos: [osA, estornada] }, [
    { id: 'cx-a', tipo: 'entrada', valor: 49000, atendimentoId: 'os-1', competencia: '2026-12-10' },
    { id: 'cx-est', tipo: 'entrada', valor: 1900, atendimentoId: 'os-est', competencia: '2026-12-10', estornado: true }
]);
var mesEst = dm.resumoDescontoPeriodo(dbEst, PER);
assert.strictEqual(mesEst.desconto, 1000, 'c) documento so com recebimento estornado fica fora');

/* d) parcial de metade conta metade do desconto */
var osD = osBase({
    id: 'os-d',
    statusPagamento: 'PARCIAL',
    totalBruto: 1000,
    total: 900,
    valorRecebido: 450,
    descontoReais: 100,
    itens: [{ tipo: 'peca', valor: 1000, qtd: 1 }]
});
var dbD = dbDe({ atendimentos: [osD] }, [{
    id: 'cx-d', tipo: 'entrada', valor: 450, atendimentoId: 'os-d', competencia: '2026-12-15'
}]);
var mesD = dm.resumoDescontoPeriodo(dbD, PER);
assert.strictEqual(mesD.bruto, 500, 'd) metade do bruto');
assert.strictEqual(mesD.desconto, 50, 'd) metade do desconto');
assert.strictEqual(mesD.liquido, 450, 'd) liquido igual ao recebido');

var osD0 = osBase({
    id: 'os-d0',
    statusPagamento: 'EM ABERTO',
    totalBruto: 1000,
    total: 900,
    valorRecebido: 0,
    descontoReais: 100
});
var mesD0 = dm.resumoDescontoPeriodo(dbDe({ atendimentos: [osD0] }, []), PER);
assert.strictEqual(mesD0.desconto, 0, 'd) sem receber nao conta o desconto inteiro');

/* e) mês sem desconto mostra desconto zero e líquido igual ao bruto */
var osE = osBase({
    id: 'os-e',
    totalBruto: 1200,
    total: 1200,
    valorRecebido: 1200,
    descontoReais: 0,
    descontoPerc: 0,
    itens: [{ tipo: 'peca', valor: 1200, qtd: 1 }]
});
var dbE = dbDe({ atendimentos: [osE] }, [{
    id: 'cx-e', tipo: 'entrada', valor: 1200, atendimentoId: 'os-e', competencia: '2026-12-18'
}]);
var mesE = dm.resumoDescontoPeriodo(dbE, PER);
assert.strictEqual(mesE.bruto, 1200, 'e) bruto');
assert.strictEqual(mesE.desconto, 0, 'e) desconto zero');
assert.strictEqual(mesE.liquido, 1200, 'e) liquido igual ao bruto');

/* competência do mês, documento antigo intacto, caixa intacto */
var osVelha = osBase({
    id: 'os-old',
    entrada: '2026-11-20',
    descontoReais: 80,
    totalBruto: 800,
    total: 720,
    valorRecebido: 720
});
var caixaAntes = JSON.stringify(dbA.caixa);
var osAntes = JSON.stringify(osA);
var dbOld = dbDe({ atendimentos: [osA, osVelha] }, [
    { id: 'cx-a', tipo: 'entrada', valor: 49000, atendimentoId: 'os-1', competencia: '2026-12-10' },
    { id: 'cx-old', tipo: 'entrada', valor: 720, atendimentoId: 'os-old', competencia: '2026-11-20' }
]);
var mesOld = dm.resumoDescontoPeriodo(dbOld, PER);
assert.strictEqual(mesOld.desconto, 1000, 'desconto de novembro nao entra em dezembro');
assert.strictEqual(JSON.stringify(osA), osAntes, 'nao reescreve documento antigo');
assert.strictEqual(JSON.stringify(dbA.caixa), caixaAntes, 'nao mexe no caixa');

var antigoSemCaixa = osBase({
    id: 'os-legado',
    descontoReais: 40,
    descontoPerc: 0,
    totalBruto: 400,
    total: 360,
    valorRecebido: 360
});
var mesLegado = dm.resumoDescontoPeriodo(dbDe({ atendimentos: [antigoSemCaixa] }, []), PER);
assert.strictEqual(mesLegado.desconto, 40, 'desconto antigo ja gravado entra como esta');
assert.strictEqual(antigoSemCaixa.descontoReais, 40, 'campo antigo permanece');

console.log('desconto-mes: provas a-e ok');
