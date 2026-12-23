'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
require('../js/caixa-estorno.js');
var tot = require('../js/caixa-totais.js');

function ler(rel) {
    return fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
}

function dbFechamentoDez() {
    var db = {
        atendimentos: [],
        orcamentos: [],
        caixa: [
            { id: 'bal-100', tipo: 'entrada', valor: 100, forma: 'Dinheiro', conta: 'balcao', competencia: '2026-12-01', criadoEm: '2026-12-01T10:00:00.000Z' },
            { id: 'bal-depois', tipo: 'entrada', valor: 200, forma: 'Dinheiro', conta: 'balcao', competencia: '2026-12-10', criadoEm: '2026-12-10T12:00:00.000Z' },
            { id: 'bal-sai', tipo: 'saida', valor: 20, forma: 'Dinheiro', conta: 'balcao', competencia: '2026-12-11', criadoEm: '2026-12-11T12:00:00.000Z' }
        ],
        caixaBanco: [
            { id: 'bk-150', tipo: 'entrada', valor: 150, forma: 'PIX', conta: 'banco', competencia: '2026-12-01', criadoEm: '2026-12-01T10:05:00.000Z' },
            { id: 'bk-60', tipo: 'entrada', valor: 60, forma: 'PIX', conta: 'banco', competencia: '2026-12-01', criadoEm: '2026-12-01T10:10:00.000Z' },
            { id: 'bk-400', tipo: 'entrada', valor: 400, forma: 'PIX', conta: 'banco', competencia: '2026-12-01', criadoEm: '2026-12-01T10:15:00.000Z' },
            { id: 'bk-625', tipo: 'entrada', valor: 625, forma: 'PIX', conta: 'banco', competencia: '2026-12-01', criadoEm: '2026-12-01T10:20:00.000Z' },
            { id: 'bk-depois', tipo: 'entrada', valor: 500, forma: 'PIX', conta: 'banco', competencia: '2026-12-12', criadoEm: '2026-12-12T12:00:00.000Z' }
        ],
        pendentes: [],
        fechamentosCaixa: [],
        caixaConfig: { inicialBalcao: 0, inicialBanco: 0 }
    };
    var fech = tot.registrarFechamentoCaixa(db, '2026-12-01', '2026-12-01', {
        id: 'fech-0112',
        criadoEm: '2026-12-01T14:33:00.000Z'
    });
    assert.strictEqual(fech.ok, true, 'fechamento de 01/12 gravado no mock');
    return db;
}

var html = ler('index.html');
var appJs = ler('js/app.js');
var caixaJs = ler('js/caixa.js');
assert.ok(html.indexOf('Entradas do mês') >= 0, 'painel rotula entradas do mes');
assert.ok(html.indexOf('Saldo real') >= 0, 'painel rotula saldo real');
assert.ok(html.indexOf('id="cxTotaisAlinhados"') >= 0 && html.indexOf('id="bkTotaisAlinhados"') >= 0, 'caixas mostram os dois totais');
assert.ok(appJs.indexOf('Entradas do mês — ') >= 0, 'painel explica o periodo do mes');
assert.ok(caixaJs.indexOf('pintarTotaisAlinhadosCaixa') >= 0);
assert.ok(ler('js/caixa-totais.js').indexOf('totaisCaixaUnico(db, { modo: \'periodo\'') >= 0);
assert.ok(ler('js/caixa-totais.js').indexOf('totaisCaixaUnico(db, { modo: \'aberto\'') >= 0);

