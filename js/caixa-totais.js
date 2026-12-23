'use strict';
/* Totais únicos de caixa, fechamento e contas a receber. Sem DOM. */

function cxTotDataISO(v) {
    var d = String(v || '').slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
}

function dataLocalSaoPaulo(valor) {
    if (valor == null || valor === '') return '';
    if (valor instanceof Date) {
        if (isNaN(valor.getTime())) return '';
        return formatarDataSaoPaulo(valor);
    }
    var s = String(valor).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    var d = new Date(s);
    if (!isNaN(d.getTime()) && (/[zZ]|[+-]\d{2}:?\d{2}$/.test(s) || s.indexOf('T') >= 0)) {
        return formatarDataSaoPaulo(d);
    }
    return cxTotDataISO(s);
}

function formatarDataSaoPaulo(d) {
    try {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Sao_Paulo',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).format(d);
    } catch (e) {
        var local = new Date(d.getTime() - 3 * 60 * 60 * 1000);
        return local.toISOString().slice(0, 10);
    }
}

function competenciaLancamento(x) {
    if (!x) return '';
    if (cxTotDataISO(x.competencia)) return cxTotDataISO(x.competencia);
    var melhor = x.data || x.pagoEm || x.criadoEm || '';
    return dataLocalSaoPaulo(melhor);
}

function gravarCompetenciaLancamento(lanc, competenciaOpcional) {
    if (!lanc) return lanc;
    if (!lanc.criadoEm) lanc.criadoEm = new Date().toISOString();
    var comp = cxTotDataISO(competenciaOpcional) || competenciaLancamento(lanc) || dataLocalSaoPaulo(lanc.criadoEm);
    if (comp) lanc.competencia = comp;
    return lanc;
}

function alterarCompetenciaLancamento(db, lancId, novaData) {
    var ymd = cxTotDataISO(novaData) || dataLocalSaoPaulo(novaData);
    if (!db || !lancId || !ymd) return { ok: false, erro: 'Informe o lançamento e a data.' };
    var listas = [db.caixa || [], db.caixaBanco || []];
    for (var i = 0; i < listas.length; i++) {
        for (var j = 0; j < listas[i].length; j++) {
            var l = listas[i][j];
            if (!l || String(l.id) !== String(lancId)) continue;
            l.competencia = ymd;
            l.pagoEm = ymd;
            l.data = ymd;
            l.atualizadoEm = new Date().toISOString();
            return { ok: true, lancamento: l };
        }
    }
    return { ok: false, erro: 'Lançamento não encontrado.' };
}

function cxTotDataLanc(x) {
    return competenciaLancamento(x);
}

function cxTotAtivo(x) {
    if (typeof lancamentoAtivoNoCaixa === 'function') return lancamentoAtivoNoCaixa(x);
    if (!x) return false;
    if (x.estornado === true) return false;
    if (x.estornoDe) return false;
    return true;
}

function cxTotFechamentoLanc(x) {
    return !!(x && (x.tipo === 'fechamento' || x.origemFechamento || x.fechamentoId));
}

function cxTotCfg(db) {
    return (db && db.caixaConfig) || {};
}

function cxTotMoeda(n) {
    return +(Number(n) || 0).toFixed(2);
}

function saldoAbertoDocumentoCaixa(doc, campoTotal) {
    if (!doc) return 0;
    if (doc.cancelado === true) return 0;
    var st = String(doc.statusPagamento || '').toUpperCase();
    if (st === 'PAGO' || st === 'CANCELADO') return 0;
    var aberto = doc.saldoAberto != null
        ? Number(doc.saldoAberto)
        : Math.max(0, (Number(doc[campoTotal] != null ? doc[campoTotal] : (doc.total != null ? doc.total : doc.valor)) || 0) - (Number(doc.valorRecebido) || 0));
    if (!(aberto > 0.009)) return 0;
    return cxTotMoeda(aberto);
}

