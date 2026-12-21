'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');
var tot = require('../js/caixa-totais.js');
var est = require('../js/caixa-estorno.js');

function dbProvaA() {
    return {
        atendimentos: [],
        orcamentos: [],
        caixa: [
            { id: 'e1', tipo: 'entrada', valor: 80, forma: 'Dinheiro', conta: 'balcao', criadoEm: '2026-12-10T10:00:00.000Z' },
            { id: 's1', tipo: 'saida', valor: 50, forma: 'Dinheiro', conta: 'balcao', criadoEm: '2026-12-11T10:00:00.000Z' }
        ],
        caixaBanco: [
            { id: 'e2', tipo: 'entrada', valor: 120, forma: 'PIX', conta: 'banco', criadoEm: '2026-12-12T10:00:00.000Z' }
        ],
        pendentes: [],
        fechamentosCaixa: [],
        caixaConfig: { inicialBalcao: 100, inicialBanco: 0 }
    };
}

var a = dbProvaA();
var painelA = tot.totaisCaixaUnico(a, { modo: 'aberto', incluirAbertura: true });
var periodoA = tot.totaisCaixaUnico(a, { modo: 'periodo', inicio: '2026-12-01', fim: '2026-12-21', incluirAbertura: true });
assert.strictEqual(painelA.entradas, 200, 'a) painel entradas 200');
assert.strictEqual(painelA.saidas, 50, 'a) painel saidas 50');
assert.strictEqual(painelA.saldo, 250, 'a) painel saldo 250');
assert.strictEqual(painelA.balcao.inicial, 100, 'a) abertura fica separada das entradas');
assert.strictEqual(periodoA.entradas, 200, 'a) relatorio entradas 200');
assert.strictEqual(periodoA.saidas, 50, 'a) relatorio saidas 50');
assert.strictEqual(periodoA.saldo, 250, 'a) relatorio saldo 250');
assert.strictEqual(periodoA.banco.entradas, 120, 'a) card banco usa a mesma funcao');

function fakeEl() {
    var el = {
        textContent: '',
        innerHTML: '',
        value: '',
        style: {},
        classList: { add: function () {}, remove: function () {}, toggle: function () {} },
        children: [],
        addEventListener: function () {},
        querySelectorAll: function () { return []; },
        querySelector: function () { return null; },
        appendChild: function (child) { el.children.push(child); return child; },
        remove: function () {},
        reset: function () {},
        hasAttribute: function () { return false; },
        getAttribute: function () { return null; },
        closest: function () { return null; }
    };
    return el;
}
var els = {};
function elById(id) {
    if (!els[id]) els[id] = fakeEl();
    return els[id];
}
var dbUi = dbProvaA();
var ctx = {
    console: console,
    document: {
        getElementById: elById,
        querySelectorAll: function () { return []; },
        addEventListener: function () {},
        createElement: function () { return fakeEl(); }
    },
    carregar: function () { return dbUi; },
    carregarMain: function () { return dbUi; },
    salvar: function () {},
    salvarMain: function () {},
    fmtData: function (iso) {
        var p = String(iso || '').slice(0, 10).split('-');
        if (p.length !== 3) return iso || '—';
        return p[2] + '/' + p[1] + '/' + p[0];
    },
    hojeISO: function () { return '2026-12-21'; },
    moeda: function (n) { return 'R$ ' + Number(n || 0).toFixed(2).replace('.', ','); },
    esc: function (s) { return String(s == null ? '' : s); },
    canalVendas: 'normal',
    toast: function () {},
    uid: function () { return 'uid-painel'; },
    parseMoeda: function () { return 0; },
    prompt: function () { return '12/2026'; },
    confirm: function () { return true; },
    dataISODia: function (ymd) {
        var d = String(ymd || '').slice(0, 10);
        return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
    },
    sincronizarOficinaNoCaixaEmpresa: function () { return false; },
    getEmpresa: function () { return { nome: 'Joninha' }; },
    htmlCabecalhoNotaEmpresa: function (emp, extra) { return String(extra || ''); },
    garantirExcluidos: function () { return { caixa: {}, caixaBanco: {}, pendentes: {} }; },
    aplicarExcluidosNaLista: function (lista) { return lista || []; }
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'caixa-estorno.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'caixa-totais.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'caixa.js'), 'utf8'), ctx);