/* a) fechamento 01/12 com 100 balcao e 1235 banco; mes bate com o painel; aberto = mes - 1335 */
var dbA = dbFechamentoDez();
var alA = tot.totaisAlinhadosCaixa(dbA, '2026-12-23');
var painelMes = tot.totaisCaixaUnico(dbA, { modo: 'periodo', inicio: '2026-12-01', fim: '2026-12-23', incluirAbertura: false });
assert.strictEqual(alA.mes.balcao.entradas, 300, 'a) mes balcao 100+200');
assert.strictEqual(alA.mes.banco.entradas, 1735, 'a) mes banco 1235+500');
assert.strictEqual(alA.mes.entradas, 2035, 'a) mes das duas contas');
assert.strictEqual(alA.mes.entradas, painelMes.entradas, 'a) mes das duas contas bate com o painel');
assert.strictEqual(alA.aberto.entradas, 700, 'a) periodo aberto so o depois do fechamento');
assert.strictEqual(alA.mes.entradas - alA.aberto.entradas, 1335, 'a) diferenca 1335');
assert.strictEqual(alA.temFechamentoMes, true);
assert.ok(alA.rotuloMes.indexOf('01/12 até hoje') >= 0);
assert.ok(alA.rotuloAberto.indexOf('fechamento de 01/12') >= 0);
assert.strictEqual(alA.abertoExibir.entradas, alA.aberto.entradas);
assert.strictEqual(alA.mes.balcao.entradas + alA.mes.banco.entradas, painelMes.entradas, 'a) soma das duas contas no mes bate com o painel');

/* b) sem fechamento no mes: mes e periodo aberto iguais */
var dbB = {
    caixa: [
        { id: 'b1', tipo: 'entrada', valor: 80, competencia: '2026-12-10', criadoEm: '2026-12-10T10:00:00.000Z' }
    ],
    caixaBanco: [
        { id: 'k1', tipo: 'entrada', valor: 40, competencia: '2026-12-11', criadoEm: '2026-12-11T10:00:00.000Z' }
    ],
    fechamentosCaixa: [],
    caixaConfig: {}
};
var alB = tot.totaisAlinhadosCaixa(dbB, '2026-12-23');
assert.strictEqual(alB.temFechamentoMes, false);
assert.strictEqual(alB.mes.entradas, 120);
assert.strictEqual(alB.mesIgualAberto, true);
assert.strictEqual(alB.aberto.entradas, alB.mes.entradas, 'b) sem fechamento, aberto igual ao mes');
assert.strictEqual(alB.aberto.saidas, alB.mes.saidas);
assert.strictEqual(alB.aberto.balcao.entradas, alB.mes.balcao.entradas);
assert.strictEqual(alB.aberto.banco.entradas, alB.mes.banco.entradas);
assert.ok(alB.rotuloAberto.indexOf('igual ao mês atual') >= 0);

/* c) estornado nao entra em nenhum dos dois totais */
var dbC = dbFechamentoDez();
dbC.caixa.push({
    id: 'bal-est',
    tipo: 'entrada',
    valor: 999,
    competencia: '2026-12-15',
    criadoEm: '2026-12-15T12:00:00.000Z',
    estornado: true
});
dbC.caixaBanco.push({
    id: 'bk-est',
    tipo: 'entrada',
    valor: 888,
    competencia: '2026-12-16',
    criadoEm: '2026-12-16T12:00:00.000Z',
    estornado: true
});
var alC = tot.totaisAlinhadosCaixa(dbC, '2026-12-23');
assert.strictEqual(alC.mes.entradas, 2035, 'c) estornado fora do mes');
assert.strictEqual(alC.aberto.entradas, 700, 'c) estornado fora do periodo aberto');
assert.strictEqual(alC.mes.balcao.entradas, 300, 'c) estorno de 999 nao entra no mes do balcao');
assert.strictEqual(alC.mes.banco.entradas, 1735, 'c) estorno de 888 nao entra no mes do banco');
assert.ok((alC.mes.balcao.ids || []).indexOf('bal-est') < 0);
assert.ok((alC.aberto.balcao.ids || []).indexOf('bal-est') < 0);
assert.ok((alC.mes.banco.ids || []).indexOf('bk-est') < 0);
assert.ok((alC.aberto.banco.ids || []).indexOf('bk-est') < 0);

console.log('totais-alinhados: provas a-c ok');