function idsIncluidosFechamentos(db) {
    var ids = {};
    (db && db.fechamentosCaixa || []).forEach(function (f) {
        (f && f.idsIncluidos || []).forEach(function (id) {
            if (id) ids[String(id)] = f;
        });
    });
    var corteIds = cxTotCfg(db).cortePainelIds || [];
    (corteIds || []).forEach(function (id) {
        if (id && !ids[String(id)]) ids[String(id)] = { cortePainel: true };
    });
    return ids;
}

function corteTemporalPainel(db) {
    var cfg = cxTotCfg(db);
    return String(cfg.cortePainelEm || cfg.fechadoEm || cfg.zeradoEm || '');
}

function unirIdsCortePainel(cfg, ids) {
    var mapa = {};
    (cfg.cortePainelIds || []).forEach(function (id) {
        if (id) mapa[String(id)] = true;
    });
    (ids || []).forEach(function (id) {
        if (id) mapa[String(id)] = true;
    });
    cfg.cortePainelIds = Object.keys(mapa);
    return cfg.cortePainelIds;
}

function fechamentoAlcancaPeriodoAberto(db, fim) {
    fim = cxTotDataISO(fim);
    if (!fim) return false;
    var idsFechados = idsIncluidosFechamentos(db);
    var corte = corteTemporalPainel(db);
    var listas = [((db && db.caixa) || []), ((db && db.caixaBanco) || [])];
    for (var i = 0; i < listas.length; i++) {
        for (var j = 0; j < listas[i].length; j++) {
            var x = listas[i][j];
            if (!x || cxTotFechamentoLanc(x) || !cxTotAtivo(x)) continue;
            if (x.tipo !== 'entrada' && x.tipo !== 'saida') continue;
            if (!lancamentoNoPeriodoAberto(db, x, idsFechados, corte)) continue;
            var d = cxTotDataLanc(x);
            if (d && d > fim) return false;
        }
    }
    return true;
}

function aplicarCortePainelFechamento(db, rec) {
    if (!db) return;
    if (!db.caixaConfig) db.caixaConfig = {};
    var cfg = db.caixaConfig;
    unirIdsCortePainel(cfg, rec && rec.idsIncluidos);
    var fim = rec && (rec.periodoAte || rec.data);
    if (fechamentoAlcancaPeriodoAberto(db, fim)) {
        var corte = String((rec && (rec.sequenciaCorte || rec.criadoEm)) || '');
        if (corte && (!cfg.cortePainelEm || corte > cfg.cortePainelEm)) {
            cfg.cortePainelEm = corte;
            cfg.fechadoEm = corte;
        }
    }
    cfg.atualizadoEm = (rec && rec.criadoEm) || cfg.atualizadoEm;
}

function lancamentoNoPeriodoAberto(db, x, idsFechados, corte) {
    if (!x || cxTotFechamentoLanc(x)) return false;
    var id = String(x.id || '');
    if (id && idsFechados[id]) return false;
    if (!corte) return true;
    var marca = String(x.criadoEm || x.data || '');
    if (marca.length <= 10) marca = marca + 'T23:59:59.999';
    return marca > corte;
}

function snapshotLancamentoFechamento(x, conta) {
    return {
        id: String(x.id || ''),
        tipo: x.tipo,
        valor: cxTotMoeda(x.valor),
        conta: conta,
        data: cxTotDataLanc(x)
    };
}

function coletarLancamentosPeriodo(db, ini, fim) {
    var ids = [];
    var snap = [];
    function walk(lista, conta) {
        (lista || []).forEach(function (x) {
            if (!x || cxTotFechamentoLanc(x) || !cxTotAtivo(x)) return;
            if (x.tipo !== 'entrada' && x.tipo !== 'saida') return;
            var d = cxTotDataLanc(x);
            if (ini && d && d < ini) return;
            if (fim && d && d > fim) return;
            if (x.id) ids.push(String(x.id));
            snap.push(snapshotLancamentoFechamento(x, conta));
        });
    }
    walk(db && db.caixa, 'balcao');
    walk(db && db.caixaBanco, 'banco');
    return { ids: ids, snapshot: snap };
}

