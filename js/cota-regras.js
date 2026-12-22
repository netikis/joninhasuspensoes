'use strict';
/* Decisões de cota: quando sincronizar, o que baixar e quando consultar assinatura. Sem DOM. */

var SYNC_AUTO_MS = 10 * 60 * 1000;
var SYNC_FOCO_MS = 5 * 60 * 1000;
var SYNC_TRAVA_MS = 2 * 60 * 1000;
var OS_FULL_MS = 24 * 60 * 60 * 1000;
var ASSIN_MIN_MS = 30 * 1000;
var ASSIN_TENTATIVAS_MAX = 6;
var SALVAR_DEBOUNCE_MS = 2800;

function deveSyncAutomatico(estado, agora) {
    estado = estado || {};
    agora = agora == null ? Date.now() : Number(agora);
    if (estado.pausaAte && agora < Number(estado.pausaAte)) return false;
    var motivo = estado.motivo || 'intervalo';
    if (motivo === 'salvar') return !!estado.pendenteLocal || estado.forcarSalvar === true;
    if (!estado.visivel) return false;
    if (estado.pendenteLocal) return true;
    var ultimo = Number(estado.ultimoOk) || 0;
    if (motivo === 'foco' || motivo === 'visivel' || motivo === 'online') {
        return !ultimo || (agora - ultimo) >= SYNC_FOCO_MS;
    }
    return !ultimo || (agora - ultimo) >= SYNC_AUTO_MS;
}

function travaSyncLivre(trava, abaId, agora) {
    agora = agora == null ? Date.now() : Number(agora);
    if (!trava || !trava.abaId) return true;
    if (String(trava.abaId) === String(abaId)) return true;
    return agora >= Number(trava.expiraEm || 0);
}

function precisaDownloadCompletoOs(marca, fullEm, opts, agora) {
    opts = opts || {};
    agora = agora == null ? Date.now() : Number(agora);
    if (opts.manual || opts.completo) return true;
    if (!marca) return true;
    if (!fullEm) return true;
    return (agora - Number(fullEm)) >= OS_FULL_MS;
}

function osAlteradaDesdeMarca(os, marca) {
    if (!os) return false;
    if (!marca) return true;
    return String(os.atualizadoEm || '') > String(marca);
}

function filtrarOsDesdeMarca(lista, marca) {
    return (lista || []).filter(function (os) { return osAlteradaDesdeMarca(os, marca); });
}

function deveConsultarAssinatura(estado, agora) {
    estado = estado || {};
    agora = agora == null ? Date.now() : Number(agora);
    if (!estado.notaAberta) return false;
    if (estado.historicoSozinho) return false;
    if (!estado.token) return false;
    if (estado.assinada) return false;
    if ((Number(estado.tentativas) || 0) >= ASSIN_TENTATIVAS_MAX) return false;
    if (estado.proximaEm && agora < Number(estado.proximaEm)) return false;
    if (estado.ultimaConsulta && (agora - Number(estado.ultimaConsulta)) < ASSIN_MIN_MS) return false;
    return true;
}

function proximaConsultaAssinatura(tentativas, agora) {
    agora = agora == null ? Date.now() : Number(agora);
    var n = Math.max(0, Number(tentativas) || 0);
    var espera = ASSIN_MIN_MS * Math.pow(2, Math.min(n, 4));
    return agora + espera;
}

function fotoPrecisaBaixar(foto) {
    return !!(foto && foto.id && !foto.data && !foto.url);
}

function pausaCrescenteMs(falhas) {
    var n = Math.max(1, Number(falhas) || 1);
    var ms = 60000 * Math.pow(2, Math.min(n - 1, 6));
    return Math.min(ms, 60 * 60000);
}

function contarSyncsEmJanela(inicio, fim, passoMs, estadoBase) {
    var n = 0;
    var ultimoOk = estadoBase && estadoBase.ultimoOk ? estadoBase.ultimoOk : inicio;
    for (var t = inicio + passoMs; t <= fim; t += passoMs) {
        var est = Object.assign({}, estadoBase || {}, { ultimoOk: ultimoOk, motivo: 'intervalo', visivel: true });
        if (deveSyncAutomatico(est, t)) {
            n++;
            ultimoOk = t;
        }
    }
    return n;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        SYNC_AUTO_MS: SYNC_AUTO_MS,
        SYNC_FOCO_MS: SYNC_FOCO_MS,
        SYNC_TRAVA_MS: SYNC_TRAVA_MS,
        OS_FULL_MS: OS_FULL_MS,
        ASSIN_MIN_MS: ASSIN_MIN_MS,
        ASSIN_TENTATIVAS_MAX: ASSIN_TENTATIVAS_MAX,
        SALVAR_DEBOUNCE_MS: SALVAR_DEBOUNCE_MS,
        deveSyncAutomatico: deveSyncAutomatico,
        travaSyncLivre: travaSyncLivre,
        precisaDownloadCompletoOs: precisaDownloadCompletoOs,
        osAlteradaDesdeMarca: osAlteradaDesdeMarca,
        filtrarOsDesdeMarca: filtrarOsDesdeMarca,
        deveConsultarAssinatura: deveConsultarAssinatura,
        proximaConsultaAssinatura: proximaConsultaAssinatura,
        fotoPrecisaBaixar: fotoPrecisaBaixar,
        pausaCrescenteMs: pausaCrescenteMs,
        contarSyncsEmJanela: contarSyncsEmJanela
    };
}
