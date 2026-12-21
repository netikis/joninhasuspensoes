'use strict';
/* Comissão só sobre recebimento ativo, com percentual congelado e fechamento único. Sem DOM. */

function crMoeda(n) {
    return +(Number(n) || 0).toFixed(2);
}

function crDocCancelado(doc) {
    if (!doc) return true;
    if (doc.cancelado === true) return true;
    return String(doc.statusPagamento || '').toUpperCase() === 'CANCELADO';
}

function crEhOrcamento(doc) {
    return String((doc && doc.tipo) || '').toUpperCase() === 'ORCAMENTO';
}

function crEhGarantia(doc) {
    if (!doc) return false;
    if (doc.ehGarantia === true) return true;
    return String(doc.tipoLancamento || '').toUpperCase() === 'GARANTIA';
}

function crEhAgendada(doc) {
    return String((doc && doc.status) || '') === 'Agendado';
}

function crTotalDoc(doc) {
    if (!doc) return 0;
    if (doc.total != null) return crMoeda(doc.total);
    if (doc.valor != null) return crMoeda(doc.valor);
    return 0;
}

function crLancAtivo(x) {
    if (typeof lancamentoAtivoNoCaixa === 'function') return lancamentoAtivoNoCaixa(x);
    if (!x) return false;
    if (x.estornado === true) return false;
    if (x.estornoDe) return false;
    return true;
}

function valorRecebidoAtivoDoc(doc, db, campoId) {
    if (!doc || crDocCancelado(doc)) return 0;
    var id = String(doc.id || '');
    var soma = 0;
    var achou = false;
    function walk(lista) {
        (lista || []).forEach(function (l) {
            if (!l || l.tipo !== 'entrada' || !crLancAtivo(l)) return;
            if (String(l[campoId] || '') !== id) return;
            achou = true;
            soma += Number(l.valor) || 0;
        });
    }
    if (db) {
        walk(db.caixa);
        walk(db.caixaBanco);
    }
    if (achou) return crMoeda(soma);
    if (doc.valorRecebido != null) return Math.max(0, crMoeda(doc.valorRecebido));
    var st = String(doc.statusPagamento || '').toUpperCase();
    if (st === 'PAGO') return crTotalDoc(doc);
    return 0;
}

function documentoGeraComissao(doc, db, campoId) {
    if (!doc || crDocCancelado(doc)) return false;
    if (crEhOrcamento(doc)) return false;
    if (crEhAgendada(doc)) return false;
    var recebido = valorRecebidoAtivoDoc(doc, db, campoId || (doc.tipo ? 'vendaId' : 'atendimentoId'));
    if (!(recebido > 0.009)) return false;
    if (crEhGarantia(doc) && !(recebido > 0.009)) return false;
    return true;
}

function proporcaoRecebidaDoc(doc, db, campoId) {
    var total = crTotalDoc(doc);
    var recebido = valorRecebidoAtivoDoc(doc, db, campoId);
    if (!(total > 0.009) || !(recebido > 0.009)) return 0;
    if (recebido >= total - 0.009) return 1;
    return recebido / total;
}

function pctCongeladoItem(it) {
    if (!it || it.comissaoPct == null || it.comissaoPct === '') return null;
    var p = Number(it.comissaoPct);
    if (isNaN(p) || p < 0) return 0;
    return p;
}

function pctCadastroTipo(f, tipoMao) {
    if (!f) return 0;
    var t = tipoMao || 'servico';
    if (typeof ehTipoMaoAmortOriginal === 'function' && ehTipoMaoAmortOriginal(t)) return 0;
    var campo = t === 'alinhamento'
        ? f.comissaoAlinhamentoPct
        : (t === 'amortecedor' ? f.comissaoAmortecedorPct : f.comissaoServicoPct);
    if (campo != null && campo !== '') {
        var p = Number(campo);
        return isNaN(p) || p < 0 ? 0 : p;
    }
    if (f.comissaoPct != null && f.comissaoPct !== '') {
        var leg = Number(f.comissaoPct);
        return isNaN(leg) || leg < 0 ? 0 : leg;
    }
    return 0;
}

function baseItemComissao(it) {
    if (!it) return 0;
    if (it.total != null) return crMoeda(it.total);
    if (it.valor != null) return crMoeda(it.valor);
    var q = Math.max(1, Number(it.qtd) || 1);
    if (it.venda != null) return crMoeda((Number(it.venda) || 0) * q);
    return 0;
}

