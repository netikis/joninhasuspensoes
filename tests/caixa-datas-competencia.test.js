'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');
var tot = require('../js/caixa-totais.js');

assert.strictEqual(process.env.TZ, 'America/Sao_Paulo', 'rode com TZ=America/Sao_Paulo');

var INSTANTE_21H30 = '2026-12-22T00:30:00.000Z';
var INSTANTE_31_22H = '2027-01-01T01:00:00.000Z';
var INSTANTE_31_2359 = '2027-01-01T02:59:00.000Z';

assert.strictEqual(tot.dataLocalSaoPaulo(INSTANTE_21H30), '2026-12-21');
assert.strictEqual(tot.dataLocalSaoPaulo(INSTANTE_31_22H), '2026-12-31');
assert.strictEqual(tot.dataLocalSaoPaulo(INSTANTE_31_2359), '2026-12-31');

var antigo = { id: 'old-1', tipo: 'entrada', valor: 40, criadoEm: INSTANTE_21H30 };
assert.strictEqual(tot.competenciaLancamento(antigo), '2026-12-21', 'antigo sem competencia usa criadoEm no fuso local');
assert.strictEqual(antigo.competencia, undefined, 'nao reescreve lancamento antigo');

var novo = { id: 'new-1', tipo: 'entrada', valor: 40, criadoEm: INSTANTE_21H30 };
tot.gravarCompetenciaLancamento(novo);
assert.strictEqual(novo.competencia, '2026-12-21', 'lancamento novo grava competencia local');
assert.strictEqual(novo.criadoEm, INSTANTE_21H30, 'criadoEm continua o instante real');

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

function dbNoite() {
    return {
        atendimentos: [],
        orcamentos: [],
        caixa: [{
            id: 'ent-2130',
            tipo: 'entrada',
            valor: 150,
            forma: 'Dinheiro',
            conta: 'balcao',
            descricao: 'Entrada 21h30',
            criadoEm: INSTANTE_21H30
        }],
        caixaBanco: [],
        pendentes: [],
        fechamentosCaixa: [],
        caixaConfig: { inicialBalcao: 0, inicialBanco: 0 }
    };
}

