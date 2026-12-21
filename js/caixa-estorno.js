'use strict';
/* Estorno de um lançamento e cancelamento de OS/venda recebida. Sem DOM. */

function lancamentoAtivoNoCaixa(x) {
    if (!x) return false;
    if (x.estornado === true) return false;
    if (x.estornoDe) return false;
    return true;
}

function pendenteContaNoTotal(p) {
    if (!p) return false;
    var st = String(p.status || '').toLowerCase();
    return st !== 'pago' && st !== 'cancelado';
}

function totalEntradasAtivas(db) {
    var total = 0;
    function somar(lista) {
        (lista || []).forEach(function (x) {
            if (!lancamentoAtivoNoCaixa(x) || x.tipo !== 'entrada') return;
            total += Number(x.valor) || 0;
        });
    }
    somar(db && db.caixa);
    somar(db && db.caixaBanco);
    return +total.toFixed(2);
}

function documentoTemRecebimento(doc) {
    if (!doc) return false;
    var st = String(doc.statusPagamento || '').toUpperCase();
    if (st === 'PAGO' || st === 'PARCIAL') return true;
    if (Number(doc.valorRecebido) > 0.009) return true;
    return (doc.recebimentos || []).some(function (r) {
        return r && !r.estornado && (Number(r.valor) || 0) > 0.009;
    });
}

function documentoCancelado(doc) {
    return !!(doc && (doc.cancelado === true || String(doc.statusPagamento || '').toUpperCase() === 'CANCELADO'));
}

function linhasAtivasDoDoc(estado, campo, docId) {
    var id = String(docId || '');
    return ((estado.caixa || []).concat(estado.caixaBanco || [])).filter(function (l) {
        return lancamentoAtivoNoCaixa(l) && l.tipo === 'entrada' && String(l[campo] || '') === id;
    });
}

function acharLancamentoNoEstado(estado, lancId) {
    var id = String(lancId || '');
    var listas = [
        { nome: 'caixa', lista: estado.caixa || [] },
        { nome: 'caixaBanco', lista: estado.caixaBanco || [] }
    ];
    for (var i = 0; i < listas.length; i++) {
        for (var j = 0; j < listas[i].lista.length; j++) {
            var l = listas[i].lista[j];
            if (l && String(l.id) === id) return { lanc: l, lista: listas[i].nome };
        }
    }
    return null;
}

function registrarHistoricoEstorno(estado, evento) {
    if (!estado.historicoEstornos) estado.historicoEstornos = [];
    estado.historicoEstornos.push(evento);
}

function fecharPendentesDoDoc(estado, campo, docId, meta) {
    var id = String(docId || '');
    (estado.pendentes || []).forEach(function (p) {
        if (!p || String(p[campo] || '') !== id) return;
        if (p.status === 'pago' || p.status === 'cancelado') return;
        p.status = 'cancelado';
        p.valor = 0;
        p.canceladoEm = meta.quando;
        p.canceladoPor = meta.quem;
        p.motivoCancelamento = meta.motivo;
    });
}

function atualizarPendenteAberto(estado, campo, doc, saldo, meta) {
    var id = String(doc.id || '');
    var achou = null;
    (estado.pendentes || []).forEach(function (p) {
        if (p && String(p[campo] || '') === id && p.status !== 'pago' && p.status !== 'cancelado') achou = p;
    });
    if (!(saldo > 0.009)) {
        fecharPendentesDoDoc(estado, campo, id, meta);
        return;
    }
    if (achou) {
        achou.valor = +saldo.toFixed(2);
        achou.status = 'aberto';
        return;
    }
    if (!estado.pendentes) estado.pendentes = [];
    estado.pendentes.push({
        id: meta.novoPendenteId || ('pd-est-' + id),
        cliente: doc.clienteNome || doc.cliente || '—',
        descricao: campo === 'vendaId' ? ('Venda Nº ' + (doc.numero || '') + ' — saldo em aberto') : ('OS ' + String(doc.placa || '').toUpperCase()),
        valor: +saldo.toFixed(2),
        status: 'aberto',
        atendimentoId: campo === 'atendimentoId' ? id : undefined,
        vendaId: campo === 'vendaId' ? id : undefined,
        criadoEm: meta.quando
    });
}