function acharLancamentoPorId(db, id) {
    var sid = String(id || '');
    var listas = [(db && db.caixa) || [], (db && db.caixaBanco) || []];
    for (var i = 0; i < listas.length; i++) {
        for (var j = 0; j < listas[i].length; j++) {
            var l = listas[i][j];
            if (l && String(l.id) === sid) return l;
        }
    }
    return null;
}

function ajustesDeFechamentos(db) {
    var ajustes = [];
    (db && db.fechamentosCaixa || []).forEach(function (f) {
        var snap = (f && f.snapshotLancamentos) || [];
        if (!snap.length && f && f.idsIncluidos) {
            snap = (f.idsIncluidos || []).map(function (id) {
                var l = acharLancamentoPorId(db, id);
                return l ? snapshotLancamentoFechamento(l, l.conta === 'banco' ? 'banco' : 'balcao') : { id: String(id) };
            });
        }
        snap.forEach(function (s) {
            if (!s || !s.id) return;
            var atual = acharLancamentoPorId(db, s.id);
            var valorOrig = cxTotMoeda(s.valor);
            var ativo = atual && cxTotAtivo(atual);
            var valorAtual = ativo ? cxTotMoeda(atual.valor) : 0;
            if (ativo && Math.abs(valorAtual - valorOrig) < 0.009) return;
            var tipo = (atual && atual.tipo) || s.tipo || 'entrada';
            var delta = tipo === 'saida' ? cxTotMoeda(valorOrig - valorAtual) : cxTotMoeda(valorAtual - valorOrig);
            ajustes.push({
                id: s.id,
                fechamentoId: f.id || '',
                conta: s.conta || 'balcao',
                tipo: tipo,
                valorOriginal: valorOrig,
                valorAtual: valorAtual,
                deltaSaldo: delta,
                motivo: !atual ? 'excluido' : 'estornado'
            });
        });
    });
    return ajustes;
}

function somarContaCaixa(db, lista, conta, op) {
    op = op || {};
    var entradas = 0;
    var saidas = 0;
    var ids = [];
    var idsFechados = op.modo === 'aberto' ? idsIncluidosFechamentos(db) : {};
    var corte = op.modo === 'aberto' ? corteTemporalPainel(db) : '';
    (lista || []).forEach(function (x) {
        if (!x || cxTotFechamentoLanc(x) || !cxTotAtivo(x)) return;
        if (x.tipo !== 'entrada' && x.tipo !== 'saida') return;
        if (op.modo === 'aberto') {
            if (!lancamentoNoPeriodoAberto(db, x, idsFechados, corte)) return;
        } else {
            var d = cxTotDataLanc(x);
            if (op.inicio && d && d < op.inicio) return;
            if (op.fim && d && d > op.fim) return;
        }
        var v = Number(x.valor) || 0;
        if (x.tipo === 'entrada') entradas += v;
        else saidas += v;
        if (x.id) ids.push(String(x.id));
    });
    var inicial = conta === 'banco'
        ? (Number(cxTotCfg(db).inicialBanco) || 0)
        : (Number(cxTotCfg(db).inicialBalcao) || 0);
    if (op.incluirAbertura === false) inicial = 0;
    var ajustes = 0;
    if (op.modo === 'aberto') {
        ajustesDeFechamentos(db).forEach(function (a) {
            if ((a.conta || 'balcao') === conta) ajustes += Number(a.deltaSaldo) || 0;
        });
    }
    entradas = cxTotMoeda(entradas);
    saidas = cxTotMoeda(saidas);
    ajustes = cxTotMoeda(ajustes);
    inicial = cxTotMoeda(inicial);
    return {
        conta: conta,
        inicial: inicial,
        entradas: entradas,
        saidas: saidas,
        ajustes: ajustes,
        saldo: cxTotMoeda(inicial + entradas - saidas + ajustes),
        ids: ids
    };
}

