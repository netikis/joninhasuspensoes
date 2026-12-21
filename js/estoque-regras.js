'use strict';
/* Baixa, reserva e devolução de estoque uma única vez. Sem DOM. */

function erQtd(n) {
    return Math.round((Number(n) || 0) * 1000) / 1000;
}

function osAgendada(doc) {
    return String((doc && doc.status) || '') === 'Agendado';
}

function mapaEstoqueDoc(doc, campo) {
    var m = doc && doc[campo];
    return m && typeof m === 'object' ? m : {};
}

function registrarMovimentoEstoque(db, mov) {
    if (!db) return;
    if (!db.historicoEstoque) db.historicoEstoque = [];
    db.historicoEstoque.push(mov);
}

function aplicarDeltaEstoque(db, pid, delta, meta) {
    if (!db || !pid || !delta) return false;
    var pi = (db.produtos || []).findIndex(function (p) { return p && String(p.id) === String(pid); });
    if (pi < 0) return false;
    var atual = Number(db.produtos[pi].qtd) || 0;
    db.produtos[pi].qtd = erQtd(Math.max(0, atual - delta));
    db.produtos[pi].atualizadoEm = (meta && meta.quando) || new Date().toISOString();
    registrarMovimentoEstoque(db, {
        produtoId: String(pid),
        delta: delta,
        tipo: delta > 0 ? 'baixa' : 'devolucao',
        docTipo: meta && meta.docTipo,
        docId: meta && meta.docId,
        motivo: meta && meta.motivo,
        quando: db.produtos[pi].atualizadoEm
    });
    return true;
}

function aplicarMapaEstoque(db, ja, preciso, meta) {
    var ids = {};
    Object.keys(ja || {}).forEach(function (k) { ids[k] = true; });
    Object.keys(preciso || {}).forEach(function (k) { ids[k] = true; });
    Object.keys(ids).forEach(function (pid) {
        var delta = erQtd((preciso[pid] || 0) - (Number(ja[pid]) || 0));
        if (!delta) return;
        aplicarDeltaEstoque(db, pid, delta, meta);
    });
}

function aplicarEstoqueOsRegras(db, payload, existente, mapaPreciso) {
    if (!payload) return payload;
    var meta = { docTipo: 'os', docId: payload.id, motivo: 'os', quando: new Date().toISOString() };
    var jaBaixado = mapaEstoqueDoc(existente, 'estoqueBaixado');
    if (osAgendada(payload)) {
        if (Object.keys(jaBaixado).length) {
            aplicarMapaEstoque(db, jaBaixado, {}, Object.assign({}, meta, { motivo: 'os voltou a agendada' }));
        }
        payload.estoqueBaixado = {};
        payload.estoqueReservado = mapaPreciso || {};
        payload.estoqueDevolvido = false;
        return payload;
    }
    aplicarMapaEstoque(db, jaBaixado, mapaPreciso || {}, meta);
    payload.estoqueBaixado = mapaPreciso || {};
    payload.estoqueReservado = {};
    payload.estoqueDevolvido = false;
    return payload;
}

function mapaNecessidadeVenda(doc) {
    var map = {};
    if (!doc || String(doc.tipo || 'VENDA').toUpperCase() !== 'VENDA') return map;
    (doc.itens || []).forEach(function (it) {
        if (!it || !it.produtoId || it.baixaEstoque === false) return;
        var q = Number(it.qtd) || 1;
        map[String(it.produtoId)] = erQtd((map[String(it.produtoId)] || 0) + q);
    });
    return map;
}

function aplicarEstoqueVendaRegras(db, doc, existente) {
    if (!doc) return doc;
    var preciso = mapaNecessidadeVenda(doc);
    var ja = mapaEstoqueDoc(existente, 'estoqueBaixado');
    if (existente && existente.estoqueBaixado == null && existente.estoqueDevolvido !== true) {
        ja = mapaNecessidadeVenda(existente);
    }
    aplicarMapaEstoque(db, ja, preciso, {
        docTipo: 'venda',
        docId: doc.id,
        motivo: existente ? 'edicao venda' : 'venda',
        quando: new Date().toISOString()
    });
    doc.estoqueBaixado = preciso;
    doc.estoqueDevolvido = false;
    return doc;
}

function devolverEstoqueDocumento(db, doc, meta) {
    meta = meta || {};
    if (!db || !doc) return { ok: false, devolvido: false };
    if (doc.estoqueDevolvido === true) return { ok: true, devolvido: false, jaDevolvido: true };
    var baixado = mapaEstoqueDoc(doc, 'estoqueBaixado');
    var reservado = mapaEstoqueDoc(doc, 'estoqueReservado');
    if (Object.keys(baixado).length) {
        aplicarMapaEstoque(db, baixado, {}, {
            docTipo: meta.docTipo || 'doc',
            docId: doc.id,
            motivo: meta.motivo || 'cancelamento',
            quando: meta.quando || new Date().toISOString()
        });
    }
    doc.estoqueBaixado = {};
    doc.estoqueReservado = {};
    doc.estoqueDevolvido = true;
    doc.estoqueDevolvidoEm = meta.quando || new Date().toISOString();
    registrarMovimentoEstoque(db, {
        tipo: 'devolucao-documento',
        docTipo: meta.docTipo || 'doc',
        docId: String(doc.id || ''),
        baixado: baixado,
        reservado: reservado,
        motivo: meta.motivo || 'cancelamento',
        quando: doc.estoqueDevolvidoEm
    });
    return { ok: true, devolvido: Object.keys(baixado).length > 0 };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        osAgendada: osAgendada,
        aplicarEstoqueOsRegras: aplicarEstoqueOsRegras,
        mapaNecessidadeVenda: mapaNecessidadeVenda,
        aplicarEstoqueVendaRegras: aplicarEstoqueVendaRegras,
        devolverEstoqueDocumento: devolverEstoqueDocumento
    };
}
