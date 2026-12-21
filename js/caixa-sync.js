'use strict';
/* Reconciliação do caixa por recebimento. Sem DOM: o app e os testes usam as mesmas regras. */

function numeroCampoInformado(obj, campo) {
    if (!obj || !Object.prototype.hasOwnProperty.call(obj, campo)) return false;
    var v = obj[campo];
    if (v === null || v === undefined || v === '') return false;
    return isFinite(Number(v));
}

function canalRecebimentoOs(a) {
    return String((a && a.canalRecebimento) || '') === 'interno' ? 'interno' : 'oficial';
}

function osPertenceAoCanal(a, canalAlvo) {
    var canal = canalRecebimentoOs(a);
    if (canalAlvo === 'interno') return canal === 'interno';
    return canal !== 'interno';
}

function formaCaixaEhDigital(forma) {
    var f = String(forma || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return f.indexOf('pix') > -1 || f.indexOf('cartao') > -1 || f.indexOf('debito') > -1 ||
        f.indexOf('credito') > -1 || f.indexOf('boleto') > -1 || f.indexOf('transfer') > -1;
}

function idRecebimentoEstavel(prefixo, docId, rec, idx) {
    if (rec && rec.id) return String(rec.id);
    var forma = String((rec && rec.forma) || '');
    var valor = Number(rec && rec.valor) || 0;
    return 'legado:' + prefixo + ':' + String(docId || '') + ':' + idx + ':' + forma + ':' + valor.toFixed(2);
}

function alvoValorCaixa(doc, campoTotal, itensTotal) {
    if (numeroCampoInformado(doc, 'valorRecebido')) return Math.max(0, +Number(doc.valorRecebido).toFixed(2));
    if (numeroCampoInformado(doc, campoTotal)) return Math.max(0, +Number(doc[campoTotal]).toFixed(2));
    var itens = Number(itensTotal) || 0;
    return itens > 0 ? +itens.toFixed(2) : 0;
}

function recebimentosParaCaixa(doc, prefixo, campoTotal, itensTotal) {
    var alvo = alvoValorCaixa(doc, campoTotal, itensTotal);
    if (!(alvo > 0.009)) return [];
    var brutos = (doc && doc.recebimentos || []).filter(function (r) {
        return r && !r.estornado && (Number(r.valor) || 0) > 0.009;
    });
    if (!brutos.length) {
        brutos = [{
            forma: (doc && doc.formaPagamento) || 'Dinheiro',
            valor: alvo,
            em: (doc && (doc.recebidoEm || doc.dataEmissao || doc.criadoEm)) || ''
        }];
    }
    var restante = alvo;
    var out = [];
    brutos.forEach(function (r, idx) {
        if (!(restante > 0.009)) return;
        var valor = Math.min(+Number(r.valor).toFixed(2), restante);
        if (!(valor > 0.009)) return;
        restante = +(restante - valor).toFixed(2);
        out.push({
            id: idRecebimentoEstavel(prefixo, doc && doc.id, r, idx),
            explicito: !!(r && r.id),
            forma: r.forma || (doc && doc.formaPagamento) || 'Dinheiro',
            valor: +valor.toFixed(2),
            em: r.em || ''
        });
    });
    return out;
}

function linhasDoDocumento(linhas, campoId, docId) {
    return (linhas || []).filter(function (l) {
        return l && l.tipo === 'entrada' && String(l[campoId] || '') === String(docId || '');
    });
}

function planoLancamentosDocumento(doc, linhasExistentes, opcoes) {
    opcoes = opcoes || {};
    var campoId = opcoes.campoId || 'atendimentoId';
    var prefixo = opcoes.prefixo || 'os';
    var campoTotal = opcoes.campoTotal || 'total';
    var linhas = linhasDoDocumento(linhasExistentes, campoId, doc && doc.id);
    var idsJa = {};
    var temLegado = false;
    linhas.forEach(function (l) {
        if (l.recebimentoId) idsJa[String(l.recebimentoId)] = true;
        else temLegado = true;
    });
    var recs = recebimentosParaCaixa(doc, prefixo, campoTotal, opcoes.itensTotal);
    var criar = [];
    recs.forEach(function (r) {
        if (idsJa[r.id]) return;
        /* Lançamento antigo, sem id, permanece. Não completa diferença nem recria. */
        if (!r.explicito && temLegado) return;
        criar.push({
            recebimentoId: r.id,
            forma: r.forma,
            valor: r.valor,
            em: r.em,
            conta: formaCaixaEhDigital(r.forma) ? 'banco' : 'balcao'
        });
    });
    return { criar: criar, alvo: alvoValorCaixa(doc, campoTotal, opcoes.itensTotal) };
}

function planoCaixaOs(a, linhasExistentes, canalAlvo, itensTotal) {
    if (!a || !a.id) return { criar: [], ignorar: 'sem-os' };
    if (a.cancelado === true || String(a.statusPagamento || '').toUpperCase() === 'CANCELADO') {
        return { criar: [], ignorar: 'cancelado' };
    }
    if (!osPertenceAoCanal(a, canalAlvo || 'oficial')) return { criar: [], ignorar: 'canal' };
    var st = String(a.statusPagamento || '').toUpperCase();
    if (st !== 'PAGO' && st !== 'PARCIAL') return { criar: [], ignorar: 'status' };
    return planoLancamentosDocumento(a, linhasExistentes, {
        campoId: 'atendimentoId',
        prefixo: 'os',
        campoTotal: 'total',
        itensTotal: itensTotal
    });
}

function planoCaixaVenda(o, linhasExistentes, itensTotal) {
    if (!o || !o.id) return { criar: [], ignorar: 'sem-venda' };
    if (o.cancelado === true || String(o.statusPagamento || '').toUpperCase() === 'CANCELADO') {
        return { criar: [], ignorar: 'cancelado' };
    }
    if (String(o.tipo || 'VENDA').toUpperCase() !== 'VENDA') return { criar: [], ignorar: 'tipo' };
    if (String(o.statusPagamento || '').toUpperCase() !== 'PAGO') return { criar: [], ignorar: 'status' };
    return planoLancamentosDocumento(o, linhasExistentes, {
        campoId: 'vendaId',
        prefixo: 'vd',
        campoTotal: 'valor',
        itensTotal: itensTotal
    });
}

function recebimentoOsExcedeSaldo(totalFinal, jaRecebido, agora) {
    var falta = Math.max(0, +((Number(totalFinal) || 0) - (Number(jaRecebido) || 0)).toFixed(2));
    var valor = +(Number(agora) || 0).toFixed(2);
    return valor > falta + 0.009;
}

function aplicarPlanoNoCaixa(db, plano, montar) {
    var criados = 0;
    (plano && plano.criar || []).forEach(function (item) {
        var lanc = montar(item);
        if (!lanc) return;
        if (item.conta === 'banco') {
            if (!db.caixaBanco) db.caixaBanco = [];
            db.caixaBanco.push(lanc);
        } else {
            if (!db.caixa) db.caixa = [];
            db.caixa.push(lanc);
        }
        criados += 1;
    });
    return criados;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        numeroCampoInformado: numeroCampoInformado,
        canalRecebimentoOs: canalRecebimentoOs,
        osPertenceAoCanal: osPertenceAoCanal,
        formaCaixaEhDigital: formaCaixaEhDigital,
        idRecebimentoEstavel: idRecebimentoEstavel,
        alvoValorCaixa: alvoValorCaixa,
        recebimentosParaCaixa: recebimentosParaCaixa,
        planoCaixaOs: planoCaixaOs,
        planoCaixaVenda: planoCaixaVenda,
        recebimentoOsExcedeSaldo: recebimentoOsExcedeSaldo,
        aplicarPlanoNoCaixa: aplicarPlanoNoCaixa
    };
}