function comissaoCheiaItem(it) {
    if (!it || !it.funcionarioId) return { pct: 0, valor: 0, base: 0 };
    var base = baseItemComissao(it);
    var tipo = it.tipoMao || ((it.tipo || it.origem) === 'mao' ? 'servico' : '');
    if (typeof ehTipoMaoAmortOriginal === 'function' && ehTipoMaoAmortOriginal(tipo)) {
        var fixo = it.comissaoValor != null ? Number(it.comissaoValor) : 0;
        return { pct: 0, valor: crMoeda(fixo), base: base, pctTxt: 'fixo' };
    }
    var pct = pctCongeladoItem(it);
    if (pct == null) {
        if (it.comissaoValor != null && Number(it.comissaoValor) > 0 && base > 0) {
            return { pct: 0, valor: crMoeda(it.comissaoValor), base: base, pctTxt: 'gravado' };
        }
        pct = 0;
    }
    var valor = pct > 0 && base > 0 ? crMoeda(base * pct / 100) : 0;
    return { pct: pct, valor: valor, base: base, pctTxt: String(pct) + '%' };
}

function itensComissaoDocumento(doc, db, op) {
    op = op || {};
    var campoId = op.campoId || (doc && doc.tipo ? 'vendaId' : 'atendimentoId');
    if (!documentoGeraComissao(doc, db, campoId)) return [];
    var prop = proporcaoRecebidaDoc(doc, db, campoId);
    var recebido = valorRecebidoAtivoDoc(doc, db, campoId);
    var fidDoc = doc.mecanicoId || doc.funcionarioId || '';
    var out = [];
    (doc.itens || []).forEach(function (it, idx) {
        if (!it) return;
        var ehMao = (it.tipo || it.origem || '') === 'mao';
        var temCom = ehMao || (it.funcionarioId && it.tipoMao) || (Number(it.comissaoValor) > 0.009);
        if (!temCom) return;
        var fid = it.funcionarioId ? String(it.funcionarioId) : String(fidDoc || '');
        if (!fid) return;
        if (op.funcionarioId && fid !== String(op.funcionarioId)) return;
        var cheia = comissaoCheiaItem(Object.assign({}, it, { funcionarioId: fid }));
        var valor = crMoeda(cheia.valor * prop);
        var baseRec = crMoeda(cheia.base * prop);
        if (!(valor > 0.009) && !(cheia.pct === 0 && cheia.base > 0)) {
            if (!(valor > 0.009)) return;
        }
        if (!(valor > 0.009) && cheia.pct !== 0) return;
        if (cheia.pct === 0 && !(cheia.valor > 0.009)) {
            /* 0% congelado entra no fechamento como zero, sem cair no cadastro */
        }
        out.push({
            chave: String(op.origem || (doc.tipo ? 'venda' : 'os')) + ':' + String(doc.id) + ':' + idx + ':' + fid,
            origem: op.origem || (doc.tipo ? 'venda' : 'os'),
            documentoId: String(doc.id),
            itemIdx: idx,
            funcionarioId: fid,
            desc: it.desc || (ehMao ? 'Mão de obra' : 'Item'),
            base: cheia.base,
            baseRecebida: baseRec,
            valorRecebidoDoc: recebido,
            pct: cheia.pct,
            pctTxt: cheia.pctTxt,
            comissaoCheia: cheia.valor,
            valor: valor,
            data: String(doc.entrada || doc.dataEmissao || doc.data || doc.criadoEm || '').slice(0, 10)
        });
    });
    return out.filter(function (x) { return x.pct === 0 || x.valor > 0.009 || x.comissaoCheia > 0.009; });
}

function listarItensComissaoPeriodo(db, op) {
    op = op || {};
    var out = [];
    (db && db.atendimentos || []).forEach(function (a) {
        itensComissaoDocumento(a, db, { campoId: 'atendimentoId', origem: 'os', funcionarioId: op.funcionarioId }).forEach(function (it) {
            out.push(it);
        });
    });
    (db && db.orcamentos || []).forEach(function (o) {
        itensComissaoDocumento(o, db, { campoId: 'vendaId', origem: 'venda', funcionarioId: op.funcionarioId }).forEach(function (it) {
            out.push(it);
        });
    });
    return out;
}

function somaComissaoDocumento(doc, db, campoId) {
    return crMoeda(itensComissaoDocumento(doc, db, { campoId: campoId }).reduce(function (s, x) {
        return s + (Number(x.valor) || 0);
    }, 0));
}

function acharFechamentoComissao(db, funcId, ini, fim) {
    var lista = (db && db.fechamentosComissao) || [];
    for (var i = 0; i < lista.length; i++) {
        var f = lista[i];
        if (!f) continue;
        if (String(f.funcionarioId) !== String(funcId)) continue;
        if (String(f.inicio) === String(ini) && String(f.fim) === String(fim)) return f;
        if (!(String(f.fim) < String(ini) || String(f.inicio) > String(fim))) return f;
    }
    return null;
}

