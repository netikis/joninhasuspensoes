'use strict';
/* Bruto, desconto e líquido do mês. Desconto não é saída de caixa. Sem DOM. */

function dmMoeda(n) {
    return +(Number(n) || 0).toFixed(2);
}

function dmDataISO(v) {
    var d = String(v || '').slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
}

function dmEhOrcamento(doc) {
    return String((doc && doc.tipo) || '').toUpperCase() === 'ORCAMENTO';
}

function dmDocCancelado(doc) {
    if (!doc) return true;
    if (doc.cancelado === true) return true;
    if (doc.estornado === true) return true;
    return String(doc.statusPagamento || '').toUpperCase() === 'CANCELADO';
}

function dmLancAtivo(x) {
    if (typeof lancamentoAtivoNoCaixa === 'function') return lancamentoAtivoNoCaixa(x);
    if (!x) return false;
    if (x.estornado === true) return false;
    if (x.estornoDe) return false;
    return true;
}

function dmCompetenciaLanc(x) {
    if (typeof competenciaLancamento === 'function') return competenciaLancamento(x);
    return dmDataISO(x && (x.competencia || x.data || x.pagoEm || x.criadoEm));
}

function brutoDocumentoDesconto(doc) {
    if (!doc) return 0;
    if (doc.totalBruto != null && Number(doc.totalBruto) > 0) return dmMoeda(doc.totalBruto);
    if (doc.subtotal != null && Number(doc.subtotal) > 0) return dmMoeda(doc.subtotal);
    var soma = 0;
    (doc.itens || []).forEach(function (it) {
        if (!it) return;
        if (it.total != null) soma += Number(it.total) || 0;
        else if (it.valor != null) soma += Number(it.valor) || 0;
        else soma += (Number(it.venda) || 0) * (Number(it.qtd) || 1);
    });
    if (soma > 0.009) return dmMoeda(soma);
    var desc = valorDescontoDocumento(0, doc);
    var total = Number(doc.total != null ? doc.total : doc.valor) || 0;
    return dmMoeda(total + desc);
}

function valorDescontoDocumento(bruto, doc) {
    var descR = Number(doc && doc.descontoReais) || 0;
    var descP = Number(doc && doc.descontoPerc) || 0;
    var descPercValor = Number(doc && doc.descontoPercValor) || 0;
    bruto = Number(bruto) || 0;
    if (descR < 0) descR = 0;
    if (descP < 0) descP = 0;
    if (!(descPercValor > 0) && descP > 0) {
        descPercValor = dmMoeda(Math.max(0, bruto - descR) * descP / 100);
    }
    var desc = dmMoeda(descR + descPercValor);
    if (desc > bruto) desc = dmMoeda(bruto);
    return desc;
}

function liquidoDocumentoDesconto(doc) {
    var bruto = brutoDocumentoDesconto(doc);
    return Math.max(0, dmMoeda(bruto - valorDescontoDocumento(bruto, doc)));
}

function competenciaDocumentoMes(doc, origem) {
    if (!doc) return '';
    if (origem === 'venda') {
        return dmDataISO(doc.dataEmissao) || dmDataISO(doc.criadoEm);
    }
    return dmDataISO(doc.entrada) || dmDataISO(doc.saida) || dmDataISO(doc.criadoEm);
}

function documentoEntraResumoMes(doc) {
    if (!doc || dmDocCancelado(doc)) return false;
    if (dmEhOrcamento(doc)) return false;
    if (String(doc.status || '') === 'Agendado') return false;
    return true;
}

function recebimentosAtivosDocumento(doc, db, campoId) {
    var id = String((doc && doc.id) || '');
    var lista = [];
    function walk(arr) {
        (arr || []).forEach(function (l) {
            if (!l || l.tipo !== 'entrada' || !dmLancAtivo(l)) return;
            if (String(l[campoId] || '') !== id) return;
            lista.push({
                valor: dmMoeda(l.valor),
                competencia: dmCompetenciaLanc(l)
            });
        });
    }
    if (db) {
        walk(db.caixa);
        walk(db.caixaBanco);
    }
    return lista;
}

function recebidoFallbackDocumento(doc) {
    if (!doc) return 0;
    if (doc.valorRecebido != null) return Math.max(0, dmMoeda(doc.valorRecebido));
    if (String(doc.statusPagamento || '').toUpperCase() === 'PAGO') return liquidoDocumentoDesconto(doc);
    return 0;
}

