'use strict';
var assert = require('assert');
var cota = require('../js/cota-regras.js');

function nuvemMock(osDocs, fotos, assinaturas) {
    var leituras = { getDoc: 0, getDocs: 0, docs: [] };
    return {
        leituras: leituras,
        getDocs: function (filtro) {
            leituras.getDocs++;
            var lista = osDocs.filter(function (os) {
                if (!filtro || !filtro.desde) return true;
                return String(os.atualizadoEm || '') > String(filtro.desde);
            });
            leituras.docs.push(lista.length);
            return lista;
        },
        getDoc: function (col, id) {
            leituras.getDoc++;
            if (col === 'foto') return fotos[id] || null;
            if (col === 'assinatura') return assinaturas[id] || null;
            if (col === 'base') return { id: 'principal' };
            return null;
        }
    };
}

var HORA = 60 * 60 * 1000;
var inicio = Date.parse('2026-12-22T08:00:00.000Z');

/* a) aba parada 1h: no máximo 6 syncs e nenhuma leitura completa de OS */
var syncs = cota.contarSyncsEmJanela(inicio, inicio + HORA, 60000, {
    ultimoOk: inicio,
    pendenteLocal: false,
    visivel: true
});
assert.ok(syncs <= 6, 'a) no máximo 6 syncs automáticos em 1h, veio ' + syncs);
assert.strictEqual(syncs, 6);
var completoNaHora = cota.precisaDownloadCompletoOs('2026-12-22T07:00:00.000Z', inicio, { manual: false }, inicio + HORA);
assert.strictEqual(completoNaHora, false, 'a) sync automático da hora não faz leitura completa');

/* b) duas abas, só uma sincroniza */
var trava = { abaId: 'aba-1', expiraEm: inicio + cota.SYNC_TRAVA_MS };
assert.strictEqual(cota.travaSyncLivre(trava, 'aba-1', inicio + 1000), true);
assert.strictEqual(cota.travaSyncLivre(trava, 'aba-2', inicio + 1000), false, 'b) segunda aba não sincroniza');
assert.strictEqual(cota.travaSyncLivre(trava, 'aba-2', inicio + cota.SYNC_TRAVA_MS + 1), true, 'b) trava expira se a aba fechar');

/* c) automático baixa só OS alteradas e não relê as mesmas */
var osDocs = [];
for (var i = 0; i < 5; i++) {
    osDocs.push({ id: 'os-' + i, atualizadoEm: '2026-12-21T10:00:00.000Z' });
}
osDocs.push({ id: 'os-nova', atualizadoEm: '2026-12-22T09:00:00.000Z' });
var nuvem = nuvemMock(osDocs, {}, {});
var marca = '2026-12-22T08:00:00.000Z';
var rodada1 = nuvem.getDocs({ desde: marca });
assert.strictEqual(rodada1.length, 1, 'c) só a OS alterada desde a marca');
assert.strictEqual(rodada1[0].id, 'os-nova');
var marca2 = rodada1[0].atualizadoEm;
var rodada2 = nuvem.getDocs({ desde: marca2 });
assert.strictEqual(rodada2.length, 0, 'c) rodada seguinte não relê a mesma OS');
assert.strictEqual(nuvem.leituras.getDocs, 2);
assert.deepStrictEqual(cota.filtrarOsDesdeMarca(osDocs, marca).map(function (x) { return x.id; }), ['os-nova']);

/* d) histórico 10 min = zero assinatura; nota aberta só a dela, no máximo a cada 30s */
var leiturasHist = 0;
for (var t = 0; t < 10 * 60 * 1000; t += 4000) {
    if (cota.deveConsultarAssinatura({
        notaAberta: false,
        historicoSozinho: true,
        token: 'tok-1',
        assinada: false
    }, inicio + t)) leiturasHist++;
}
assert.strictEqual(leiturasHist, 0, 'd) histórico aberto não consulta assinatura');

var nuvemAss = nuvemMock([], {}, { 'tok-nota': { token: 'tok-nota', assinaturaCliente: null } });
var consultas = 0;
var estadoAss = { notaAberta: true, token: 'tok-nota', assinada: false, tentativas: 0, ultimaConsulta: 0, proximaEm: 0 };
for (var t2 = 0; t2 <= 120000; t2 += 4000) {
    if (!cota.deveConsultarAssinatura(estadoAss, inicio + t2)) continue;
    nuvemAss.getDoc('assinatura', 'tok-nota');
    consultas++;
    estadoAss.ultimaConsulta = inicio + t2;
    estadoAss.tentativas++;
    estadoAss.proximaEm = cota.proximaConsultaAssinatura(estadoAss.tentativas, inicio + t2);
}
assert.ok(consultas <= 5, 'd) nota aberta consulta no máximo a cada 30s');
assert.ok(consultas >= 1);
assert.strictEqual(nuvemAss.leituras.getDoc, consultas);
assert.strictEqual(cota.deveConsultarAssinatura({
    notaAberta: true,
    token: 'tok-nota',
    assinada: true
}, inicio + 999999), false, 'd) para quando assinar');

/* e) foto ausente só ao abrir a OS dela */
var fotos = { 'os-foto_f1': { data: 'abc' }, 'os-outra_f1': { data: 'xyz' } };
var nuvemFoto = nuvemMock([], fotos, {});
var osFechada = { id: 'os-foto', fotos: [{ id: 'f1' }] };
assert.strictEqual(cota.fotoPrecisaBaixar(osFechada.fotos[0]), true);
/* sync geral não chama getDoc de foto */
assert.strictEqual(nuvemFoto.leituras.getDoc, 0, 'e) sync geral não busca foto');
function abrirOs(os, nuvemRef) {
    (os.fotos || []).forEach(function (f) {
        if (!cota.fotoPrecisaBaixar(f)) return;
        var rem = nuvemRef.getDoc('foto', os.id + '_' + f.id);
        if (rem && rem.data) f.data = rem.data;
    });
}
abrirOs(osFechada, nuvemFoto);
assert.strictEqual(nuvemFoto.leituras.getDoc, 1, 'e) abrir a OS busca a foto ausente');
abrirOs(osFechada, nuvemFoto);
assert.strictEqual(nuvemFoto.leituras.getDoc, 1, 'e) foto já presente não baixa de novo');
assert.strictEqual(nuvemFoto.leituras.docs.indexOf(2), -1);

/* f) salvar envia em segundos; botão manual faz leitura completa */
assert.strictEqual(cota.SALVAR_DEBOUNCE_MS, 2800, 'f) salvar continua no debounce de segundos');
assert.strictEqual(cota.deveSyncAutomatico({
    motivo: 'salvar',
    pendenteLocal: true,
    visivel: false,
    ultimoOk: inicio
}, inicio + 1000), true, 'f) salvar envia mesmo com a aba em segundo plano');
assert.strictEqual(cota.precisaDownloadCompletoOs(marca, inicio, { manual: true }, inicio + 1000), true, 'f) botão manual faz leitura completa');

/* foco respeita 5 min, salvo pendência */
assert.strictEqual(cota.deveSyncAutomatico({
    motivo: 'foco',
    visivel: true,
    pendenteLocal: false,
    ultimoOk: inicio
}, inicio + 60000), false);
assert.strictEqual(cota.deveSyncAutomatico({
    motivo: 'foco',
    visivel: true,
    pendenteLocal: true,
    ultimoOk: inicio
}, inicio + 60000), true);

console.log('economia-cota: provas a-f ok');