function dataBrCurtaCaixa(ymd) {
    var d = cxTotDataISO(ymd);
    if (!d) return '';
    return d.slice(8, 10) + '/' + d.slice(5, 7);
}

function fechamentosDoMesCaixa(db, ym) {
    var mes = String(ym || '').slice(0, 7);
    var lista = [];
    (db && db.fechamentosCaixa || []).forEach(function (f) {
        if (!f) return;
        var p = periodoFechamentoDe(f);
        var data = (p && (p.fim || p.inicio)) || cxTotDataISO(f.data) || cxTotDataISO(f.criadoEm);
        if (data && data.slice(0, 7) === mes) lista.push(f);
        else if (p && p.inicio && p.inicio.slice(0, 7) === mes) lista.push(f);
    });
    return lista;
}

function ultimoFechamentoDoMesCaixa(db, ym) {
    var lista = fechamentosDoMesCaixa(db, ym);
    if (!lista.length) return null;
    lista.sort(function (a, b) {
        return String(a.criadoEm || a.data || '').localeCompare(String(b.criadoEm || b.data || ''));
    });
    return lista[lista.length - 1];
}

function totaisAlinhadosCaixa(db, hoje) {
    db = db || {};
    var dia = cxTotDataISO(hoje) || '';
    if (!dia) {
        dia = (typeof hojeISO === 'function') ? hojeISO() : new Date().toISOString().slice(0, 10);
    }
    var ym = dia.slice(0, 7);
    var inicio = ym + '-01';
    var mes = totaisCaixaUnico(db, { modo: 'periodo', inicio: inicio, fim: dia, incluirAbertura: false });
    var aberto = totaisCaixaUnico(db, { modo: 'aberto', incluirAbertura: true });
    var fech = ultimoFechamentoDoMesCaixa(db, ym);
    var temFechamentoMes = !!fech;
    var dataFech = '';
    if (fech) {
        var p = periodoFechamentoDe(fech);
        dataFech = dataBrCurtaCaixa((p && (p.fim || p.inicio)) || fech.data || fech.criadoEm);
    }
    var mesIgualAberto = !temFechamentoMes
        && mes.entradas === aberto.entradas
        && mes.saidas === aberto.saidas
        && mes.balcao.entradas === aberto.balcao.entradas
        && mes.banco.entradas === aberto.banco.entradas
        && mes.balcao.saidas === aberto.balcao.saidas
        && mes.banco.saidas === aberto.banco.saidas;
    return {
        hoje: dia,
        inicioMes: inicio,
        ym: ym,
        temFechamentoMes: temFechamentoMes,
        mesIgualAberto: mesIgualAberto,
        dataFechamento: dataFech,
        rotuloMes: 'Mês atual (' + dataBrCurtaCaixa(inicio) + ' até hoje)',
        rotuloAberto: temFechamentoMes
            ? ('Período aberto (desde o fechamento de ' + dataFech + ')')
            : (mesIgualAberto
                ? ('Período aberto (igual ao mês atual · ' + dataBrCurtaCaixa(inicio) + ' até hoje)')
                : 'Período aberto (desde o último fechamento)'),
        mes: mes,
        aberto: aberto,
        abertoExibir: aberto
    };
}

function totaisCaixaUnico(db, op) {
    db = db || {};
    op = op || {};
    var modo = op.modo || 'periodo';
    var inicio = cxTotDataISO(op.inicio);
    var fim = cxTotDataISO(op.fim);
    var incluirAbertura = op.incluirAbertura !== false;
    var balcao = somarContaCaixa(db, db.caixa, 'balcao', {
        modo: modo, inicio: inicio, fim: fim, incluirAbertura: incluirAbertura
    });
    var banco = somarContaCaixa(db, db.caixaBanco, 'banco', {
        modo: modo, inicio: inicio, fim: fim, incluirAbertura: incluirAbertura
    });
    var ajustesLista = modo === 'aberto' ? ajustesDeFechamentos(db) : [];
    return {
        modo: modo,
        inicio: inicio,
        fim: fim,
        balcao: balcao,
        banco: banco,
        inicial: cxTotMoeda(balcao.inicial + banco.inicial),
        entradas: cxTotMoeda(balcao.entradas + banco.entradas),
        saidas: cxTotMoeda(balcao.saidas + banco.saidas),
        ajustes: cxTotMoeda(balcao.ajustes + banco.ajustes),
        ajustesLista: ajustesLista,
        saldo: cxTotMoeda(balcao.saldo + banco.saldo)
    };
}