function proporcaoNoPeriodo(doc, db, campoId, origem, periodo) {
    var liq = liquidoDocumentoDesconto(doc);
    if (!(liq > 0.009)) return 0;
    var ini = dmDataISO(periodo && periodo.inicio);
    var fim = dmDataISO(periodo && periodo.fim);
    function dentro(d) {
        if (!d) return false;
        if (ini && d < ini) return false;
        if (fim && d > fim) return false;
        return true;
    }
    var recs = recebimentosAtivosDocumento(doc, db, campoId);
    var recPeriodo = 0;
    var recTotal = 0;
    if (recs.length) {
        recs.forEach(function (r) {
            recTotal += r.valor;
            if (dentro(r.competencia)) recPeriodo += r.valor;
        });
    } else {
        recTotal = recebidoFallbackDocumento(doc);
        if (dentro(competenciaDocumentoMes(doc, origem))) recPeriodo = recTotal;
    }
    recPeriodo = dmMoeda(recPeriodo);
    recTotal = dmMoeda(recTotal);
    if (!(recPeriodo > 0.009) || !(recTotal > 0.009)) return 0;
    var propTotal = recTotal >= liq - 0.009 ? 1 : recTotal / liq;
    var propPeriodo = recPeriodo / liq;
    if (propPeriodo > propTotal) propPeriodo = propTotal;
    if (propPeriodo > 1) propPeriodo = 1;
    return propPeriodo;
}

function contribuicaoDescontoDocumento(doc, db, campoId, origem, periodo) {
    if (!documentoEntraResumoMes(doc)) {
        return { bruto: 0, desconto: 0, liquido: 0, proporcao: 0 };
    }
    var bruto = brutoDocumentoDesconto(doc);
    var desconto = valorDescontoDocumento(bruto, doc);
    var liquido = Math.max(0, dmMoeda(bruto - desconto));
    var prop = proporcaoNoPeriodo(doc, db, campoId, origem || (doc.tipo ? 'venda' : 'os'), periodo || {});
    return {
        bruto: dmMoeda(bruto * prop),
        desconto: dmMoeda(desconto * prop),
        liquido: dmMoeda(liquido * prop),
        proporcao: prop
    };
}

function resumoDescontoPeriodo(db, periodo) {
    periodo = periodo || {};
    var bruto = 0;
    var desconto = 0;
    var vistos = {};
    ((db && db.atendimentos) || []).forEach(function (a) {
        if (!a) return;
        var chave = 'os:' + String(a.id || '');
        if (a.id && vistos[chave]) return;
        if (a.id) vistos[chave] = true;
        var c = contribuicaoDescontoDocumento(a, db, 'atendimentoId', 'os', periodo);
        bruto += c.bruto;
        desconto += c.desconto;
    });
    ((db && db.orcamentos) || []).forEach(function (o) {
        if (!o) return;
        var chave = 'vd:' + String(o.id || '');
        if (o.id && vistos[chave]) return;
        if (o.id) vistos[chave] = true;
        var c = contribuicaoDescontoDocumento(o, db, 'vendaId', 'venda', periodo);
        bruto += c.bruto;
        desconto += c.desconto;
    });
    bruto = dmMoeda(bruto);
    desconto = dmMoeda(desconto);
    return {
        bruto: bruto,
        desconto: desconto,
        liquido: Math.max(0, dmMoeda(bruto - desconto))
    };
}

function resumoDescontoMes(db, ym, fimOpcional) {
    var mes = String(ym || '').slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(mes)) return { bruto: 0, desconto: 0, liquido: 0 };
    var fim = dmDataISO(fimOpcional) || (mes + '-31');
    return resumoDescontoPeriodo(db, { inicio: mes + '-01', fim: fim });
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        valorDescontoDocumento: valorDescontoDocumento,
        brutoDocumentoDesconto: brutoDocumentoDesconto,
        liquidoDocumentoDesconto: liquidoDocumentoDesconto,
        competenciaDocumentoMes: competenciaDocumentoMes,
        documentoEntraResumoMes: documentoEntraResumoMes,
        contribuicaoDescontoDocumento: contribuicaoDescontoDocumento,
        resumoDescontoPeriodo: resumoDescontoPeriodo,
        resumoDescontoMes: resumoDescontoMes
    };
}
