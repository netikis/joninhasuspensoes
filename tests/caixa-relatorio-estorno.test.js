'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');
var est = require('../js/caixa-estorno.js');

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

var db = {
    atendimentos: [{
        id: 'os-rel',
        placa: 'REL1A23',
        clienteNome: 'Cliente Relatorio',
        total: 200,
        valorRecebido: 200,
        saldoAberto: 0,
        statusPagamento: 'PAGO',
        canalRecebimento: 'oficial',
        recebimentos: [
            { id: 'rec-80', forma: 'Dinheiro', valor: 80 },
            { id: 'rec-120', forma: 'PIX', valor: 120 }
        ]
    }],
    orcamentos: [],
    caixa: [
        {
            id: 'lanc-80',
            tipo: 'entrada',
            atendimentoId: 'os-rel',
            recebimentoId: 'rec-80',
            valor: 80,
            forma: 'Dinheiro',
            conta: 'balcao',
            descricao: 'Entrada R$ 80',
            criadoEm: '2026-12-10T12:00:00.000Z'
        },
        {
            id: 'desp-30',
            tipo: 'saida',
            valor: 30,
            forma: 'Dinheiro',
            conta: 'balcao',
            descricao: 'Despesa estornada',
            criadoEm: '2026-12-11T12:00:00.000Z',
            estornado: true
        },
        {
            id: 'est-desp-30',
            tipo: 'estorno',
            estornoDe: 'desp-30',
            valor: 30,
            forma: 'Dinheiro',
            conta: 'balcao',
            descricao: 'Estorno de despesa',
            criadoEm: '2026-12-11T13:00:00.000Z'
        }
    ],
    caixaBanco: [{
        id: 'lanc-120',
        tipo: 'entrada',
        atendimentoId: 'os-rel',
        recebimentoId: 'rec-120',
        valor: 120,
        forma: 'PIX',
        conta: 'banco',
        descricao: 'PIX R$ 120',
        criadoEm: '2026-12-12T12:00:00.000Z'
    }],
    pendentes: [{
        id: 'pend-canc',
        status: 'cancelado',
        valor: 50,
        cliente: 'Cliente Relatorio',
        descricao: 'Conta cancelada com valor',
        criadoEm: '2026-12-10T12:00:00.000Z'
    }],
    historicoEstornos: [],
    caixaConfig: { osBloqueadasCaixa: {} },
    fechamentosCaixa: []
};

var meta = {
    motivo: 'teste relatorio',
    quem: 'operador',
    quando: '2026-12-13T12:00:00.000Z',
    novoEstornoId: 'est-80'
};
var rEst = est.estornarUmLancamento(db, 'lanc-80', meta);
assert.strictEqual(rEst.ok, true, 'estorno da entrada de R$ 80');
assert.ok(db.caixa.some(function (l) { return l.id === 'lanc-80' && l.estornado === true; }), 'original estornado permanece gravado');
assert.ok(db.caixa.some(function (l) { return l.estornoDe === 'lanc-80' && Number(l.valor) === 80; }), 'registro de estorno permanece gravado');
assert.ok(db.historicoEstornos.length >= 1, 'historico de estorno permanece gravado');

var ctx = {
    console: console,
    document: {
        getElementById: elById,
        querySelectorAll: function () { return []; },
        addEventListener: function () {},
        createElement: function () { return fakeEl(); }
    },
    carregar: function () { return db; },
    carregarMain: function () { return db; },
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
    uid: function () { return 'uid-teste'; },
    parseMoeda: function () { return 0; },
    prompt: function () { return null; },
    confirm: function () { return false; }
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'caixa-estorno.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'caixa-totais.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'caixa.js'), 'utf8'), ctx);

