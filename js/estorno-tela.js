'use strict';
/* Tela de estorno de um lançamento do caixa. Sem Firebase. */

function etMoeda(n) {
    return +(Number(n) || 0).toFixed(2);
}

function motivoEstornoTela(motivo) {
    return String(motivo == null ? '' : motivo).trim();
}

function contaLancamentoTela(lanc, lista) {
    if (lista === 'caixaBanco') return 'banco';
    if (lista === 'caixa') return 'balcao';
    var c = String((lanc && lanc.conta) || '').toLowerCase();
    if (c === 'banco' || c === 'pix' || c === 'cartao' || c === 'cartão') return 'banco';
    return 'balcao';
}

function rotuloContaTela(conta) {
    return conta === 'banco' ? 'Banco (PIX / cartões)' : 'Balcão';
}

function dadosTelaEstornoLancamento(lanc, extras) {
    extras = extras || {};
    lanc = lanc || {};
    var conta = extras.conta || contaLancamentoTela(lanc, extras.lista);
    var data = extras.data || '';
    if (!data) {
        if (typeof competenciaLancamento === 'function') data = competenciaLancamento(lanc);
        else data = String(lanc.competencia || lanc.data || lanc.pagoEm || lanc.criadoEm || '').slice(0, 10);
    }
    return {
        id: String(lanc.id || ''),
        cliente: extras.cliente || lanc.clienteNome || lanc.descricao || '—',
        data: data || '—',
        valor: etMoeda(lanc.valor),
        forma: String(lanc.forma || '—'),
        conta: conta,
        contaRotulo: rotuloContaTela(conta)
    };
}

function cancelarEstornoPelaTela() {
    return { ok: true, alterou: false };
}

function fnEstornarUmLancamento() {
    if (typeof estornarUmLancamento === 'function') return estornarUmLancamento;
    if (typeof module !== 'undefined' && module.exports) {
        try { return require('./caixa-estorno.js').estornarUmLancamento; } catch (eReq) { return null; }
    }
    return null;
}

function confirmarEstornoPelaTela(estado, lancId, motivo, meta) {
    var motivoOk = motivoEstornoTela(motivo);
    if (!motivoOk) {
        return { ok: false, alterou: false, erro: 'Informe o motivo para continuar.' };
    }
    var estornar = fnEstornarUmLancamento();
    if (typeof estornar !== 'function') {
        return { ok: false, alterou: false, erro: 'Estorno indisponível.' };
    }
    meta = meta || {};
    var r = estornar(estado, lancId, {
        motivo: motivoOk,
        quem: meta.quem || 'operador',
        quando: meta.quando || new Date().toISOString(),
        novoEstornoId: meta.novoEstornoId,
        novoPendenteId: meta.novoPendenteId
    });
    if (!r || !r.ok) {
        return { ok: false, alterou: false, erro: (r && r.erro) || 'Não foi possível estornar.' };
    }
    return { ok: true, alterou: true, lancamentoId: r.lancamentoId, motivo: motivoOk };
}

function menuAcoesCaixaAlvo(tabelaId) {
    return tabelaId === 'tabelaBanco' || tabelaId === 'tabelaCaixa';
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        motivoEstornoTela: motivoEstornoTela,
        contaLancamentoTela: contaLancamentoTela,
        dadosTelaEstornoLancamento: dadosTelaEstornoLancamento,
        cancelarEstornoPelaTela: cancelarEstornoPelaTela,
        confirmarEstornoPelaTela: confirmarEstornoPelaTela,
        menuAcoesCaixaAlvo: menuAcoesCaixaAlvo
    };
}