function periodoFechamentoDe(f) {
    if (!f) return null;
    var ini = cxTotDataISO(f.periodoDe || f.data);
    var fim = cxTotDataISO(f.periodoAte || f.data);
    if (!ini || !fim) return null;
    return { inicio: ini, fim: fim, conta: f.conta || 'ambas' };
}

function periodosCruzam(aIni, aFim, bIni, bFim) {
    return !(aFim < bIni || aIni > bFim);
}

function validarFechamentoPeriodo(db, ini, fim, conta) {
    ini = cxTotDataISO(ini);
    fim = cxTotDataISO(fim);
    conta = conta || 'ambas';
    if (!ini || !fim || ini > fim) {
        return { ok: false, codigo: 'periodo', aviso: 'Informe o período (De / Até).' };
    }
    var existente = null;
    var cruzado = null;
    (db && db.fechamentosCaixa || []).forEach(function (f) {
        var p = periodoFechamentoDe(f);
        if (!p) return;
        var mesmaConta = p.conta === conta || p.conta === 'ambas' || conta === 'ambas';
        if (!mesmaConta) return;
        if (p.inicio === ini && p.fim === fim) {
            if (!existente) existente = f;
            return;
        }
        if (periodosCruzam(ini, fim, p.inicio, p.fim) && !cruzado) cruzado = f;
    });
    if (existente) {
        return {
            ok: false,
            codigo: 'duplicado',
            existente: existente,
            aviso: 'Este período já foi fechado. O fechamento existente foi mantido.'
        };
    }
    if (cruzado) {
        var pc = periodoFechamentoDe(cruzado);
        return {
            ok: false,
            codigo: 'sobreposto',
            existente: cruzado,
            aviso: 'Este período cruza um fechamento já gravado (' + pc.inicio + ' a ' + pc.fim + ').'
        };
    }
    return { ok: true };
}

function montarRegistroFechamento(db, ini, fim, extra) {
    extra = extra || {};
    var tot = totaisCaixaUnico(db, { modo: 'periodo', inicio: ini, fim: fim, incluirAbertura: true });
    var col = coletarLancamentosPeriodo(db, ini, fim);
    var agora = extra.criadoEm || new Date().toISOString();
    return {
        id: extra.id || ('fech-' + agora),
        data: fim,
        periodoDe: ini,
        periodoAte: fim,
        conta: extra.conta || 'ambas',
        porPeriodo: extra.porPeriodo !== false,
        inicialBalcao: tot.balcao.inicial,
        entradasBalcao: tot.balcao.entradas,
        saidasBalcao: tot.balcao.saidas,
        saldoBalcao: tot.balcao.saldo,
        inicialBanco: tot.banco.inicial,
        entradasBanco: tot.banco.entradas,
        saidasBanco: tot.banco.saidas,
        saldoBanco: tot.banco.saldo,
        inicial: tot.inicial,
        entradas: tot.entradas,
        saidas: tot.saidas,
        saldo: tot.saldo,
        idsIncluidos: col.ids,
        snapshotLancamentos: col.snapshot,
        sequenciaCorte: agora,
        contasReceber: totalContasReceber(db).total,
        criadoEm: agora
    };
}