var itens = ctx.coletarItensRelatorioMensal(db, 'geral', '12/2026');
var mont = ctx.montarHtmlSecoesRelatorioMes(itens, 'geral');
assert.strictEqual(mont.totEntradas, 120, 'relatorio mensal soma R$ 120 de entrada, nao R$ 200 nem R$ 280');
assert.notStrictEqual(mont.totEntradas, 200);
assert.notStrictEqual(mont.totEntradas, 280);
assert.strictEqual(mont.totSaidas, 0, 'despesa estornada nao entra no total de saidas');
assert.ok(!itens.some(function (it) { return it.natureza === 'PENDENTE' && Number(it.valor) === 50; }), 'pendente cancelado com valor nao entra no relatorio');
assert.ok(!itens.some(function (it) { return it.natureza === 'ENTRADA' && Number(it.valor) === 80; }), 'relatorio mensal nao lista o original estornado nem o estorno');

var arvore = ctx.montarArvoreCaixaDados(db);
var pasta = arvore['2026'] && arvore['2026']['Dezembro'];
assert.ok(pasta, 'pasta de dezembro existe');
var totPastaE = (pasta.entradas || []).reduce(function (s, x) { return s + (Number(x.valor) || 0); }, 0);
var totPastaS = (pasta.saidas || []).reduce(function (s, x) { return s + (Number(x.valor) || 0); }, 0);
var totPastaP = (pasta.pendentes || []).reduce(function (s, x) { return s + (Number(x.valor) || 0); }, 0);
assert.strictEqual(totPastaE, 120, 'pastas somam R$ 120 de entrada, nao R$ 200 nem R$ 280');
assert.notStrictEqual(totPastaE, 200);
assert.notStrictEqual(totPastaE, 280);
assert.strictEqual(totPastaS, 0, 'pastas nao somam despesa estornada');
assert.ok(!(pasta.pendentes || []).some(function (x) { return Number(x.valor) === 50; }), 'pastas nao listam pendente cancelado');

ctx.renderRelatorioCaixa();
function numeroMoeda(txt) {
    return Number(String(txt || '').replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.')) || 0;
}
var saldoBalcao = numeroMoeda(elById('relCxBalcao').textContent);
var saldoBanco = numeroMoeda(elById('relCxBanco').textContent);
var saldoGeral = numeroMoeda(elById('relCxGeral').textContent);
var pendResumo = numeroMoeda(elById('relCxPend').textContent);
assert.strictEqual(saldoBalcao, 0, 'resumo do balcao nao soma a entrada estornada');
assert.strictEqual(saldoBanco, 120, 'resumo do banco soma o PIX ativo');
assert.strictEqual(saldoGeral, 120, 'resumo geral soma R$ 120, nao R$ 200 nem R$ 280');
assert.notStrictEqual(saldoGeral, 200);
assert.notStrictEqual(saldoGeral, 280);
assert.notStrictEqual(pendResumo, 50, 'resumo nao soma so o pendente cancelado');
assert.ok(pendResumo !== 50 && pendResumo !== 130, 'resumo nao inclui o pendente cancelado de R$ 50');

var linhasResumo = elById('tabelaRelCx').children;
var totResumoEntrada = 0;
linhasResumo.forEach(function (tr) {
    var html = String(tr.innerHTML || '');
    if (html.indexOf('>entrada<') >= 0 || html.indexOf('>entrada</td>') >= 0) {
        var m = html.match(/R\$\s*([\d.,]+)/);
        if (m) totResumoEntrada += Number(m[1].replace(/\./g, '').replace(',', '.')) || 0;
    }
    assert.ok(html.indexOf('estorno') < 0, 'resumo nao lista registro de estorno');
});
assert.strictEqual(totResumoEntrada, 120, 'tabela de resumo soma R$ 120 de entrada');

assert.ok(db.caixa.some(function (l) { return l.id === 'lanc-80' && l.estornado === true; }), 'historico: original continua no caixa');
assert.ok(db.caixa.some(function (l) { return l.estornoDe === 'lanc-80'; }), 'historico: registro de estorno continua no caixa');

console.log('caixa-relatorio-estorno: R$ 120 ok');