var painelUi = ctx.totaisPainelCaixa(dbUi);
assert.strictEqual(painelUi.balcao.entradas + painelUi.banco.entradas, 200, 'a) painel e card somam entradas 200');
assert.strictEqual(painelUi.balcao.saidas + painelUi.banco.saidas, 50, 'a) painel e card somam saidas 50');
assert.strictEqual(painelUi.balcao.saldo + painelUi.banco.saldo, 250, 'a) painel e card saldo 250');
ctx.renderRelatorioCaixa();
function numeroMoeda(txt) {
    return Number(String(txt || '').replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.')) || 0;
}
assert.strictEqual(numeroMoeda(elById('relCxGeral').textContent), 250, 'a) relatorio saldo 250');
var docMes = ctx.montarHtmlRelatorioMensal('geral', '12/2026');
assert.ok(docMes && docMes.html.indexOf('R$ 200,00') >= 0, 'a) relatorio mensal mostra entradas 200');
assert.ok(docMes.html.indexOf('R$ 50,00') >= 0, 'a) relatorio mensal mostra saidas 50');
assert.ok(docMes.html.indexOf('R$ 250,00') >= 0, 'a) relatorio mensal mostra saldo 250');

var b = {
    atendimentos: [{
        id: 'os-b',
        total: 80,
        valorRecebido: 80,
        saldoAberto: 0,
        statusPagamento: 'PAGO',
        recebimentos: [{ id: 'rec-80', forma: 'Dinheiro', valor: 80 }]
    }],
    orcamentos: [],
    caixa: [{
        id: 'lanc-80',
        tipo: 'entrada',
        atendimentoId: 'os-b',
        recebimentoId: 'rec-80',
        valor: 80,
        forma: 'Dinheiro',
        conta: 'balcao',
        criadoEm: '2026-12-10T10:00:00.000Z'
    }],
    caixaBanco: [],
    pendentes: [],
    historicoEstornos: [],
    fechamentosCaixa: [],
    caixaConfig: { inicialBalcao: 0, inicialBanco: 0, osBloqueadasCaixa: {} }
};
var fechB = tot.registrarFechamentoCaixa(b, '2026-12-01', '2026-12-15', { id: 'fech-b', criadoEm: '2026-12-15T23:00:00.000Z' });
assert.strictEqual(fechB.ok, true, 'b) fecha o periodo');
var snapAntes = JSON.stringify(b.fechamentosCaixa[0]);
var rEst = est.estornarUmLancamento(b, 'lanc-80', {
    motivo: 'estorno antigo',
    quem: 'operador',
    quando: '2026-12-16T10:00:00.000Z',
    novoEstornoId: 'est-80'
});
assert.strictEqual(rEst.ok, true);
b.caixa.push({
    id: 'lanc-30',
    tipo: 'entrada',
    valor: 30,
    forma: 'Dinheiro',
    conta: 'balcao',
    criadoEm: '2026-12-16T12:00:00.000Z'
});
var abertoB = tot.totaisCaixaUnico(b, { modo: 'aberto', incluirAbertura: true });
assert.strictEqual(abertoB.entradas, 30, 'b) entrada nova de 30 aparece no periodo aberto');
assert.ok(abertoB.ajustesLista.some(function (x) { return x.id === 'lanc-80'; }), 'b) ajuste do antigo aparece explicito');
assert.strictEqual(JSON.stringify(b.fechamentosCaixa[0]), snapAntes, 'b) fechamento antigo nao muda');
assert.strictEqual(b.fechamentosCaixa[0].entradas, 80);

var c = dbProvaA();
var c1 = tot.registrarFechamentoCaixa(c, '2026-12-01', '2026-12-21', { id: 'fech-c1', criadoEm: '2026-12-21T18:00:00.000Z' });
var c2 = tot.registrarFechamentoCaixa(c, '2026-12-01', '2026-12-21', { id: 'fech-c2', criadoEm: '2026-12-21T19:00:00.000Z' });
assert.strictEqual(c1.ok, true);
assert.strictEqual(c2.ok, false);
assert.strictEqual(c2.codigo, 'duplicado');
assert.strictEqual(c.fechamentosCaixa.length, 1, 'c) fechar o mesmo periodo duas vezes gera um fechamento so');
var c3 = tot.registrarFechamentoCaixa(c, '2026-12-10', '2026-12-25', { id: 'fech-c3', criadoEm: '2026-12-25T18:00:00.000Z' });
assert.strictEqual(c3.ok, false);
assert.strictEqual(c3.codigo, 'sobreposto', 'c) periodo sobreposto e bloqueado');
assert.strictEqual(c.fechamentosCaixa.length, 1);

var d = {
    atendimentos: [{
        id: 'os-parcial',
        total: 200,
        valorRecebido: 120,
        saldoAberto: 80,
        statusPagamento: 'PARCIAL'
    }],
    orcamentos: [],
    pendentes: [
        { id: 'p-os', atendimentoId: 'os-parcial', status: 'aberto', valor: 80 },
        { id: 'p-pago', status: 'pago', valor: 40 },
        { id: 'p-canc', status: 'cancelado', valor: 50 },
        { id: 'p-solto', status: 'aberto', valor: 25 }
    ],
    caixa: [],
    caixaBanco: [],
    caixaConfig: {}
};
var contas = tot.totalContasReceber(d);
assert.strictEqual(contas.total, 105, 'd) contas a receber soma saldo da OS parcial + pendente solto');
assert.strictEqual(contas.itens.filter(function (x) { return x.id === 'os-parcial'; }).length, 1, 'd) nao duplica pendente de OS parcial');
assert.ok(!contas.itens.some(function (x) { return x.id === 'p-pago' || x.id === 'p-canc'; }), 'd) pago e cancelado ficam fora');

console.log('caixa-painel-fechamento: provas a-d ok');