function registrarFechamentoCaixa(db, ini, fim, extra) {
    extra = extra || {};
    var val = validarFechamentoPeriodo(db, ini, fim, extra.conta || 'ambas');
    if (!val.ok) return val;
    if (!db.fechamentosCaixa) db.fechamentosCaixa = [];
    var rec = montarRegistroFechamento(db, ini, fim, extra);
    db.fechamentosCaixa.push(rec);
    aplicarCortePainelFechamento(db, rec);
    return { ok: true, fechamento: rec };
}

function totalContasReceber(db) {
    db = db || {};
    var itens = [];
    var vistosOs = {};
    var vistosVd = {};
    (db.atendimentos || []).forEach(function (a) {
        if (!a || !a.id) return;
        var aberto = saldoAbertoDocumentoCaixa(a, 'total');
        if (!(aberto > 0.009)) return;
        vistosOs[String(a.id)] = true;
        itens.push({ origem: 'os', id: String(a.id), valor: aberto });
    });
    (db.orcamentos || []).forEach(function (o) {
        if (!o || !o.id) return;
        if (String(o.tipo || '').toUpperCase() !== 'VENDA') return;
        var aberto = saldoAbertoDocumentoCaixa(o, 'valor');
        if (!(aberto > 0.009)) return;
        vistosVd[String(o.id)] = true;
        itens.push({ origem: 'venda', id: String(o.id), valor: aberto });
    });
    (db.pendentes || []).forEach(function (p) {
        if (!p) return;
        var st = String(p.status || '').toLowerCase();
        if (st === 'pago' || st === 'cancelado') return;
        if (p.atendimentoId) {
            var os = (db.atendimentos || []).find(function (a) { return a && String(a.id) === String(p.atendimentoId); });
            if (os) {
                if (vistosOs[String(os.id)]) return;
                var abertoOs = saldoAbertoDocumentoCaixa(os, 'total');
                if (!(abertoOs > 0.009)) return;
                vistosOs[String(os.id)] = true;
                itens.push({ origem: 'os', id: String(os.id), valor: abertoOs });
                return;
            }
        }
        if (p.vendaId) {
            var vd = (db.orcamentos || []).find(function (o) { return o && String(o.id) === String(p.vendaId); });
            if (vd) {
                if (vistosVd[String(vd.id)]) return;
                var abertoVd = saldoAbertoDocumentoCaixa(vd, 'valor');
                if (!(abertoVd > 0.009)) return;
                vistosVd[String(vd.id)] = true;
                itens.push({ origem: 'venda', id: String(vd.id), valor: abertoVd });
                return;
            }
        }
        var v = cxTotMoeda(p.valor);
        if (!(v > 0.009)) return;
        itens.push({ origem: 'pendente', id: String(p.id || ''), valor: v });
    });
    var total = itens.reduce(function (s, x) { return s + (Number(x.valor) || 0); }, 0);
    return { total: cxTotMoeda(total), qtd: itens.length, itens: itens };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        totaisCaixaUnico: totaisCaixaUnico,
        totaisAlinhadosCaixa: totaisAlinhadosCaixa,
        fechamentosDoMesCaixa: fechamentosDoMesCaixa,
        totalContasReceber: totalContasReceber,
        validarFechamentoPeriodo: validarFechamentoPeriodo,
        registrarFechamentoCaixa: registrarFechamentoCaixa,
        aplicarCortePainelFechamento: aplicarCortePainelFechamento,
        fechamentoAlcancaPeriodoAberto: fechamentoAlcancaPeriodoAberto,
        montarRegistroFechamento: montarRegistroFechamento,
        coletarLancamentosPeriodo: coletarLancamentosPeriodo,
        ajustesDeFechamentos: ajustesDeFechamentos,
        saldoAbertoDocumentoCaixa: saldoAbertoDocumentoCaixa,
        dataLocalSaoPaulo: dataLocalSaoPaulo,
        competenciaLancamento: competenciaLancamento,
        gravarCompetenciaLancamento: gravarCompetenciaLancamento,
        alterarCompetenciaLancamento: alterarCompetenciaLancamento
    };
}