function itemJaFechado(db, chave) {
    var lista = (db && db.fechamentosComissao) || [];
    for (var i = 0; i < lista.length; i++) {
        var itens = (lista[i] && lista[i].itens) || [];
        for (var j = 0; j < itens.length; j++) {
            if (itens[j] && String(itens[j].chave) === String(chave)) return lista[i];
        }
    }
    return null;
}

function fecharComissaoPeriodo(db, op) {
    op = op || {};
    if (!db) return { ok: false, erro: 'Base ausente.' };
    var funcId = op.funcionarioId;
    var ini = String(op.inicio || '');
    var fim = String(op.fim || '');
    if (!funcId || !ini || !fim) return { ok: false, erro: 'Informe funcionário e período.' };
    var existente = acharFechamentoComissao(db, funcId, ini, fim);
    if (existente) {
        return { ok: false, codigo: 'duplicado', existente: existente, erro: 'Comissão deste período já foi fechada.' };
    }
    var itens = listarItensComissaoPeriodo(db, { funcionarioId: funcId }).filter(function (it) {
        if (itemJaFechado(db, it.chave)) return false;
        var d = String(it.data || '');
        if (d && (d < ini || d > fim)) return false;
        return true;
    });
    var total = crMoeda(itens.reduce(function (s, x) { return s + (Number(x.valor) || 0); }, 0));
    var rec = {
        id: op.id || ('fc-' + funcId + '-' + ini + '-' + fim),
        funcionarioId: String(funcId),
        inicio: ini,
        fim: fim,
        itens: itens.map(function (it) {
            return {
                chave: it.chave,
                origem: it.origem,
                documentoId: it.documentoId,
                itemIdx: it.itemIdx,
                valorRecebido: it.valorRecebidoDoc,
                baseRecebida: it.baseRecebida,
                pct: it.pct,
                comissao: it.valor
            };
        }),
        total: total,
        criadoEm: op.criadoEm || new Date().toISOString()
    };
    if (!db.fechamentosComissao) db.fechamentosComissao = [];
    db.fechamentosComissao.push(rec);
    return { ok: true, fechamento: rec };
}

function registrarAjusteComissaoEstorno(db, doc, campoId, meta) {
    meta = meta || {};
    if (!db || !doc) return [];
    var origem = campoId === 'vendaId' ? 'venda' : 'os';
    var atuais = itensComissaoDocumento(doc, db, { campoId: campoId, origem: origem });
    var mapaAtual = {};
    atuais.forEach(function (it) { mapaAtual[it.chave] = it; });
    var criados = [];
    (db.fechamentosComissao || []).forEach(function (f) {
        (f.itens || []).forEach(function (snap) {
            if (!snap || String(snap.documentoId) !== String(doc.id)) return;
            if (snap.origem && snap.origem !== origem) return;
            var agora = mapaAtual[snap.chave];
            var nova = agora ? Number(agora.valor) || 0 : 0;
            var antiga = Number(snap.comissao) || 0;
            var delta = crMoeda(nova - antiga);
            if (Math.abs(delta) < 0.009) return;
            var ja = (db.ajustesComissao || []).some(function (a) {
                return a && String(a.chave) === String(snap.chave) && String(a.fechamentoId) === String(f.id) &&
                    Math.abs((Number(a.valor) || 0) - delta) < 0.009;
            });
            if (ja) return;
            if (!db.ajustesComissao) db.ajustesComissao = [];
            var aj = {
                id: (meta.idPrefix || 'ajc') + '-' + snap.chave + '-' + (db.ajustesComissao.length + 1),
                fechamentoId: f.id,
                funcionarioId: f.funcionarioId,
                chave: snap.chave,
                documentoId: String(doc.id),
                origem: origem,
                valor: delta,
                motivo: meta.motivo || 'estorno de recebimento',
                periodoAberto: true,
                criadoEm: meta.quando || new Date().toISOString()
            };
            db.ajustesComissao.push(aj);
            criados.push(aj);
        });
    });
    return criados;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        valorRecebidoAtivoDoc: valorRecebidoAtivoDoc,
        documentoGeraComissao: documentoGeraComissao,
        proporcaoRecebidaDoc: proporcaoRecebidaDoc,
        pctCongeladoItem: pctCongeladoItem,
        pctCadastroTipo: pctCadastroTipo,
        comissaoCheiaItem: comissaoCheiaItem,
        itensComissaoDocumento: itensComissaoDocumento,
        listarItensComissaoPeriodo: listarItensComissaoPeriodo,
        somaComissaoDocumento: somaComissaoDocumento,
        acharFechamentoComissao: acharFechamentoComissao,
        fecharComissaoPeriodo: fecharComissaoPeriodo,
        registrarAjusteComissaoEstorno: registrarAjusteComissaoEstorno
    };
}
