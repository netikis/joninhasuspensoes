'use strict';
/* Token de assinatura: prazo e somente o documento do link. Sem DOM. */

var PRAZO_ASSINATURA_MS = 7 * 24 * 60 * 60 * 1000;
var CAMPOS_COMERCIAIS = ['valor', 'total', 'itens', 'pagamento', 'valorRecebido', 'statusPagamento', 'descontoReais', 'descontoPerc', 'formaPagamento'];

function documentoIdDoPack(pack) {
    if (!pack) return '';
    return String(pack.documentoId || pack.atendimentoId || pack.vendaId || '');
}

function marcarPrazoAssinatura(pack, agora) {
    pack = pack || {};
    var t = agora == null ? Date.now() : Number(agora);
    if (!pack.expiraEm) pack.expiraEm = new Date(t + PRAZO_ASSINATURA_MS).toISOString();
    pack.documentoId = documentoIdDoPack(pack);
    return pack;
}

function validarAcessoAssinatura(pack, tokenPedido, docIdPedido, agora) {
    if (!tokenPedido) return { ok: false, erro: 'Link inválido: falta o código de assinatura.' };
    if (!pack || !pack.documento) return { ok: false, erro: 'Documento não encontrado.' };
    if (String(pack.token || '') !== String(tokenPedido)) {
        return { ok: false, erro: 'Este link não abre outro documento.' };
    }
    var docId = documentoIdDoPack(pack);
    if (docIdPedido && docId && String(docIdPedido) !== String(docId)) {
        return { ok: false, erro: 'Este link não abre outro documento.' };
    }
    if (pack.expiraEm) {
        var fim = new Date(pack.expiraEm).getTime();
        var t = agora == null ? Date.now() : Number(agora);
        if (!fim || t > fim) return { ok: false, erro: 'Este link de assinatura venceu.' };
    }
    return { ok: true, documentoId: docId, documento: pack.documento, somenteLeitura: true };
}

function escritaAssinaturaPermitida(campos) {
    campos = campos || {};
    for (var i = 0; i < CAMPOS_COMERCIAIS.length; i++) {
        if (Object.prototype.hasOwnProperty.call(campos, CAMPOS_COMERCIAIS[i])) {
            return { ok: false, erro: 'O link de assinatura não altera valor, item ou pagamento.' };
        }
    }
    return { ok: true };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        PRAZO_ASSINATURA_MS: PRAZO_ASSINATURA_MS,
        marcarPrazoAssinatura: marcarPrazoAssinatura,
        validarAcessoAssinatura: validarAcessoAssinatura,
        escritaAssinaturaPermitida: escritaAssinaturaPermitida,
        documentoIdDoPack: documentoIdDoPack
    };
}