var dbA = dbNoite();
var ctx = {
    console: console,
    document: {
        getElementById: elById,
        querySelectorAll: function () { return []; },
        addEventListener: function () {},
        createElement: function () { return fakeEl(); }
    },
    carregar: function () { return dbA; },
    carregarMain: function () { return dbA; },
    salvar: function () {},
    salvarMain: function () {},
    fmtData: function (iso) {
        var d = tot.dataLocalSaoPaulo(iso) || String(iso || '');
        var p = String(d).slice(0, 10).split('-');
        if (p.length !== 3) return iso || '—';
        return p[2] + '/' + p[1] + '/' + p[0];
    },
    hojeISO: function () { return '2026-12-21'; },
    moeda: function (n) { return 'R$ ' + Number(n || 0).toFixed(2).replace('.', ','); },
    esc: function (s) { return String(s == null ? '' : s); },
    canalVendas: 'normal',
    toast: function () {},
    uid: function () { return 'uid-comp'; },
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

assert.strictEqual(ctx.dataLancISO(dbA.caixa[0]), '2026-12-21', 'a) painel/lista usa 21/12');
assert.strictEqual(ctx.fmtDataLancamento(dbA.caixa[0]), '21/12/2026', 'a) data mostrada e 21/12');
var painelDia = tot.totaisCaixaUnico(dbA, { modo: 'periodo', inicio: '2026-12-21', fim: '2026-12-21', incluirAbertura: false });
var painelDiaSeguinte = tot.totaisCaixaUnico(dbA, { modo: 'periodo', inicio: '2026-12-22', fim: '2026-12-22', incluirAbertura: false });
assert.strictEqual(painelDia.entradas, 150, 'a) entra no dia 21/12');
assert.strictEqual(painelDiaSeguinte.entradas, 0, 'a) nao cai em 22/12');
var kpiMes = tot.totaisCaixaUnico(dbA, { modo: 'periodo', inicio: '2026-12-01', fim: '2026-12-21', incluirAbertura: false });
assert.strictEqual(kpiMes.entradas, 150, 'a) KPI do mes ate 21/12 soma a entrada');
var itensA = ctx.coletarItensRelatorioMensal(dbA, 'geral', '12/2026');
assert.ok(itensA.some(function (it) { return it.descricao === 'Entrada 21h30' && it.data === '21/12/2026'; }), 'a) relatorio mensal mostra 21/12');
var pastaA = ctx.montarArvoreCaixaDados(dbA);
assert.ok(pastaA['2026'] && pastaA['2026']['Dezembro'], 'a) pasta de dezembro existe');
assert.ok(pastaA['2026']['Dezembro'].entradas.some(function (it) { return it.data === '21/12/2026' && Number(it.valor) === 150; }), 'a) pasta mostra 21/12');
var htmlA = ctx.montarHtmlRelatorioMensal('geral', '12/2026');
assert.ok(htmlA && htmlA.html.indexOf('21/12/2026') >= 0, 'a) html do relatorio traz 21/12');

var dbB = {
    atendimentos: [],
    orcamentos: [],
    caixa: [{
        id: 'ent-3112',
        tipo: 'entrada',
        valor: 90,
        forma: 'Dinheiro',
        conta: 'balcao',
        descricao: 'Entrada 31/12 22h',
        criadoEm: INSTANTE_31_22H
    }, {
        id: 'sai-3112',
        tipo: 'saida',
        valor: 10,
        forma: 'Dinheiro',
        conta: 'balcao',
        descricao: 'Despesa 31/12 23h59',
        criadoEm: INSTANTE_31_2359
    }],
    caixaBanco: [],
    pendentes: [],
    fechamentosCaixa: [],
    caixaConfig: { inicialBalcao: 0, inicialBanco: 0 }
};
var dez = tot.totaisCaixaUnico(dbB, { modo: 'periodo', inicio: '2026-12-01', fim: '2026-12-31', incluirAbertura: false });
var jan = tot.totaisCaixaUnico(dbB, { modo: 'periodo', inicio: '2027-01-01', fim: '2027-01-31', incluirAbertura: false });
assert.strictEqual(dez.entradas, 90, 'b) dezembro soma a entrada de 31/12 22h');
assert.strictEqual(dez.saidas, 10, 'b) dezembro soma a despesa de 31/12 23h59');
assert.strictEqual(jan.entradas, 0, 'b) janeiro nao soma a entrada de 31/12');
assert.strictEqual(jan.saidas, 0, 'b) janeiro nao soma a despesa de 31/12');
ctx.carregar = function () { return dbB; };
ctx.carregarMain = function () { return dbB; };
var itensDez = ctx.coletarItensRelatorioMensal(dbB, 'geral', '12/2026');
var itensJan = ctx.coletarItensRelatorioMensal(dbB, 'geral', '01/2027');
assert.ok(itensDez.some(function (it) { return it.descricao === 'Entrada 31/12 22h'; }), 'b) relatorio de dezembro inclui 31/12');
assert.ok(!itensJan.some(function (it) { return it.descricao === 'Entrada 31/12 22h'; }), 'b) relatorio de janeiro nao inclui 31/12');
var pastaB = ctx.montarArvoreCaixaDados(dbB);
assert.ok(pastaB['2026'] && pastaB['2026']['Dezembro'], 'b) pasta de dezembro');
assert.ok(!(pastaB['2027'] && pastaB['2027']['Janeiro'] && pastaB['2027']['Janeiro'].entradas.length), 'b) pasta de janeiro nao recebe 31/12');
assert.strictEqual(tot.coletarLancamentosPeriodo(dbB, '2026-12-01', '2026-12-31').ids.indexOf('ent-3112') >= 0, true, 'b) fechamento de dezembro inclui 31/12');
assert.strictEqual(tot.coletarLancamentosPeriodo(dbB, '2027-01-01', '2027-01-31').ids.indexOf('ent-3112') >= 0, false, 'b) fechamento de janeiro nao inclui 31/12');

function extrairFuncao(src, nome) {
    var marca = 'function ' + nome + '(';
    var i = src.indexOf(marca);
    assert.ok(i >= 0, 'funcao ' + nome + ' existe em app.js');
    var jFn = src.indexOf('\nfunction ', i + marca.length);
    var jWin = src.indexOf('\nwindow.', i + marca.length);
    var j = src.length;
    if (jFn >= 0) j = Math.min(j, jFn);
    if (jWin >= 0) j = Math.min(j, jWin);
    return src.slice(i, j);
}
var appSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
var dbC = {
    atendimentos: [{
        id: 'os-parc',
        saida: '2026-12-10',
        recebidoEm: '2026-12-10T12:00:00.000',
        recebimentos: [
            { id: 'rec-1', forma: 'Dinheiro', valor: 50, em: '2026-12-10T12:00:00.000' },
            { id: 'rec-2', forma: 'PIX', valor: 70, em: '2026-12-18T12:00:00.000' }
        ]
    }],
    orcamentos: [],
    caixa: [{
        id: 'parc-1',
        tipo: 'entrada',
        atendimentoId: 'os-parc',
        recebimentoId: 'rec-1',
        valor: 50,
        forma: 'Dinheiro',
        conta: 'balcao',
        competencia: '2026-12-10',
        pagoEm: '2026-12-10',
        data: '2026-12-10',
        criadoEm: '2026-12-10T15:00:00.000Z',
        osResumo: { saida: '2026-12-10' }
    }],
    caixaBanco: [{
        id: 'parc-2',
        tipo: 'entrada',
        atendimentoId: 'os-parc',
        recebimentoId: 'rec-2',
        valor: 70,
        forma: 'PIX',
        conta: 'banco',
        competencia: '2026-12-18',
        pagoEm: '2026-12-18',
        data: '2026-12-18',
        criadoEm: '2026-12-18T15:00:00.000Z',
        osResumo: { saida: '2026-12-10' }
    }],
    pendentes: []
};
var internoVazio = { atendimentos: [], caixa: [], caixaBanco: [], pendentes: [] };
var ctxOs = {
    console: console,
    dataISODia: function (ymd) {
        var d = String(ymd || '').slice(0, 10);
        return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
    },
    isoComDataLocal: function (ymd) { return String(ymd).slice(0, 10) + 'T12:00:00.000'; },
    dataLocalSaoPaulo: tot.dataLocalSaoPaulo,
    competenciaLancamento: tot.competenciaLancamento,
    alterarCompetenciaLancamento: tot.alterarCompetenciaLancamento,
    carregarMain: function () { return dbC; },
    salvarMain: function () {},
    carregarInternoRaw: function () { return internoVazio; },
    salvarInternoRaw: function () {},
    agendarSyncAutomatico: function () {},
    lancamentoAtivoNoCaixa: function (x) { return !!(x && x.estornado !== true && !x.estornoDe); }
};
ctxOs.window = ctxOs;
vm.createContext(ctxOs);
vm.runInContext(extrairFuncao(appSrc, 'moverLancamentosOsParaData'), ctxOs);
vm.runInContext(extrairFuncao(appSrc, 'editarDataPagamentoLancamento'), ctxOs);

ctxOs.moverLancamentosOsParaData('os-parc', '2026-12-21', null);
assert.strictEqual(tot.competenciaLancamento(dbC.caixa[0]), '2026-12-10', 'c) parcial 1 permanece em 10/12');
assert.strictEqual(tot.competenciaLancamento(dbC.caixaBanco[0]), '2026-12-18', 'c) parcial 2 permanece em 18/12');
assert.strictEqual(dbC.caixa[0].criadoEm, '2026-12-10T15:00:00.000Z', 'c) criadoEm da parcial 1 nao muda');
assert.strictEqual(dbC.caixaBanco[0].criadoEm, '2026-12-18T15:00:00.000Z', 'c) criadoEm da parcial 2 nao muda');
assert.strictEqual(dbC.caixa[0].pagoEm, '2026-12-10');
assert.strictEqual(dbC.caixaBanco[0].pagoEm, '2026-12-18');

var editD = ctxOs.editarDataPagamentoLancamento('parc-1', '2026-12-20');
assert.strictEqual(editD.ok, true, 'd) edicao explicita da parcial 1');
assert.strictEqual(tot.competenciaLancamento(dbC.caixa[0]), '2026-12-20', 'd) so a parcial 1 muda de dia');
assert.strictEqual(tot.competenciaLancamento(dbC.caixaBanco[0]), '2026-12-18', 'd) parcial 2 permanece em 18/12');
assert.strictEqual(dbC.atendimentos[0].recebimentos[0].em, '2026-12-20T12:00:00.000', 'd) recebimento 1 acompanha a data editada');
assert.strictEqual(dbC.atendimentos[0].recebimentos[1].em, '2026-12-18T12:00:00.000', 'd) recebimento 2 nao muda');
assert.strictEqual(dbC.caixa[0].criadoEm, '2026-12-10T15:00:00.000Z', 'd) criadoEm da parcial 1 continua o instante original');

console.log('caixa-datas-competencia: provas a-d ok');