function recalcularDocPelosLancamentos(doc, linhas, campoTotal) {
    var recebido = linhas.reduce(function (s, l) { return s + (Number(l.valor) || 0); }, 0);
    recebido = +recebido.toFixed(2);
    var total = Number(doc[campoTotal]) || 0;
    var saldo = Math.max(0, +(total - recebido).toFixed(2));
    doc.valorRecebido = recebido;
    doc.saldoAberto = saldo;
    if (recebido < 0.01) doc.statusPagamento = 'PENDENTE';
    else if (saldo < 0.01) doc.statusPagamento = 'PAGO';
    else doc.statusPagamento = 'PARCIAL';
    var idsAtivos = {};
    linhas.forEach(function (l) {
        if (l.recebimentoId) idsAtivos[String(l.recebimentoId)] = true;
    });
    doc.recebimentos = (doc.recebimentos || []).map(function (r) {
        if (!r) return r;
        if (r.id && !idsAtivos[String(r.id)] && linhas.length < (doc.recebimentos || []).length) {
            return Object.assign({}, r, { estornado: true });
        }
        return r;
    });
    if (doc.statusPagamento === 'PAGO' && !linhas.length && recebido < 0.01) {
        doc.statusPagamento = 'PENDENTE';
    }
    return doc;
}

function marcarLancamentoEstornado(estado, lanc, meta) {
    lanc.estornado = true;
    lanc.estornadoEm = meta.quando;
    lanc.estornadoPor = meta.quem;
    lanc.motivoEstorno = meta.motivo;
    var rev = {
        id: meta.novoEstornoId || ('est-' + lanc.id),
        tipo: 'estorno',
        estornoDe: lanc.id,
        recebimentoId: lanc.recebimentoId || '',
        atendimentoId: lanc.atendimentoId || '',
        vendaId: lanc.vendaId || '',
        valor: Number(lanc.valor) || 0,
        forma: lanc.forma || '',
        conta: lanc.conta || '',
        descricao: 'Estorno de ' + (lanc.descricao || lanc.id),
        motivo: meta.motivo,
        quem: meta.quem,
        competencia: (typeof competenciaLancamento === 'function' ? competenciaLancamento(lanc) : '') || String(meta.quando || '').slice(0, 10),
        criadoEm: meta.quando
    };
    if (lanc.conta === 'banco' || (estado.caixaBanco || []).indexOf(lanc) >= 0) {
        if (!estado.caixaBanco) estado.caixaBanco = [];
        estado.caixaBanco.push(rev);
    } else {
        if (!estado.caixa) estado.caixa = [];
        estado.caixa.push(rev);
    }
    registrarHistoricoEstorno(estado, {
        tipo: 'estorno',
        lancamentoId: lanc.id,
        estornoId: rev.id,
        atendimentoId: lanc.atendimentoId || '',
        vendaId: lanc.vendaId || '',
        recebimentoId: lanc.recebimentoId || '',
        valor: Number(lanc.valor) || 0,
        motivo: meta.motivo,
        quem: meta.quem,
        quando: meta.quando
    });
    return rev;
}

function estornarUmLancamento(estado, lancId, meta) {
    meta = meta || {};
    if (!meta.motivo) return { ok: false, erro: 'Informe o motivo do estorno.' };
    var achado = acharLancamentoNoEstado(estado, lancId);
    if (!achado || !lancamentoAtivoNoCaixa(achado.lanc) || achado.lanc.tipo !== 'entrada') {
        return { ok: false, erro: 'Lançamento não encontrado ou já estornado.' };
    }
    var lanc = achado.lanc;
    marcarLancamentoEstornado(estado, lanc, meta);
    if (estado.caixaConfig && estado.caixaConfig.osBloqueadasCaixa && lanc.atendimentoId) {
        delete estado.caixaConfig.osBloqueadasCaixa[String(lanc.atendimentoId)];
    }
    if (lanc.atendimentoId) {
        var os = (estado.atendimentos || []).find(function (a) { return a && String(a.id) === String(lanc.atendimentoId); });
        if (os && !documentoCancelado(os)) {
            var ativas = linhasAtivasDoDoc(estado, 'atendimentoId', os.id);
            recalcularDocPelosLancamentos(os, ativas, 'total');
            atualizarPendenteAberto(estado, 'atendimentoId', os, Number(os.saldoAberto) || 0, meta);
        }
    }
    if (lanc.vendaId) {
        var vd = (estado.orcamentos || []).find(function (o) { return o && String(o.id) === String(lanc.vendaId); });
        if (vd && !documentoCancelado(vd)) {
            var ativasVd = linhasAtivasDoDoc(estado, 'vendaId', vd.id);
            recalcularDocPelosLancamentos(vd, ativasVd, 'valor');
            atualizarPendenteAberto(estado, 'vendaId', vd, Number(vd.saldoAberto) || 0, meta);
        }
    }
    return { ok: true, lancamentoId: lanc.id };
}

function cancelarDocumentoRecebido(estado, tipo, docId, meta) {
    meta = meta || {};
    if (!meta.motivo) return { ok: false, erro: 'Informe o motivo do cancelamento.' };
    var campo = tipo === 'venda' ? 'vendaId' : 'atendimentoId';
    var lista = tipo === 'venda' ? (estado.orcamentos || []) : (estado.atendimentos || []);
    var doc = lista.find(function (d) { return d && String(d.id) === String(docId); });
    if (!doc) return { ok: false, erro: 'Documento não encontrado.' };
    var ativos = linhasAtivasDoDoc(estado, campo, docId);
    ativos.forEach(function (l) {
        marcarLancamentoEstornado(estado, l, meta);
    });
    fecharPendentesDoDoc(estado, campo, docId, meta);
    doc.cancelado = true;
    doc.statusPagamento = 'CANCELADO';
    doc.valorRecebido = 0;
    doc.saldoAberto = 0;
    doc.canceladoEm = meta.quando;
    doc.canceladoPor = meta.quem;
    doc.motivoCancelamento = meta.motivo;
    if (estado.caixaConfig && estado.caixaConfig.osBloqueadasCaixa && tipo !== 'venda') {
        delete estado.caixaConfig.osBloqueadasCaixa[String(docId)];
    }
    registrarHistoricoEstorno(estado, {
        tipo: 'cancelamento',
        docTipo: tipo,
        docId: String(docId),
        motivo: meta.motivo,
        quem: meta.quem,
        quando: meta.quando,
        estornos: ativos.map(function (l) { return l.id; })
    });
    var sobraCaixa = linhasAtivasDoDoc(estado, campo, docId);
    var sobraPend = (estado.pendentes || []).filter(function (p) {
        return p && String(p[campo] || '') === String(docId) && p.status !== 'pago' && p.status !== 'cancelado';
    });
    return { ok: true, orfaosCaixa: sobraCaixa.length, orfaosPendentes: sobraPend.length };
}

function alteracaoFinanceiraOs(existente, novoTotal, novosItens) {
    if (!documentoTemRecebimento(existente)) return false;
    var totalAntes = Number(existente.totalBruto != null ? existente.totalBruto : existente.total) || 0;
    if (Math.abs(totalAntes - (Number(novoTotal) || 0)) > 0.009) return true;
    function chave(itens) {
        return (itens || []).map(function (it) {
            return [it && it.desc, it && it.qtd, it && it.valor, it && it.valorUnit].join('|');
        }).join(';');
    }
    return chave(existente.itens) !== chave(novosItens);
}

function alteracaoFinanceiraVenda(existente, novo) {
    if (!documentoTemRecebimento(existente)) return false;
    if (Math.abs((Number(existente.valor) || 0) - (Number(novo.valor) || 0)) > 0.009) return true;
    if (Math.abs((Number(existente.valorRecebido) || 0) - (Number(novo.valorRecebido) || 0)) > 0.009) return true;
    if (Math.abs((Number(existente.descontoReais) || 0) - (Number(novo.descontoReais) || 0)) > 0.009) return true;
    if (Math.abs((Number(existente.descontoPerc) || 0) - (Number(novo.descontoPerc) || 0)) > 0.009) return true;
    if (novo.itens) {
        function chaveVd(itens) {
            return (itens || []).map(function (it) {
                return [it && (it.desc || it.nome), it && it.qtd, it && (it.total || it.venda)].join('|');
            }).join(';');
        }
        if (chaveVd(existente.itens) !== chaveVd(novo.itens)) return true;
    }
    return false;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        lancamentoAtivoNoCaixa: lancamentoAtivoNoCaixa,
        pendenteContaNoTotal: pendenteContaNoTotal,
        totalEntradasAtivas: totalEntradasAtivas,
        documentoTemRecebimento: documentoTemRecebimento,
        documentoCancelado: documentoCancelado,
        estornarUmLancamento: estornarUmLancamento,
        cancelarDocumentoRecebido: cancelarDocumentoRecebido,
        alteracaoFinanceiraOs: alteracaoFinanceiraOs,
        alteracaoFinanceiraVenda: alteracaoFinanceiraVenda,
        linhasAtivasDoDoc: linhasAtivasDoDoc
    };
}
