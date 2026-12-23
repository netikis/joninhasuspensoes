'use strict';
/* Joninha — caixa / balcão / banco / pastas / relatórios (etapa 2.2) */

/* ---------- Caixa / Relatórios (modelo FH Control) ---------- */
function getCaixaConfig(db) {
    return Object.assign({
        inicialBalcao: 0,
        inicialBanco: 0,
        basePainelEntradas: 0,
        basePainelSaidas: 0,
        basePainelEntradasBanco: 0,
        basePainelSaidasBanco: 0,
        baseOficinaMes: '',
        baseOficinaInicio: '',
        baseOficinaPecas: 0,
        baseOficinaGanho: 0,
        baseOficinaMao: 0,
        basePainelGanho: 0,
        basePainelCusto: 0,
        pendOcultasPainel: {},
        atualizadoEm: '',
        zeradoEm: '',
        fechadoEm: '',
        osBloqueadasCaixa: {}
    }, (db && db.caixaConfig) || {});
}

var paginaAtualCaixa = 1;
var itensPorPaginaCaixa = 20;
var paginaAtualBanco = 1;
var itensPorPaginaBanco = 20;

function formaEhDigitalCx(forma) {
    if (typeof formaPagamentoEhDigital === 'function') return formaPagamentoEhDigital(forma);
    var f = String(forma || '').toLowerCase();
    return /pix|cart[aã]o|boleto|transfer/.test(f);
}

function dataLancISO(x) {
    if (typeof competenciaLancamento === 'function') return competenciaLancamento(x);
    if (typeof dataLocalSaoPaulo === 'function') {
        return dataLocalSaoPaulo(x && (x.competencia || x.data || x.pagoEm || x.criadoEm));
    }
    return String(x && (x.competencia || x.data || x.pagoEm || x.criadoEm) || '').slice(0, 10);
}

function fmtDataLancamento(x) {
    var d = dataLancISO(x);
    return (typeof fmtData === 'function') ? fmtData(d) : d;
}

function ordenarLancamentosPorData(lista) {
    return (lista || []).slice().sort(function (a, b) {
        var da = dataLancISO(a);
        var dbd = dataLancISO(b);
        if (da !== dbd) return String(dbd).localeCompare(String(da));
        return String(b.criadoEm || b.id || '').localeCompare(String(a.criadoEm || a.id || ''));
    });
}

function renderResumoCaixaHoje() {
    var tbody = document.getElementById('tabelaResumoPgto');
    if (!tbody) return;
    var db = carregarMain();
    var cfg = getCaixaConfig(db);
    var corte = cfg.zeradoEm || cfg.fechadoEm || '';
    var resumo = {};
    var resumoDigital = {};
    var qtdDespesas = 0;
    var totalDespesas = 0;

    function noCaixaAberto(x) {
        if (!x) return false;
        if (!corte) return true;
        return String(x.criadoEm || '') >= corte;
    }

    function addEntrada(mapa, forma, valor, icone) {
        var chave = forma || 'Outros';
        if (!mapa[chave]) mapa[chave] = { qtd: 0, total: 0, icone: icone || '💰' };
        mapa[chave].qtd++;
        mapa[chave].total += Number(valor) || 0;
    }

    (db.caixa || []).forEach(function (x) {
        if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(x)) return;
        if (!noCaixaAberto(x)) return;
        var valor = Number(x.valor) || 0;
        if (x.tipo === 'saida') {
            qtdDespesas++;
            totalDespesas += valor;
            return;
        }
        if (x.tipo !== 'entrada') return;
        var forma = x.forma || 'Dinheiro';
        if (formaEhDigitalCx(forma)) addEntrada(resumoDigital, forma.replace(/Cartão de /i, ''), valor, /pix/i.test(forma) ? '🌀' : '💳');
        else addEntrada(resumo, forma, valor, '💰');
    });
    (db.caixaBanco || []).forEach(function (x) {
        if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(x)) return;
        if (!noCaixaAberto(x)) return;
        var valor = Number(x.valor) || 0;
        if (x.tipo === 'saida') {
            qtdDespesas++;
            totalDespesas += valor;
            return;
        }
        if (x.tipo !== 'entrada') return;
        var forma = x.forma || 'PIX';
        addEntrada(resumoDigital, forma.replace(/Cartão de /i, ''), valor, /pix/i.test(forma) ? '🌀' : '💳');
    });

    var html = '';
    Object.keys(resumo).forEach(function (forma) {
        var r = resumo[forma];
        html += '<tr><td style="font-weight:700">' + esc(r.icone + ' ' + forma) +
            ' <small class="muted">(gaveta)</small></td>' +
            '<td style="text-align:center">' + r.qtd + '</td>' +
            '<td style="text-align:right;color:#2ecc71;font-weight:800">' + moeda(r.total) + '</td>' +
            '<td style="text-align:center"><span class="badge-cx entrada">ENTRADA</span></td></tr>';
    });
    Object.keys(resumoDigital).forEach(function (forma) {
        var r = resumoDigital[forma];
        html += '<tr><td style="font-weight:700">' + esc(r.icone + ' ' + forma) +
            ' <small class="muted">(banco — recebido hoje)</small></td>' +
            '<td style="text-align:center">' + r.qtd + '</td>' +
            '<td style="text-align:right;color:#5dade2;font-weight:800">' + moeda(r.total) + '</td>' +
            '<td style="text-align:center"><span class="badge-cx os">BANCO</span></td></tr>';
    });
    html += '<tr><td style="font-weight:700;color:#e74c3c">🔻 Despesas / Saídas</td>' +
        '<td style="text-align:center;color:#e74c3c">' + qtdDespesas + '</td>' +
        '<td style="text-align:right;color:#e74c3c;font-weight:800">- ' + moeda(totalDespesas) + '</td>' +
        '<td style="text-align:center"><span class="badge-cx despesas">SAÍDA</span></td></tr>';
    if (!Object.keys(resumo).length && !Object.keys(resumoDigital).length && !qtdDespesas) {
        html = '<tr><td colspan="4" class="muted" style="text-align:center">Sem movimentação no caixa aberto. Feche o caixa para zerar os cards — o mês continua no Relatório Caixa.</td></tr>';
    }
    tbody.innerHTML = html;
}

function mesclarCaixaConfig(localCfg, nuvemCfg) {
    var L = getCaixaConfig({ caixaConfig: localCfg });
    var N = getCaixaConfig({ caixaConfig: nuvemCfg });
    function mergeBloqueadas(a, b) {
        var out = {};
        [a || {}, b || {}].forEach(function (map) {
            Object.keys(map).forEach(function (id) {
                var t = new Date(map[id] || 0).getTime();
                var tOut = new Date(out[id] || 0).getTime();
                if (!out[id] || t >= tOut) out[id] = map[id];
            });
        });
        return out;
    }
    if (!nuvemCfg) return L;
    if (!localCfg) return N;
    var tL = new Date(L.atualizadoEm || 0).getTime();
    var tN = new Date(N.atualizadoEm || 0).getTime();
    var base;
    if (tL && tN) base = tL >= tN ? L : N;
    else if (tL && !tN) base = L;
    else if (!tL && tN) {
        if ((Number(L.inicialBalcao) || 0) > 0 || (Number(L.inicialBanco) || 0) > 0) base = L;
        else base = N;
    } else if ((Number(L.inicialBalcao) || 0) !== (Number(N.inicialBalcao) || 0) ||
        (Number(L.inicialBanco) || 0) !== (Number(N.inicialBanco) || 0)) {
        base = {
            inicialBalcao: Math.max(Number(L.inicialBalcao) || 0, Number(N.inicialBalcao) || 0),
            inicialBanco: Math.max(Number(L.inicialBanco) || 0, Number(N.inicialBanco) || 0),
            basePainelEntradas: Number(L.basePainelEntradas) || Number(N.basePainelEntradas) || 0,
            basePainelSaidas: Number(L.basePainelSaidas) || Number(N.basePainelSaidas) || 0,
            basePainelEntradasBanco: Number(L.basePainelEntradasBanco) || Number(N.basePainelEntradasBanco) || 0,
            basePainelSaidasBanco: Number(L.basePainelSaidasBanco) || Number(N.basePainelSaidasBanco) || 0,
            baseOficinaMes: L.baseOficinaMes || N.baseOficinaMes || '',
            baseOficinaInicio: L.baseOficinaInicio || N.baseOficinaInicio || '',
            baseOficinaPecas: Math.max(Number(L.baseOficinaPecas) || 0, Number(N.baseOficinaPecas) || 0),
            baseOficinaGanho: Math.max(Number(L.baseOficinaGanho) || 0, Number(N.baseOficinaGanho) || 0),
            baseOficinaMao: Math.max(Number(L.baseOficinaMao) || 0, Number(N.baseOficinaMao) || 0),
            zeradoEm: L.zeradoEm || N.zeradoEm || '',
            fechadoEm: L.fechadoEm || N.fechadoEm || '',
            atualizadoEm: L.atualizadoEm || N.atualizadoEm || new Date().toISOString()
        };
    } else {
        base = L;
    }
    base.osBloqueadasCaixa = mergeBloqueadas(L.osBloqueadasCaixa, N.osBloqueadasCaixa);
    return base;
}

function salvarCaixaConfigOficial(cfg) {
    if (typeof recusarAcaoFuncionario === 'function' && recusarAcaoFuncionario('Funcionário não altera o caixa.')) return cfg;
    cfg = getCaixaConfig({ caixaConfig: cfg });
    cfg.atualizadoEm = new Date().toISOString();
    var db = carregarMain();
    db.caixaConfig = cfg;
    salvarMain(db);
    agendarSyncAutomatico('salvar');
    return cfg;
}

function somarLista(lista, tipo) {
    return (lista || []).filter(function (x) {
        if (!x || x.tipo !== tipo) return false;
        if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(x)) return false;
        return true;
    }).reduce(function (s, x) { return s + (Number(x.valor) || 0); }, 0);
}

function somarListaPeriodo(lista, tipo, ini, fim) {
    return (lista || []).filter(function (x) {
        if (!x || x.tipo !== tipo) return false;
        if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(x)) return false;
        var d = dataLancISO(x);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
        if (ini && d < ini) return false;
        if (fim && d > fim) return false;
        return true;
    }).reduce(function (s, x) { return s + (Number(x.valor) || 0); }, 0);
}

function lancamentoEhSangria(x) {
    if (!x) return false;
    if (x.sangria === true || String(x.categoria || '') === 'sangria') return true;
    return /^sangria\b/i.test(String(x.descricao || ''));
}

function dataCaixaISO(x) {
    return dataLancISO(x);
}

function periodoMesCorrente() {
    var hoje = (typeof hojeISO === 'function') ? hojeISO() : new Date().toISOString().slice(0, 10);
    return { inicio: hoje.slice(0, 7) + '-01', fim: hoje, ym: hoje.slice(0, 7) };
}

function ultimoDiaMesAnteriorISO(hoje) {
    var dIso = (typeof dataISODia === 'function' ? dataISODia(hoje) : '') ||
        ((typeof hojeISO === 'function') ? hojeISO() : new Date().toISOString().slice(0, 10));
    var d = new Date(dIso.slice(0, 10) + 'T12:00:00');
    d.setDate(0);
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1);
    if (m.length < 2) m = '0' + m;
    var day = String(d.getDate());
    if (day.length < 2) day = '0' + day;
    return y + '-' + m + '-' + day;
}

function somarListaPeriodoFiltro(lista, tipo, ini, fim, pred) {
    return (lista || []).filter(function (x) {
        if (!x || x.tipo !== tipo) return false;
        if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(x)) return false;
        var d = dataCaixaISO(x);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
        if (ini && d < ini) return false;
        if (fim && d > fim) return false;
        if (pred && !pred(x)) return false;
        return true;
    }).reduce(function (s, x) { return s + (Number(x.valor) || 0); }, 0);
}

function totaisMesCorrentePainel(db) {
    db = db || ((typeof carregarMain === 'function') ? carregarMain() : carregar());
    var per = periodoMesCorrente();
    var tot = (typeof totaisCaixaUnico === 'function')
        ? totaisCaixaUnico(db, { modo: 'periodo', inicio: per.inicio, fim: per.fim, incluirAbertura: false })
        : null;
    var sangrias = somarListaPeriodoFiltro(db.caixa, 'saida', per.inicio, per.fim, lancamentoEhSangria) +
        somarListaPeriodoFiltro(db.caixaBanco, 'saida', per.inicio, per.fim, lancamentoEhSangria);
    return {
        inicio: per.inicio,
        fim: per.fim,
        ym: per.ym,
        entradasBrutas: tot ? tot.entradas : 0,
        sangrias: sangrias,
        entradas: tot ? tot.entradas : 0,
        saidas: tot ? tot.saidas : 0,
        saldo: tot ? tot.saldo : 0
    };
}
window.totaisMesCorrentePainel = totaisMesCorrentePainel;
window.ultimoDiaMesAnteriorISO = ultimoDiaMesAnteriorISO;
window.lancamentoEhSangria = lancamentoEhSangria;

function totaisPainelLista(lista, baseEnt, baseSai, inicial) {
    var fakeDb = { caixa: lista || [], caixaBanco: [], caixaConfig: { inicialBalcao: Number(inicial) || 0 } };
    var tot = (typeof totaisCaixaUnico === 'function')
        ? totaisCaixaUnico(fakeDb, { modo: 'aberto', incluirAbertura: true }).balcao
        : { inicial: Number(inicial) || 0, entradas: somarLista(lista, 'entrada'), saidas: somarLista(lista, 'saida'), saldo: 0, ajustes: 0 };
    if (!(typeof totaisCaixaUnico === 'function')) tot.saldo = tot.inicial + tot.entradas - tot.saidas;
    return {
        brutasE: tot.entradas,
        brutasS: tot.saidas,
        inicial: tot.inicial,
        entradas: tot.entradas,
        saidas: tot.saidas,
        ajustes: tot.ajustes || 0,
        saldo: tot.saldo
    };
}

function pintarTotaisAlinhadosCaixa(db, conta) {
    if (typeof totaisAlinhadosCaixa !== 'function') return null;
    var hoje = (typeof hojeISO === 'function') ? hojeISO() : new Date().toISOString().slice(0, 10);
    var al = totaisAlinhadosCaixa(db, hoje);
    var mes = conta === 'banco' ? al.mes.banco : al.mes.balcao;
    var aberto = conta === 'banco' ? al.abertoExibir.banco : al.abertoExibir.balcao;
    var p = conta === 'banco' ? 'bk' : 'cx';
    var setTxt = function (id, val) {
        var el = document.getElementById(id);
        if (el) el.textContent = val;
    };
    setTxt(p + 'MesRotulo', al.rotuloMes);
    setTxt(p + 'AbertoRotulo', al.rotuloAberto);
    setTxt(p + 'MesEntradas', moeda(mes.entradas));
    setTxt(p + 'MesSaidas', moeda(mes.saidas));
    setTxt(p + 'MesSaldo', moeda(mes.saldo));
    setTxt(p + 'AbertoEntradas', moeda(aberto.entradas));
    setTxt(p + 'AbertoSaidas', moeda(aberto.saidas));
    setTxt(p + 'AbertoSaldo', moeda(aberto.saldo));
    var abertoCurto = al.temFechamentoMes
        ? ('Período aberto · desde o fechamento de ' + al.dataFechamento)
        : (al.mesIgualAberto ? 'Período aberto · igual ao mês atual' : 'Período aberto · desde o último fechamento');
    if (conta === 'banco') {
        setTxt('bkEntradasSub', abertoCurto);
        setTxt('bkSaidasSub', abertoCurto);
        setTxt('bkSaldoSub', 'Saldo real · ' + abertoCurto.toLowerCase());
    } else {
        setTxt('cxEntradasSub', abertoCurto);
        setTxt('cxSaidasSub', abertoCurto);
        setTxt('cxSaldoSub', 'Saldo real · ' + abertoCurto.toLowerCase());
    }
    return al;
}

function totaisPainelCaixa(db) {
    db = db || ((typeof carregarMain === 'function') ? carregarMain() : carregar());
    var cfg = getCaixaConfig(db);
    var tot = (typeof totaisCaixaUnico === 'function')
        ? totaisCaixaUnico(db, { modo: 'aberto', incluirAbertura: true })
        : { balcao: totaisPainelLista(db.caixa, 0, 0, cfg.inicialBalcao), banco: totaisPainelLista(db.caixaBanco, 0, 0, cfg.inicialBanco) };
    return {
        cfg: cfg,
        balcao: tot.balcao,
        banco: tot.banco,
        ajustesLista: tot.ajustesLista || [],
        entradas: tot.entradas,
        saidas: tot.saidas,
        saldo: tot.saldo
    };
}

var CARDS_ZERAR_PAINEL = ['entradas', 'saidas', 'pendentes', 'ganho', 'custo'];

function normalizarOpcoesZerar(op) {
    var out = {};
    CARDS_ZERAR_PAINEL.forEach(function (k) { out[k] = !op || op[k] !== false; });
    return out;
}

function algumCardParaZerar(op) {
    return CARDS_ZERAR_PAINEL.some(function (k) { return op && op[k]; });
}

/* Ganho nosso e custo de peças acumulados até o dia (mesma conta dos cards do Início) */
function ganhoCustoAcumulado(fim) {
    if (typeof calcularRelatorioOficina !== 'function') return { ganho: 0, custo: 0 };
    var r = calcularRelatorioOficina({ inicio: '2000-01-01', fim: fim || hojeISO(), label: 'tudo' });
    var custo = Number(r.custoPecas);
    if (!(custo > 0)) custo = Math.max(0, (Number(r.pecas) || 0) - (Number(r.ganho) || 0));
    return { ganho: (Number(r.ganho) || 0) + (Number(r.mao) || 0), custo: custo };
}

function totalPendentesAbertos(db) {
    if (typeof totalContasReceber === 'function') return totalContasReceber(db).total;
    return (db.pendentes || []).filter(function (p) {
        return typeof pendenteContaNoTotal === 'function' ? pendenteContaNoTotal(p) : (p && p.status !== 'pago');
    }).reduce(function (s, p) { return s + (Number(p.valor) || 0); }, 0);
}

function pendentesAbertosAte(db, fim) {
    var mapa = {};
    (db.pendentes || []).forEach(function (p) {
        if (!p || !p.id) return;
        if (typeof pendenteContaNoTotal === 'function' ? !pendenteContaNoTotal(p) : p.status === 'pago') return;
        var dPend = (typeof dataLocalSaoPaulo === 'function')
            ? dataLocalSaoPaulo(p.criadoEm)
            : String(p.criadoEm || '').slice(0, 10);
        if (fim && dPend && dPend > fim) return;
        mapa[p.id] = true;
    });
    return mapa;
}

function aplicarZerarCardsExtras(db, cfg, op, fim) {
    if (op.ganho || op.custo) {
        var gc = ganhoCustoAcumulado(fim);
        if (op.ganho) cfg.basePainelGanho = gc.ganho;
        if (op.custo) cfg.basePainelCusto = gc.custo;
    }
    if (op.pendentes) {
        cfg.pendOcultasPainel = Object.assign({}, cfg.pendOcultasPainel || {}, pendentesAbertosAte(db, fim));
    }
}

function aplicarZerarPaineisCaixa(db, opcoes) {
    var op = normalizarOpcoesZerar(opcoes);
    var cfg = getCaixaConfig(db);
    if (op.entradas || op.saidas) {
        var corte = (typeof coletarLancamentosPeriodo === 'function')
            ? coletarLancamentosPeriodo(db, '', '')
            : { ids: [] };
        if (typeof unirIdsCortePainel === 'function') unirIdsCortePainel(cfg, corte.ids || []);
        else cfg.cortePainelIds = corte.ids || [];
        cfg.cortePainelEm = new Date().toISOString();
    }
    aplicarZerarCardsExtras(db, cfg, op, '');
    var hoje = (typeof hojeISO === 'function') ? hojeISO() : new Date().toISOString().slice(0, 10);
    var ym = String(hoje).slice(0, 7);
    if ((op.ganho || op.custo) && typeof calcularRelatorioOficina === 'function') {
        var ofLive = calcularRelatorioOficina({ inicio: ym + '-01', fim: hoje, label: ym });
        cfg.baseOficinaMes = ym;
        cfg.baseOficinaInicio = hoje;
        cfg.baseOficinaPecas = Number(ofLive.pecas) || 0;
        cfg.baseOficinaGanho = Number(ofLive.ganho) || 0;
        cfg.baseOficinaMao = Number(ofLive.mao) || 0;
    }
    cfg.zeradoEm = new Date().toISOString();
    cfg.fechadoEm = cfg.zeradoEm;
    return cfg;
}

function lancamentoEhFechamento(x) {
    return !!(x && (x.tipo === 'fechamento' || x.origemFechamento || x.fechamentoId));
}

function totaisOficinaPainel(db) {
    db = db || ((typeof carregarMain === 'function') ? carregarMain() : null);
    var hoje = (typeof hojeISO === 'function') ? hojeISO() : new Date().toISOString().slice(0, 10);
    var ym = String(hoje).slice(0, 7);
    var live = { pecas: 0, ganho: 0, mao: 0, despesas: 0, resultado: 0, maoCasa: 0, comissao: 0, linhas: [] };
    if (typeof calcularRelatorioOficina === 'function') {
        live = calcularRelatorioOficina({ inicio: ym + '-01', fim: hoje, label: ym });
    }
    var cfg = getCaixaConfig(db);
    var mesmaMes = String(cfg.baseOficinaMes || '') === ym;
    var pecas = Math.max(0, (Number(live.pecas) || 0) - (mesmaMes ? (Number(cfg.baseOficinaPecas) || 0) : 0));
    var ganho = Math.max(0, (Number(live.ganho) || 0) - (mesmaMes ? (Number(cfg.baseOficinaGanho) || 0) : 0));
    var mao = Math.max(0, (Number(live.mao) || 0) - (mesmaMes ? (Number(cfg.baseOficinaMao) || 0) : 0));
    return {
        pecas: pecas,
        ganho: ganho,
        mao: mao,
        totalOficina: pecas + mao,
        moGanho: mao + ganho,
        despesas: Number(live.despesas) || 0,
        resultado: Number(live.resultado) || 0,
        live: live,
        ini: ym + '-01',
        fim: hoje,
        ym: ym
    };
}

function snapshotDiscricaoFechamento(db, ini, fim, corteIso) {
    db = db || ((typeof carregarMain === 'function') ? carregarMain() : (typeof carregar === 'function' ? carregar() : {}));
    var of = { pecas: 0, ganho: 0, mao: 0, despesas: 0, resultado: 0, comissao: 0, maoCasa: 0, linhas: [] };
    if (typeof calcularRelatorioOficina === 'function') {
        of = calcularRelatorioOficina({ inicio: ini, fim: fim, label: ini });
    }
    var linhasOficina = (of.linhas || []).map(function (l) {
        var pecas = Number(l.pecas) || 0;
        var mao = Number(l.mao) || 0;
        var tot = Number(l.total);
        return {
            origem: l.origem || '',
            data: l.data || '',
            cliente: l.cliente || '',
            placa: l.placa || '',
            numero: l.numero || '',
            pecas: pecas,
            mao: mao,
            ganho: Number(l.ganho) || 0,
            total: tot > 0 ? tot : (pecas + mao)
        };
    });
    var corte = corteIso || (ini ? (String(ini) + 'T00:00:00.000') : '');
    var entOf = [];
    var entOut = [];
    function walk(lista, canal) {
        (lista || []).forEach(function (x) {
            if (!x || lancamentoEhFechamento(x) || x.tipo !== 'entrada') return;
            if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(x)) return;
            if (corte && String(x.criadoEm || '') < corte) return;
            var item = {
                data: dataLancISO(x),
                desc: String(x.clienteNome || x.descricao || 'Entrada'),
                canal: canal,
                forma: x.forma || '',
                valor: Number(x.valor) || 0
            };
            if (x.atendimentoId || x.origemOficina || x.origemVenda || x.vendaId || x.orcamentoId) {
                entOf.push(item);
            } else {
                entOut.push(item);
            }
        });
    }
    walk(db.caixa, 'Balcão');
    walk(db.caixaBanco, 'Banco');
    return {
        pecas: Number(of.pecas) || 0,
        ganho: Number(of.ganho) || 0,
        mao: Number(of.mao) || 0,
        despesas: Number(of.despesas) || 0,
        resultado: Number(of.resultado) || 0,
        comissao: Number(of.comissao) || 0,
        maoCasa: Number(of.maoCasa) || 0,
        totalOficina: (Number(of.pecas) || 0) + (Number(of.mao) || 0),
        linhasOficina: linhasOficina,
        entradasCaixaOficina: entOf,
        entradasCaixaOutras: entOut
    };
}

function enriquecerFechamentoParaRelatorio(f) {
    if (!f) return f;
    if (f.linhasOficina && f.linhasOficina.length) return f;
    var ini = f.periodoDe || f.data;
    var fim = f.periodoAte || f.data;
    if (!ini || !fim) return f;
    try {
        var db = (typeof carregarMain === 'function') ? carregarMain() : carregar();
        var snap = snapshotDiscricaoFechamento(db, ini, fim, ini ? (String(ini) + 'T00:00:00.000') : '');
        f.linhasOficina = snap.linhasOficina;
        f.entradasCaixaOficina = snap.entradasCaixaOficina;
        f.entradasCaixaOutras = snap.entradasCaixaOutras;
        if (f.totalOficina == null) f.totalOficina = snap.totalOficina;
        if (f.comissao == null) f.comissao = snap.comissao;
        if (f.maoCasa == null) f.maoCasa = snap.maoCasa;
        if (f.pecasBruto == null) f.pecasBruto = snap.pecas;
        if (f.maoObra == null) f.maoObra = snap.mao;
        if (f.ganhoPecas == null) f.ganhoPecas = snap.ganho;
    } catch (eEnr) { /* ok */ }
    return f;
}

function montarLancamentoFechamentoCaixa(f) {
    var ini = Number(f.inicialBalcao != null ? f.inicialBalcao : f.inicial) || 0;
    var ent = Number(f.entradasBalcao != null ? f.entradasBalcao : f.entradas) || 0;
    var sai = Number(f.saidasBalcao != null ? f.saidasBalcao : f.saidas) || 0;
    var sal = Number(f.saldoBalcao != null ? f.saldoBalcao : f.saldo) || 0;
    var dataRef = (typeof dataLocalSaoPaulo === 'function')
        ? (dataLocalSaoPaulo(f.data || f.criadoEm) || ((typeof hojeISO === 'function') ? hojeISO() : ''))
        : String(f.data || f.criadoEm || ((typeof hojeISO === 'function') ? hojeISO() : '')).slice(0, 10);
    var parts = dataRef.split('-');
    var numDoc = 'FECH' + (parts.length === 3 ? (parts[2] + parts[1] + String(parts[0]).slice(2)) : '');
    return {
        id: 'fech_' + f.id,
        tipo: 'fechamento',
        origemFechamento: true,
        fechamentoId: f.id,
        numDoc: numDoc,
        clienteNome: 'Fechamento caixa — inicial ' + moeda(ini) +
            ' · entradas ' + moeda(ent) +
            ' · saídas ' + moeda(sai) +
            ' · balanço ' + moeda(sal),
        descricao: 'Fechamento de caixa',
        valor: Number(f.saldo != null ? f.saldo : sal) || 0,
        forma: '',
        conta: 'balcao',
        vencimento: dataRef,
        fechamento: f,
        competencia: dataRef,
        criadoEm: f.criadoEm || (dataRef + 'T23:59:59.000Z')
    };
}

function garantirLancamentosFechamento(db) {
    if (!db) return false;
    if (!db.caixa) db.caixa = [];
    var ids = {};
    var exCx = (typeof garantirExcluidos === 'function') ? (garantirExcluidos(db).caixa || {}) : {};
    db.caixa.forEach(function (l) {
        if (!l) return;
        if (l.fechamentoId) ids[String(l.fechamentoId)] = true;
        if (l.origemFechamento && l.id) ids[String(l.id).replace(/^fech_/, '')] = true;
    });
    var mudou = false;
    (db.fechamentosCaixa || []).forEach(function (f) {
        if (!f || !f.id || ids[String(f.id)]) return;
        var lancId = 'fech_' + f.id;
        if (exCx[lancId] || exCx[String(f.id)]) return;
        db.caixa.push(montarLancamentoFechamentoCaixa(f));
        ids[String(f.id)] = true;
        mudou = true;
    });
    return mudou;
}

function hidratarFechamentosDoCaixa(db) {
    if (!db) return false;
    if (!db.fechamentosCaixa) db.fechamentosCaixa = [];
    var ids = {};
    db.fechamentosCaixa.forEach(function (f) {
        if (f && f.id) ids[String(f.id)] = true;
    });
    var mudou = false;
    function puxar(lista) {
        (lista || []).forEach(function (l) {
            if (!l) return;
            var f = l.fechamento;
            if (!f || !f.id) return;
            var id = String(f.id);
            if (ids[id]) {
                var atual = db.fechamentosCaixa.find(function (x) { return x && String(x.id) === id; });
                if (atual && !(atual.linhasOficina || []).length && (f.linhasOficina || []).length) {
                    Object.assign(atual, f);
                    mudou = true;
                }
                return;
            }
            db.fechamentosCaixa.push(f);
            ids[id] = true;
            mudou = true;
        });
    }
    puxar(db.caixa);
    puxar(db.caixaBanco);
    return mudou;
}

function garantirFechamentosSincronizaveis() {
    var db = (typeof carregarMain === 'function') ? carregarMain() : carregar();
    var a = hidratarFechamentosDoCaixa(db);
    var b = garantirLancamentosFechamento(db);
    if (a || b) {
        if (typeof salvarMain === 'function') salvarMain(db);
        else salvar(db);
        if (typeof agendarSyncAutomatico === 'function') agendarSyncAutomatico('salvar');
    }
    return db;
}

function fechamentoPorId(id, db) {
    if (!id) return null;
    db = db || ((typeof carregarMain === 'function') ? carregarMain() : carregar());
    var hit = (db.fechamentosCaixa || []).find(function (f) { return f && String(f.id) === String(id); });
    if (hit) return hit;
    var lanc = lancamentoCaixaPorId(id);
    if (lanc && lanc.fechamento && lanc.fechamento.id) return lanc.fechamento;
    if (lanc && lanc.fechamentoId) {
        return (db.fechamentosCaixa || []).find(function (f) {
            return f && String(f.id) === String(lanc.fechamentoId);
        }) || lanc.fechamento || null;
    }
    return null;
}

function abrirRelatorioFechamento(id) {
    var f = fechamentoPorId(id);
    if (!f) {
        toast('Fechamento não encontrado.');
        return;
    }
    verFechamentoDia(f);
}
window.abrirRelatorioFechamento = abrirRelatorioFechamento;

function zerarPainelCaixa() {
    if (!confirm(
        '⚠️ ATENÇÃO: Zerar o painel do Caixa / Balcão e do Caixa digital?\n\n' +
        'Os cards voltam para R$ 0,00.\n' +
        'Os documentos NÃO são apagados — Relatório Caixa e as pastas do mês continuam com tudo.'
    )) return;
    var db = carregarMain();
    salvarCaixaConfigOficial(aplicarZerarPaineisCaixa(db, { pendentes: false }));
    renderCaixa();
    renderCaixaBanco();
    atualizarKPIs(carregarMain());
    toast('Painel do caixa zerado (balcão + digital).');
}

function sincronizarPainelCaixa() {
    sincronizarOficinaNoCaixaEmpresa();
    renderCaixa();
    atualizarKPIs(carregarMain());
    toast('Painel sincronizado.');
}

function editarCaixaInicial() {
    var db = carregarMain();
    var cfg = getCaixaConfig(db);
    var atual = Number(cfg.inicialBalcao) || 0;
    var v = prompt(
        'Editar caixa inicial do dia\n\n' +
        'Valor atual: ' + moeda(atual) + '\n\n' +
        'Digite o valor correto (R$):',
        String(atual).replace('.', ',')
    );
    if (v == null) return;
    var valor = parseMoeda(v);
    if (isNaN(valor) || valor < 0) {
        toast('Valor inválido.');
        return;
    }
    if (valor === atual) {
        toast('Caixa inicial permanece ' + moeda(atual) + '.');
        return;
    }
    if (!confirm(
        'Corrigir caixa inicial?\n\n' +
        'De: ' + moeda(atual) + '\n' +
        'Para: ' + moeda(valor)
    )) return;
    cfg.inicialBalcao = valor;
    salvarCaixaConfigOficial(cfg);
    toast('Caixa inicial corrigido: ' + moeda(valor));
    renderCaixa();
    atualizarKPIs(carregarMain());
}

document.getElementById('btnCxInicial').addEventListener('click', editarCaixaInicial);

function lancarBalcaoRapido(tipo) {
    var titulo = tipo === 'saida' ? 'Lançar DESPESA no balcão' : 'Lançar ENTRADA no balcão';
    var desc = prompt(titulo + '\n\nDescrição / Cliente:', '');
    if (desc == null) return;
    desc = String(desc).trim();
    if (!desc) { toast('Informe a descrição.'); return; }
    var vStr = prompt('Valor (R$):', '0,00');
    if (vStr == null) return;
    var valor = parseMoeda(vStr);
    if (!(valor > 0)) { toast('Informe um valor válido.'); return; }
    var forma = prompt('Forma (Dinheiro, PIX, Cartão, Transferência):', 'Dinheiro');
    if (forma == null) return;
    forma = String(forma).trim() || 'Dinheiro';
    var db = carregarMain();
    if (!db.caixa) db.caixa = [];
    var lancRapido = {
        id: uid(),
        tipo: tipo === 'saida' ? 'saida' : 'entrada',
        descricao: desc,
        valor: valor,
        forma: forma,
        conta: 'balcao',
        criadoEm: new Date().toISOString()
    };
    if (typeof gravarCompetenciaLancamento === 'function') gravarCompetenciaLancamento(lancRapido);
    db.caixa.push(lancRapido);
    salvarMain(db);
    agendarSyncAutomatico('salvar');
    toast(tipo === 'saida' ? 'Despesa lançada no balcão.' : 'Entrada lançada no balcão.');
    renderCaixa();
    atualizarKPIs(db);
}

document.getElementById('btnCxFocoEntrada').addEventListener('click', function () {
    lancarBalcaoRapido('entrada');
});

document.getElementById('btnCxFocoDespesa').addEventListener('click', function () {
    lancarBalcaoRapido('saida');
});

function fecharModalSangriaCaixa() {
    var m = document.getElementById('modalSangriaCaixa');
    if (m) m.classList.remove('aberto');
}

function atualizarPreviaSangria() {
    var el = document.getElementById('sgPrevia');
    if (!el) return;
    var valor = (typeof parseMoeda === 'function')
        ? parseMoeda(document.getElementById('sgValor') && document.getElementById('sgValor').value)
        : Number(String((document.getElementById('sgValor') && document.getElementById('sgValor').value) || '').replace(',', '.')) || 0;
    var mes = totaisMesCorrentePainel();
    if (!(valor > 0)) {
        el.innerHTML = 'Entradas deste mês agora: <strong>' + moeda(mes.entradas) + '</strong>' +
            (mes.sangrias > 0 ? ' (já tem sangria de ' + moeda(mes.sangrias) + ')' : '') + '.';
        return;
    }
    el.innerHTML = 'Entradas deste mês: <strong>' + moeda(mes.entradas) + '</strong> → depois da sangria: <strong>' +
        moeda(Math.max(0, mes.entradas - valor)) + '</strong>. O saldo em caixa desce ' + moeda(valor) +
        ' (bate com o dinheiro que saiu da gaveta).';
}

function abrirModalSangriaCaixa() {
    var m = document.getElementById('modalSangriaCaixa');
    if (!m) return;
    var elV = document.getElementById('sgValor');
    var elD = document.getElementById('sgData');
    var elO = document.getElementById('sgObs');
    var elDest = document.getElementById('sgDestino');
    if (elV) elV.value = '';
    if (elD) elD.value = (typeof hojeISO === 'function') ? hojeISO() : new Date().toISOString().slice(0, 10);
    if (elO) elO.value = 'Recebimento de OS do mês passado';
    if (elDest) elDest.value = 'balcao';
    atualizarPreviaSangria();
    m.classList.add('aberto');
    if (elV) elV.focus();
}

function confirmarSangriaCaixa() {
    var valor = (typeof parseMoeda === 'function')
        ? parseMoeda(document.getElementById('sgValor') && document.getElementById('sgValor').value)
        : Number(String((document.getElementById('sgValor') && document.getElementById('sgValor').value) || '').replace(',', '.')) || 0;
    if (!(valor > 0)) {
        toast('Informe o valor da sangria.');
        return;
    }
    var destino = (document.getElementById('sgDestino') && document.getElementById('sgDestino').value) || 'balcao';
    var data = (typeof dataISODia === 'function'
        ? dataISODia(document.getElementById('sgData') && document.getElementById('sgData').value)
        : '') || ((typeof hojeISO === 'function') ? hojeISO() : new Date().toISOString().slice(0, 10));
    var obs = String((document.getElementById('sgObs') && document.getElementById('sgObs').value) || '').trim() ||
        'Recebimento de OS do mês passado';
    if (!confirm(
        'Confirmar sangria de ' + moeda(valor) + '?\n\n' +
        'Sai do ' + (destino === 'banco' ? 'banco' : 'balcão') + ' em ' + (typeof fmtData === 'function' ? fmtData(data) : data) + '.\n' +
        'Esse valor deixa de contar nas Entradas deste mês.'
    )) return;
    var db = (typeof carregarMain === 'function') ? carregarMain() : carregar();
    var lanc = {
        id: uid(),
        tipo: 'saida',
        categoria: 'sangria',
        sangria: true,
        descricao: 'Sangria — ' + obs,
        valor: +Number(valor).toFixed(2),
        forma: destino === 'banco' ? 'PIX' : 'Dinheiro',
        conta: destino,
        data: data,
        competencia: data,
        criadoEm: new Date().toISOString()
    };
    if (destino === 'banco') {
        if (!db.caixaBanco) db.caixaBanco = [];
        db.caixaBanco.push(lanc);
    } else {
        if (!db.caixa) db.caixa = [];
        db.caixa.push(lanc);
    }
    if (typeof salvarMain === 'function') salvarMain(db);
    else salvar(db);
    if (typeof agendarSyncAutomatico === 'function') agendarSyncAutomatico('salvar');
    fecharModalSangriaCaixa();
    toast('Sangria de ' + moeda(valor) + ' lançada.');
    if (typeof renderCaixa === 'function') renderCaixa();
    if (typeof renderCaixaBanco === 'function') renderCaixaBanco();
    if (typeof atualizarKPIs === 'function') atualizarKPIs(typeof carregarMain === 'function' ? carregarMain() : db);
}
window.abrirModalSangriaCaixa = abrirModalSangriaCaixa;

(function ligarSangriaCaixa() {
    var m = document.getElementById('modalSangriaCaixa');
    if (!m) return;
    m.addEventListener('click', function (e) { if (e.target === m) fecharModalSangriaCaixa(); });
    var bI = document.getElementById('btnInicioSangria');
    if (bI) bI.addEventListener('click', abrirModalSangriaCaixa);
    var bC = document.getElementById('btnSgCancelar');
    if (bC) bC.addEventListener('click', fecharModalSangriaCaixa);
    var bOk = document.getElementById('btnSgConfirmar');
    if (bOk) bOk.addEventListener('click', confirmarSangriaCaixa);
    var elV = document.getElementById('sgValor');
    if (elV) elV.addEventListener('input', atualizarPreviaSangria);
})();

document.getElementById('btnZerarCaixa').addEventListener('click', zerarPainelCaixa);
document.getElementById('btnSincronizarPainelCaixa').addEventListener('click', sincronizarPainelCaixa);

function bloquearOsNoCaixa(db, atendimentoId) {
    if (!db || !atendimentoId) return;
    var cfg = getCaixaConfig(db);
    if (!cfg.osBloqueadasCaixa || typeof cfg.osBloqueadasCaixa !== 'object') {
        cfg.osBloqueadasCaixa = {};
    }
    cfg.osBloqueadasCaixa[String(atendimentoId)] = new Date().toISOString();
    cfg.atualizadoEm = new Date().toISOString();
    db.caixaConfig = cfg;
}

/* Blindagem: OS bloqueada não volta ao caixa após sync */
function blindarCaixaContraOsBloqueadas(db) {
    if (!db) return;
    var cfg = getCaixaConfig(db);
    var bloq = (cfg && cfg.osBloqueadasCaixa && typeof cfg.osBloqueadasCaixa === 'object')
        ? cfg.osBloqueadasCaixa
        : {};
    var keys = Object.keys(bloq);
    if (!keys.length) return;
    function filtrar(lista, nome) {
        return (lista || []).filter(function (x) {
            if (!x || !x.atendimentoId) return true;
            if (!bloq[x.atendimentoId] && !bloq[String(x.atendimentoId)]) return true;
            marcarExcluido(db, nome, x.id);
            return false;
        });
    }
    db.caixa = filtrar(db.caixa, 'caixa');
    db.caixaBanco = filtrar(db.caixaBanco, 'caixaBanco');
}

function quemOperadorCaixa() {
    try {
        if (typeof sessaoFuncionarioId !== 'undefined' && sessaoFuncionarioId) {
            return 'funcionario:' + sessaoFuncionarioId;
        }
        var em = localStorage.getItem(typeof LOGIN_EMAIL_KEY !== 'undefined' ? LOGIN_EMAIL_KEY : 'joninha_suspensoes_login_email');
        if (em) return em;
    } catch (eQ) { /* ok */ }
    return 'operador';
}

function pedirMotivoEstorno(texto) {
    var motivo = prompt(texto + '\nInforme o motivo:');
    if (motivo === null) return '';
    motivo = String(motivo || '').trim();
    if (!motivo) {
        alert('Informe o motivo para continuar.');
        return '';
    }
    return motivo;
}

function estadoCaixaDoLancamento(idLanc) {
    var id = String(idLanc || '');
    var main = carregarMain();
    var noMain = (main.caixa || []).concat(main.caixaBanco || []).some(function (x) { return x && String(x.id) === id; });
    if (noMain) return { onde: 'main', main: main, caixaDb: main };
    var interno = typeof carregarInternoRaw === 'function' ? carregarInternoRaw() : null;
    if (interno && (interno.caixa || []).concat(interno.caixaBanco || []).some(function (x) { return x && String(x.id) === id; })) {
        return { onde: 'interno', main: main, caixaDb: interno };
    }
    return null;
}

function excluirLancamentoCaixaBalcao(idLanc, atendimentoIdHint, motivoInformado) {
    if (typeof recusarAcaoFuncionario === 'function' && recusarAcaoFuncionario('Funcionário não estorna recebimento.')) return false;
    var idEx = String(idLanc || '').trim();
    var pack = estadoCaixaDoLancamento(idEx);
    if (!pack) {
        toast('Não encontrei esse lançamento para excluir.');
        return false;
    }
    var lanc = (pack.caixaDb.caixa || []).concat(pack.caixaDb.caixaBanco || []).find(function (x) {
        return x && String(x.id) === idEx;
    });
    if (!lanc) {
        toast('Não encontrei esse lançamento para excluir.');
        return false;
    }
    var ligado = !!(lanc.atendimentoId || lanc.vendaId || atendimentoIdHint);
    if (!ligado) {
        pack.caixaDb.caixa = (pack.caixaDb.caixa || []).filter(function (x) { return !x || String(x.id) !== idEx; });
        pack.caixaDb.caixaBanco = (pack.caixaDb.caixaBanco || []).filter(function (x) { return !x || String(x.id) !== idEx; });
        if (pack.onde === 'interno' && typeof salvarInternoRaw === 'function') salvarInternoRaw(pack.caixaDb);
        else salvarMain(pack.caixaDb);
        agendarSyncAutomatico('salvar');
        toast('Lançamento excluído.');
        return true;
    }
    var motivo = (typeof motivoEstornoTela === 'function')
        ? motivoEstornoTela(motivoInformado)
        : String(motivoInformado || '').trim();
    if (!motivo) {
        if (typeof toast === 'function') toast('Informe o motivo para continuar.');
        return false;
    }
    var estado = {
        atendimentos: pack.main.atendimentos || [],
        orcamentos: pack.onde === 'interno' ? (pack.caixaDb.orcamentos || []) : (pack.main.orcamentos || []),
        caixa: pack.caixaDb.caixa || [],
        caixaBanco: pack.caixaDb.caixaBanco || [],
        pendentes: pack.caixaDb.pendentes || [],
        historicoEstornos: pack.main.historicoEstornos || [],
        caixaConfig: pack.caixaDb.caixaConfig || pack.main.caixaConfig || {}
    };
    var r = estornarUmLancamento(estado, idEx, {
        motivo: motivo,
        quem: quemOperadorCaixa(),
        quando: new Date().toISOString(),
        novoEstornoId: typeof uid === 'function' ? uid() : ('est-' + idEx),
        novoPendenteId: typeof uid === 'function' ? uid() : ''
    });
    if (!r.ok) {
        alert(r.erro || 'Não foi possível estornar.');
        return false;
    }
    if (typeof registrarAjusteComissaoEstorno === 'function') {
        var dbAj = Object.assign({}, pack.main, {
            caixa: estado.caixa,
            caixaBanco: estado.caixaBanco,
            orcamentos: estado.orcamentos,
            atendimentos: estado.atendimentos,
            fechamentosComissao: pack.main.fechamentosComissao || [],
            ajustesComissao: pack.main.ajustesComissao || []
        });
        if (lanc.atendimentoId) {
            var osAj = (estado.atendimentos || []).find(function (a) { return a && String(a.id) === String(lanc.atendimentoId); });
            registrarAjusteComissaoEstorno(dbAj, osAj, 'atendimentoId', { motivo: motivo, quando: new Date().toISOString() });
        }
        if (lanc.vendaId) {
            var vdAj = (estado.orcamentos || []).find(function (o) { return o && String(o.id) === String(lanc.vendaId); });
            registrarAjusteComissaoEstorno(dbAj, vdAj, 'vendaId', { motivo: motivo, quando: new Date().toISOString() });
        }
        pack.main.ajustesComissao = dbAj.ajustesComissao;
        pack.main.fechamentosComissao = dbAj.fechamentosComissao;
    }
    pack.main.atendimentos = estado.atendimentos;
    pack.main.historicoEstornos = estado.historicoEstornos;
    if (pack.onde === 'interno') {
        pack.caixaDb.caixa = estado.caixa;
        pack.caixaDb.caixaBanco = estado.caixaBanco;
        pack.caixaDb.pendentes = estado.pendentes;
        pack.caixaDb.orcamentos = estado.orcamentos;
        pack.caixaDb.caixaConfig = estado.caixaConfig;
        salvarInternoRaw(pack.caixaDb);
        salvarMain(pack.main);
    } else {
        pack.main.caixa = estado.caixa;
        pack.main.caixaBanco = estado.caixaBanco;
        pack.main.pendentes = estado.pendentes;
        pack.main.orcamentos = estado.orcamentos;
        pack.main.caixaConfig = estado.caixaConfig;
        salvarMain(pack.main);
    }
    agendarSyncAutomatico('salvar');
    toast('Lançamento estornado. Os outros recebimentos ficaram no caixa.');
    return true;
}

var _estornoTelaAtual = null;

function acharLancamentoTelaEstorno(idLanc) {
    var pack = estadoCaixaDoLancamento(idLanc);
    if (!pack) return null;
    var lista = 'caixa';
    var lanc = (pack.caixaDb.caixa || []).find(function (x) { return x && String(x.id) === String(idLanc); });
    if (!lanc) {
        lanc = (pack.caixaDb.caixaBanco || []).find(function (x) { return x && String(x.id) === String(idLanc); });
        lista = 'caixaBanco';
    }
    if (!lanc) return null;
    return { pack: pack, lanc: lanc, lista: lista };
}

function abrirTelaEstornoLancamento(idLanc, atendimentoIdHint, origem) {
    if (typeof recusarAcaoFuncionario === 'function' && recusarAcaoFuncionario('Funcionário não estorna recebimento.')) return false;
    var achado = acharLancamentoTelaEstorno(idLanc);
    if (!achado) {
        toast('Não encontrei esse lançamento para excluir.');
        return false;
    }
    var dados = (typeof dadosTelaEstornoLancamento === 'function')
        ? dadosTelaEstornoLancamento(achado.lanc, {
            lista: achado.lista,
            cliente: typeof clienteCaixaFh === 'function' ? clienteCaixaFh(achado.lanc) : '',
            data: typeof fmtDataLancamento === 'function' ? fmtDataLancamento(achado.lanc) : ''
        })
        : {
            cliente: achado.lanc.clienteNome || achado.lanc.descricao || '—',
            data: String(achado.lanc.competencia || '').slice(0, 10) || '—',
            valor: Number(achado.lanc.valor) || 0,
            forma: achado.lanc.forma || '—',
            contaRotulo: origem === 'banco' ? 'Banco (PIX / cartões)' : 'Balcão'
        };
    _estornoTelaAtual = {
        id: String(idLanc || ''),
        atendimentoIdHint: atendimentoIdHint || '',
        origem: origem === 'banco' ? 'banco' : 'balcao'
    };
    var setTxt = function (id, val) {
        var el = document.getElementById(id);
        if (el) el.textContent = val;
    };
    setTxt('estornoLancCliente', dados.cliente);
    setTxt('estornoLancData', dados.data);
    setTxt('estornoLancValor', typeof moeda === 'function' ? moeda(dados.valor) : String(dados.valor));
    setTxt('estornoLancForma', dados.forma);
    setTxt('estornoLancConta', dados.contaRotulo);
    var motivoEl = document.getElementById('estornoLancMotivo');
    if (motivoEl) motivoEl.value = '';
    var aviso = document.getElementById('estornoLancAviso');
    if (aviso) aviso.hidden = true;
    document.querySelectorAll('.cx-opcoes-wrap.aberto').forEach(function (w) {
        w.classList.remove('aberto');
        var btn = w.querySelector('.btn-opcoes-nota');
        if (btn) btn.setAttribute('aria-expanded', 'false');
    });
    var modal = document.getElementById('modalEstornarLancamento');
    if (modal) modal.classList.add('aberto');
    if (motivoEl) motivoEl.focus();
    return true;
}

function fecharTelaEstornoLancamento() {
    var modal = document.getElementById('modalEstornarLancamento');
    if (modal) modal.classList.remove('aberto');
    _estornoTelaAtual = null;
}

function confirmarTelaEstornoLancamento() {
    if (!_estornoTelaAtual) return false;
    var motivoEl = document.getElementById('estornoLancMotivo');
    var motivo = (typeof motivoEstornoTela === 'function')
        ? motivoEstornoTela(motivoEl && motivoEl.value)
        : String((motivoEl && motivoEl.value) || '').trim();
    var aviso = document.getElementById('estornoLancAviso');
    if (!motivo) {
        if (aviso) aviso.hidden = false;
        if (typeof toast === 'function') toast('Informe o motivo para continuar.');
        return false;
    }
    if (aviso) aviso.hidden = true;
    var origem = _estornoTelaAtual.origem;
    var ok = excluirLancamentoCaixaBalcao(
        _estornoTelaAtual.id,
        _estornoTelaAtual.atendimentoIdHint,
        motivo
    );
    if (ok) {
        fecharTelaEstornoLancamento();
        if (origem === 'banco' && typeof renderCaixaBanco === 'function') renderCaixaBanco();
        if (typeof renderCaixa === 'function') renderCaixa();
        if (typeof atualizarKPIs === 'function') atualizarKPIs(carregarMain());
    }
    return ok;
}

function ligarTelaEstornoLancamento() {
    var btnOk = document.getElementById('btnEstornarLancamento');
    var btnCancel = document.getElementById('btnCancelarEstornoLanc');
    var modal = document.getElementById('modalEstornarLancamento');
    if (btnOk && !btnOk._ligadoEst) {
        btnOk._ligadoEst = true;
        btnOk.addEventListener('click', function () { confirmarTelaEstornoLancamento(); });
    }
    if (btnCancel && !btnCancel._ligadoEst) {
        btnCancel._ligadoEst = true;
        btnCancel.addEventListener('click', function () { fecharTelaEstornoLancamento(); });
    }
    if (modal && !modal._ligadoEst) {
        modal._ligadoEst = true;
        modal.addEventListener('click', function (e) {
            if (e.target === modal) fecharTelaEstornoLancamento();
        });
    }
}

function fecharMenusAcoesCaixa(exceto) {
    document.querySelectorAll('#tabelaCaixa .cx-opcoes-wrap.aberto, #tabelaBanco .cx-opcoes-wrap.aberto').forEach(function (w) {
        if (exceto && w === exceto) return;
        w.classList.remove('aberto');
        var btn = w.querySelector('.btn-opcoes-nota');
        if (btn) btn.setAttribute('aria-expanded', 'false');
        limparPosicaoMenuAcoesCaixa(w);
    });
}

function limparPosicaoMenuAcoesCaixa(wrap) {
    var menu = wrap && wrap.querySelector('.cx-opcoes-menu');
    if (!menu) return;
    menu.style.position = '';
    menu.style.left = '';
    menu.style.right = '';
    menu.style.top = '';
    menu.style.bottom = '';
    menu.style.zIndex = '';
}

function posicionarMenuAcoesCaixa(wrap) {
    var btn = wrap && wrap.querySelector('.btn-acoes-caixa');
    var menu = wrap && wrap.querySelector('.cx-opcoes-menu');
    if (!btn || !menu) return;
    var r = btn.getBoundingClientRect();
    menu.style.position = 'fixed';
    menu.style.right = 'auto';
    menu.style.zIndex = '500';
    var largura = menu.offsetWidth || 168;
    var altura = menu.offsetHeight || 180;
    var left = Math.min(window.innerWidth - largura - 8, Math.max(8, r.right - largura));
    menu.style.left = left + 'px';
    if (r.bottom + 4 + altura > window.innerHeight - 8) {
        menu.style.top = Math.max(8, r.top - altura - 4) + 'px';
        menu.style.bottom = 'auto';
    } else {
        menu.style.top = (r.bottom + 4) + 'px';
        menu.style.bottom = 'auto';
    }
}

function ligarMenuAcoesCaixa() {
    if (document._menuAcoesCaixaLigado) return;
    document._menuAcoesCaixaLigado = true;
    document.addEventListener('click', function (e) {
        var btn = e.target.closest('#tabelaCaixa .btn-acoes-caixa, #tabelaBanco .btn-acoes-caixa');
        if (btn) {
            e.preventDefault();
            e.stopPropagation();
            var wrap = btn.closest('.cx-opcoes-wrap');
            var abrir = wrap && !wrap.classList.contains('aberto');
            document.querySelectorAll('#tabelaCaixa .cx-opcoes-wrap, #tabelaBanco .cx-opcoes-wrap').forEach(function (w) {
                if (w !== wrap) limparPosicaoMenuAcoesCaixa(w);
            });
            fecharMenusAcoesCaixa(wrap);
            document.querySelectorAll('.cx-opcoes-wrap.aberto').forEach(function (w) {
                if (w !== wrap) {
                    w.classList.remove('aberto');
                    var b = w.querySelector('.btn-opcoes-nota');
                    if (b) b.setAttribute('aria-expanded', 'false');
                }
            });
            if (wrap) {
                wrap.classList.toggle('aberto', !!abrir);
                btn.setAttribute('aria-expanded', abrir ? 'true' : 'false');
                if (abrir) posicionarMenuAcoesCaixa(wrap);
                else limparPosicaoMenuAcoesCaixa(wrap);
            }
            return;
        }
        if (!e.target.closest('#tabelaCaixa .cx-opcoes-wrap, #tabelaBanco .cx-opcoes-wrap')) {
            document.querySelectorAll('#tabelaCaixa .cx-opcoes-wrap, #tabelaBanco .cx-opcoes-wrap').forEach(limparPosicaoMenuAcoesCaixa);
            fecharMenusAcoesCaixa();
        }
    }, true);
}

ligarTelaEstornoLancamento();
ligarMenuAcoesCaixa();

function cancelarOsRecebidaComEstorno(id, motivo) {
    if (typeof recusarAcaoFuncionario === 'function' && recusarAcaoFuncionario('Funcionário não estorna recebimento.')) return false;
    var main = carregarMain();
    var os = (main.atendimentos || []).find(function (a) { return a && String(a.id) === String(id); });
    if (!os) {
        toast('OS não encontrada.');
        return false;
    }
    var interno = String(os.canalRecebimento || '') === 'interno';
    var caixaDb = interno && typeof carregarInternoRaw === 'function' ? carregarInternoRaw() : main;
    var estado = {
        atendimentos: main.atendimentos || [],
        orcamentos: caixaDb.orcamentos || main.orcamentos || [],
        caixa: caixaDb.caixa || [],
        caixaBanco: caixaDb.caixaBanco || [],
        pendentes: caixaDb.pendentes || [],
        historicoEstornos: main.historicoEstornos || [],
        caixaConfig: caixaDb.caixaConfig || {}
    };
    var r = cancelarDocumentoRecebido(estado, 'os', id, {
        motivo: motivo,
        quem: quemOperadorCaixa(),
        quando: new Date().toISOString()
    });
    if (!r.ok) {
        alert(r.erro || 'Não foi possível cancelar.');
        return false;
    }
    if (typeof devolverEstoqueDocumento === 'function') {
        devolverEstoqueDocumento(main, os, { docTipo: 'os', motivo: motivo, quando: new Date().toISOString() });
    }
    if (typeof registrarAjusteComissaoEstorno === 'function') {
        var dbAjOs = Object.assign({}, main, { caixa: estado.caixa, caixaBanco: estado.caixaBanco, atendimentos: estado.atendimentos });
        registrarAjusteComissaoEstorno(dbAjOs, os, 'atendimentoId', { motivo: motivo, quando: new Date().toISOString() });
        main.ajustesComissao = dbAjOs.ajustesComissao;
    }
    if (typeof marcarExcluido === 'function') marcarExcluido(main, 'atendimentos', id);
    main.atendimentos = (main.atendimentos || []).filter(function (a) { return !a || String(a.id) !== String(id); });
    main.historicoEstornos = estado.historicoEstornos;
    if (interno) {
        caixaDb.caixa = estado.caixa;
        caixaDb.caixaBanco = estado.caixaBanco;
        caixaDb.pendentes = estado.pendentes;
        caixaDb.caixaConfig = estado.caixaConfig;
        salvarInternoRaw(caixaDb);
    } else {
        main.caixa = estado.caixa;
        main.caixaBanco = estado.caixaBanco;
        main.pendentes = estado.pendentes;
        main.caixaConfig = estado.caixaConfig;
    }
    salvarMain(main);
    agendarSyncAutomatico('salvar');
    toast('OS cancelada e recebimentos estornados.');
    if (typeof renderHistorico === 'function') renderHistorico();
    if (typeof atualizarKPIs === 'function') atualizarKPIs(main);
    return true;
}

function cancelarVendaRecebidaComEstorno(id, motivo) {
    var db = carregar();
    var estado = {
        atendimentos: (typeof carregarMain === 'function' ? carregarMain().atendimentos : db.atendimentos) || [],
        orcamentos: db.orcamentos || [],
        caixa: db.caixa || [],
        caixaBanco: db.caixaBanco || [],
        pendentes: db.pendentes || [],
        historicoEstornos: (typeof carregarMain === 'function' ? carregarMain().historicoEstornos : []) || [],
        caixaConfig: db.caixaConfig || {}
    };
    var r = cancelarDocumentoRecebido(estado, 'venda', id, {
        motivo: motivo,
        quem: quemOperadorCaixa(),
        quando: new Date().toISOString()
    });
    if (!r.ok) {
        alert(r.erro || 'Não foi possível cancelar.');
        return false;
    }
    var vendaCanc = (estado.orcamentos || []).find(function (o) { return o && String(o.id) === String(id); });
    if (vendaCanc && typeof devolverEstoqueDocumento === 'function') {
        devolverEstoqueDocumento(db, vendaCanc, { docTipo: 'venda', motivo: motivo, quando: new Date().toISOString() });
    }
    if (vendaCanc && typeof registrarAjusteComissaoEstorno === 'function' && typeof carregarMain === 'function') {
        var mainAjVd = carregarMain();
        var dbAjVd = Object.assign({}, mainAjVd, { caixa: estado.caixa, caixaBanco: estado.caixaBanco, orcamentos: estado.orcamentos });
        registrarAjusteComissaoEstorno(dbAjVd, vendaCanc, 'vendaId', { motivo: motivo, quando: new Date().toISOString() });
        mainAjVd.ajustesComissao = dbAjVd.ajustesComissao;
        salvarMain(mainAjVd);
    }
    db.orcamentos = (estado.orcamentos || []).filter(function (o) { return !o || String(o.id) !== String(id); });
    db.caixa = estado.caixa;
    db.caixaBanco = estado.caixaBanco;
    db.pendentes = estado.pendentes;
    if (canalVendas !== 'interno' && typeof marcarExcluido === 'function') marcarExcluido(db, 'orcamentos', id);
    salvar(db);
    if (typeof carregarMain === 'function') {
        var mainH = carregarMain();
        mainH.historicoEstornos = estado.historicoEstornos;
        salvarMain(mainH);
    }
    agendarSyncAutomatico('salvar');
    toast('Venda cancelada e recebimentos estornados.');
    if (typeof renderHistorico === 'function') renderHistorico();
    if (typeof renderOrcamentos === 'function') renderOrcamentos();
    if (typeof atualizarKPIs === 'function') atualizarKPIs(db);
    return true;
}

function classificarTipoCaixaFh(x) {
    if (x.tipo === 'saida' || x.tipo === 'DESPESA') return { sigla: 'DESPESAS', cls: 'despesas' };
    if (x.tipo === 'fechamento' || x.origemFechamento) return { sigla: 'FECH.CAIXA', cls: 'fech' };
    if (x.atendimentoId || x.origemOficina) return { sigla: 'ORDEM.SERV.', cls: 'os' };
    if (x.origemVenda || x.vendaId || x.orcamentoId) return { sigla: 'VENDA', cls: 'entrada' };
    var ids = resolverDocCaixa(x);
    if (ids.idOs) return { sigla: 'ORDEM.SERV.', cls: 'os' };
    if (ids.idVd) return { sigla: 'VENDA', cls: 'entrada' };
    return { sigla: 'ENTRADA', cls: 'entrada' };
}

function htmlPagoEmCaixa(x) {
    var t = typeof textoPagoEmLanc === 'function' ? textoPagoEmLanc(x) : '';
    var g = x && x.garantia ? '<div style="font-size:0.68rem;color:#f1c40f;font-weight:800">GARANTIA</div>' : '';
    return g + (t ? '<div style="font-size:0.68rem;color:#8fe0b8;font-weight:700">' + esc(t) + '</div>' : '');
}

function numDocCaixaFh(x) {
    if (lancamentoEhFechamento(x) && x.numDoc) return String(x.numDoc);
    if (x.osResumo && x.osResumo.placa) return String(x.osResumo.placa).toUpperCase();
    if (x.vendaResumo && x.vendaResumo.numero != null && String(x.vendaResumo.numero) !== '') {
        return String(x.vendaResumo.numero);
    }
    if (x.numDoc) return String(x.numDoc);
    return String(x.id || '—').slice(-6).toUpperCase();
}

function clienteCaixaFh(x) {
    if (lancamentoEhFechamento(x)) {
        return x.clienteNome || x.descricao || 'Fechamento de caixa';
    }
    if (x.osResumo && x.osResumo.cliente) return x.osResumo.cliente;
    if (x.vendaResumo && x.vendaResumo.cliente) return x.vendaResumo.cliente;
    if (x.clienteNome) return x.clienteNome;
    return x.descricao || '—';
}

function renderCaixa() {
    sincronizarOficinaNoCaixaEmpresa();
    /* Sempre lê o caixa oficial da empresa (não o banco interno) */
    var db = carregarMain();
    if (garantirLancamentosFechamento(db)) {
        salvarMain(db);
        if (typeof agendarSyncAutomatico === 'function') agendarSyncAutomatico('salvar');
    }
    var cfg = getCaixaConfig(db);
    var exCx = garantirExcluidos(db).caixa || {};
    var lista = aplicarExcluidosNaLista(db.caixa || [], exCx);
    /* Se ficou algum excluído no array, limpa de vez */
    if (lista.length !== (db.caixa || []).length) {
        db.caixa = lista;
        salvarMain(db);
    }
    if (typeof lancamentoAtivoNoCaixa === 'function') {
        lista = lista.filter(lancamentoAtivoNoCaixa);
    }
    var painelCx = totaisPainelCaixa(db).balcao;
    var elIni = document.getElementById('cxInicial');
    if (elIni) elIni.textContent = moeda(painelCx.inicial);
    document.getElementById('cxEntradas').textContent = moeda(painelCx.entradas);
    document.getElementById('cxSaidas').textContent = moeda(painelCx.saidas);
    document.getElementById('cxSaldo').textContent = moeda(painelCx.saldo);
    if (typeof pintarTotaisAlinhadosCaixa === 'function') pintarTotaisAlinhadosCaixa(db, 'balcao');

    var of = totaisOficinaPainel(db);
    var elPecas = document.getElementById('cxOfPecas');
    var elG = document.getElementById('cxOfGanho');
    var elM = document.getElementById('cxOfMao');
    var elN = document.getElementById('cxOfNoCaixa');
    var elSomaSub = document.getElementById('cxOfSomaSub');
    if (elPecas) elPecas.textContent = moeda(of.pecas);
    if (elG) elG.textContent = moeda(of.ganho);
    if (elM) elM.textContent = moeda(of.mao);
    if (elN) elN.textContent = moeda(of.moGanho);
    if (elSomaSub) elSomaSub.textContent = 'Mão de obra + ganho em peças';

    var tb = document.getElementById('tabelaCaixa');
    tb.innerHTML = '';
    if (typeof gerarArvorePastasCaixa === 'function') {
        try {
            gerarArvorePastasCaixa({ elId: 'arvorePastasBalcao', filtro: 'balcao', idPrefix: 'pasta_bal' });
        } catch (errPasta) {
            var elP = document.getElementById('arvorePastasBalcao');
            if (elP) elP.innerHTML = '<div class="muted" style="padding:10px;text-align:center">Não foi possível montar as pastas. Use a lista abaixo.</div>';
        }
    }
    renderResumoCaixaHoje();

    var q = ((document.getElementById('buscaCaixaBalcao') && document.getElementById('buscaCaixaBalcao').value) || '').toLowerCase().trim();
    var listaFiltrada = ordenarLancamentosPorData(lista).filter(function (x) {
        if (!q) return true;
        var dataLanc = fmtDataLancamento(x);
        var venc = x.vencimento ? fmtData(x.vencimento) : dataLanc;
        var blob = [
            numDocCaixaFh(x),
            clienteCaixaFh(x),
            x.descricao,
            x.forma,
            x.tipo,
            dataLanc,
            venc,
            dataLancISO(x)
        ].join(' ').toLowerCase();
        return blob.indexOf(q) > -1;
    });

    if (!listaFiltrada.length) {
        tb.innerHTML = '<tr><td colspan="9" style="text-align:center;color:#fff;font-weight:700">' +
            (lista.length ? 'Nenhum registro encontrado na busca.' : 'Nenhum documento registrado no balcão.') +
            '</td></tr>';
        var infoVazia = document.getElementById('infoPaginaCaixa');
        if (infoVazia) infoVazia.textContent = 'Pág 1';
        return;
    }

    var maxPag = Math.max(1, Math.ceil(listaFiltrada.length / itensPorPaginaCaixa));
    if (paginaAtualCaixa > maxPag) paginaAtualCaixa = maxPag;
    if (paginaAtualCaixa < 1) paginaAtualCaixa = 1;
    var inicio = (paginaAtualCaixa - 1) * itensPorPaginaCaixa;
    var pagina = listaFiltrada.slice(inicio, inicio + itensPorPaginaCaixa);
    var infoPag = document.getElementById('infoPaginaCaixa');
    if (infoPag) infoPag.textContent = 'Pág ' + paginaAtualCaixa + ' de ' + maxPag;

    var main = carregarMain();
    pagina.forEach(function (x) {
        var tip = classificarTipoCaixaFh(x);
        var doc = numDocCaixaFh(x);
        var cli = clienteCaixaFh(x);
        var dataLanc = fmtDataLancamento(x);
        var venc = x.vencimento ? fmtData(x.vencimento) : dataLanc;
        var valorCor = tip.cls === 'despesas' ? '#e74c3c' : (tip.cls === 'fech' ? '#f39c12' : '#2ecc71');
        var forma = (x.forma || '').toUpperCase();
        var statusHtml;
        if (tip.cls === 'fech') {
            statusHtml = '<span class="badge-cx fech">FECHADO</span>';
        } else if (tip.cls === 'despesas') {
            statusHtml = '—';
        } else {
            statusHtml = '<span class="badge-cx pago">✅ PAGO' + (forma ? ' - ' + esc(forma) : '') + '</span>';
        }
        var assHtml = htmlAssinaturaCaixa(main, x);

        var tr = document.createElement('tr');
        var idsRow = resolverDocCaixa(x);
        if (x.id) tr.setAttribute('data-cx-lanc', String(x.id));
        if (lancamentoEhFechamento(x)) {
            tr.setAttribute('data-cx-abrir-fech', String(x.fechamentoId || x.id));
            tr.style.cursor = 'pointer';
            tr.title = 'Clique para ver o relatório do fechamento';
        } else if (idsRow.idVd) {
            tr.setAttribute('data-cx-abrir-vd', idsRow.idVd);
            tr.style.cursor = 'pointer';
            tr.title = 'Clique para abrir a venda';
        } else if (idsRow.idOs) {
            tr.setAttribute('data-cx-abrir-os', idsRow.idOs);
            tr.style.cursor = 'pointer';
            tr.title = 'Clique para abrir a OS';
        }
        tr.innerHTML =
            '<td style="font-weight:800">' + esc(doc) + '</td>' +
            '<td><span class="badge-cx ' + tip.cls + '">' + tip.sigla + '</span></td>' +
            '<td data-cx-data-lanc="' + esc(x.id || '') + '" title="Clique para alterar a data de pagamento deste lançamento">' + esc(dataLanc) + htmlPagoEmCaixa(x) + '</td>' +
            '<td>' + esc(cli) + '</td>' +
            '<td>' + esc(venc) + '</td>' +
            '<td style="color:' + valorCor + ';font-weight:800">' + moeda(x.valor) + '</td>' +
            '<td style="text-align:center">' + statusHtml + '</td>' +
            '<td style="text-align:center;font-size:0.8rem">' + assHtml + '</td>' +
            '<td class="cx-acoes-cell"></td>';
        var acoesCell = tr.querySelector('.cx-acoes-cell');
        var wrap = document.createElement('div');
        wrap.className = 'cx-acoes-fh';
        montarAcoesDocumentoCaixa(wrap, x);
        var bEx = document.createElement('button');
        bEx.type = 'button';
        bEx.className = 'btn btn-danger btn-cx-acao';
        bEx.innerHTML = '<span class="cx-acao-ico">🗑️</span><span class="cx-acao-txt">Excluir</span>';
        bEx.title = 'Excluir lançamento';
        bEx.setAttribute('data-ex', String(x.id || ''));
        if (x.atendimentoId) bEx.setAttribute('data-ex-at', String(x.atendimentoId));
        wrap.appendChild(bEx);
        acoesCell.appendChild(compactarAcoesCaixa(wrap));
        tb.appendChild(tr);
    });

    if (!tb._cxClickLigado) {
        tb._cxClickLigado = true;
        tb.addEventListener('click', function (e) {
            if (e.target.closest('.btn-opcoes-nota')) return;
            if (tratarCliqueAcoesDocumentoCaixa(e)) return;
            var tdData = e.target.closest('[data-cx-data-lanc]');
            if (tdData && tdData.getAttribute('data-cx-data-lanc')) {
                e.preventDefault();
                e.stopPropagation();
                pedirNovaDataPagamentoLancamento(tdData.getAttribute('data-cx-data-lanc'));
                return;
            }
            if (!e.target.closest('button') && !e.target.closest('a')) {
                var trAbrir = e.target.closest('tr[data-cx-abrir-fech], tr[data-cx-abrir-vd], tr[data-cx-abrir-os], tr[data-cx-lanc]');
                if (trAbrir) {
                    var idFech = trAbrir.getAttribute('data-cx-abrir-fech');
                    if (idFech) {
                        abrirRelatorioFechamento(idFech);
                        return;
                    }
                    var lanc = lancamentoCaixaPorId(trAbrir.getAttribute('data-cx-lanc'));
                    if (lanc && abrirDocumentoDoLancamentoCaixa(lanc)) return;
                    var idVd = trAbrir.getAttribute('data-cx-abrir-vd');
                    var idOs = trAbrir.getAttribute('data-cx-abrir-os');
                    if (idVd && typeof editarDocumentoVenda === 'function') {
                        editarDocumentoVenda(idVd);
                        return;
                    }
                    if (idOs && typeof editarAtendimento === 'function') {
                        editarAtendimento(idOs);
                        return;
                    }
                }
            }
            var bEx = e.target.closest('[data-ex]');
            if (bEx) {
                e.preventDefault();
                e.stopPropagation();
                abrirTelaEstornoLancamento(
                    bEx.getAttribute('data-ex'),
                    bEx.getAttribute('data-ex-at'),
                    'balcao'
                );
            }
        });
    }
}

function valorTotalAtendimentoOs(at) {
    if (!at) return 0;
    var doc = Number(at.total) || 0;
    var itens = 0;
    try {
        if (typeof totaisItens === 'function') itens = Number(totaisItens(at.itens || []).total) || 0;
    } catch (eTot) { itens = 0; }
    return Math.max(doc, itens);
}

function totalNotaLancamentoCaixa(x) {
    if (!x) return 0;
    var nota = Number(x.osResumo && x.osResumo.totalOs);
    if (nota > 0.009) return nota;
    return Number(x.valor) || 0;
}

function acharAtendimentoPorLancamentoCaixa(x, db) {
    db = db || ((typeof carregarMain === 'function') ? carregarMain() : (typeof carregar === 'function' ? carregar() : null));
    var lista = (db && db.atendimentos) || [];
    if (!x || !lista.length) return null;
    var idOs = x.atendimentoId ? String(x.atendimentoId) : '';
    var totalAlvo = totalNotaLancamentoCaixa(x);
    var valorLanc = Number(x.valor) || 0;
    var placa = String((x.osResumo && x.osResumo.placa) || '').toUpperCase().trim();
    if (placa === '—' || placa === '-') placa = '';
    var nome = String((x.osResumo && x.osResumo.cliente) || x.clienteNome || '').toLowerCase().trim();

    function score(at) {
        if (!at) return -999;
        var s = 0;
        var tot = valorTotalAtendimentoOs(at);
        if (totalAlvo > 0.009 && Math.abs(tot - totalAlvo) < 0.05) s += 120;
        else if (valorLanc > 0.009 && Math.abs(tot - valorLanc) < 0.05) s += 90;
        else if (totalAlvo > 0.009 && tot > 0 && Math.abs(tot - totalAlvo) / Math.max(totalAlvo, tot) > 0.35) s -= 80;
        if (idOs && String(at.id) === idOs) s += 35;
        if (placa && String(at.placa || '').toUpperCase() === placa) s += 18;
        if (nome && String(at.clienteNome || '').toLowerCase() === nome) s += 12;
        return s;
    }

    var byId = idOs ? (lista.find(function (at) { return at && String(at.id) === idOs; }) || null) : null;
    var totId = valorTotalAtendimentoOs(byId);
    var notaResumo = Number(x.osResumo && x.osResumo.totalOs) || 0;
    if (byId) {
        if (notaResumo > 0.009 && Math.abs(totId - notaResumo) < 0.05) return byId;
        if (!(notaResumo > 0.009) && valorLanc > 0.009 && valorLanc <= totId + 0.05) return byId;
        if (Math.abs(totId - totalAlvo) < 0.05) return byId;
    }

    var melhor = null;
    var melhorS = -999;
    lista.forEach(function (at) {
        var s = score(at);
        if (s > melhorS) {
            melhorS = s;
            melhor = at;
        }
    });
    if (melhor && melhorS >= 90) return melhor;
    if (byId) return byId;
    return melhorS > 0 ? melhor : null;
}

function resolverDocCaixa(x) {
    if (lancamentoEhFechamento(x)) return { idOs: '', idVd: '' };
    var db = (typeof carregarMain === 'function') ? carregarMain() : carregar();
    var at = acharAtendimentoPorLancamentoCaixa(x, db);
    var idOs = at && at.id ? String(at.id) : (x && x.atendimentoId ? String(x.atendimentoId) : '');
    var idVd = x && (x.vendaId || x.orcamentoId) ? String(x.vendaId || x.orcamentoId) : '';
    if (!idVd && x) {
        var blob = [x.descricao, x.clienteNome].join(' ');
        var m = String(blob).match(/venda\s*n[ºo°]?\s*(\d+)/i);
        if (m) {
            var num = Number(m[1]);
            var o = (db.orcamentos || []).find(function (d) {
                return d && Number(d.numero) === num;
            });
            if (o && o.id) idVd = String(o.id);
        }
    }
    return { idOs: idOs, idVd: idVd };
}

function pedirNovaDataPagamentoLancamento(lancId) {
    var lanc = lancamentoCaixaPorId(lancId);
    if (!lanc || lancamentoEhFechamento(lanc)) return;
    var atual = dataLancISO(lanc) || ((typeof hojeISO === 'function') ? hojeISO() : '');
    var ymd = prompt('Data de pagamento deste lançamento (define o dia e o mês no caixa).', atual);
    if (ymd == null) return;
    ymd = (typeof dataISODia === 'function' ? dataISODia(ymd) : String(ymd || '').slice(0, 10));
    if (!ymd) {
        if (typeof toast === 'function') toast('Informe a data no formato AAAA-MM-DD.');
        return;
    }
    if (typeof editarDataPagamentoLancamento !== 'function') return;
    var r = editarDataPagamentoLancamento(lancId, ymd);
    if (!r || !r.ok) {
        if (typeof toast === 'function') toast((r && r.erro) || 'Não foi possível alterar a data.');
        return;
    }
    if (typeof toast === 'function') toast('Data deste lançamento atualizada para ' + ((typeof fmtData === 'function') ? fmtData(ymd) : ymd) + '.');
    if (typeof renderCaixa === 'function') renderCaixa();
    if (typeof renderCaixaBanco === 'function') renderCaixaBanco();
    if (typeof renderRelatorioCaixa === 'function') renderRelatorioCaixa();
    if (typeof atualizarKPIs === 'function') atualizarKPIs(typeof carregarMain === 'function' ? carregarMain() : carregar());
}

function lancamentoCaixaPorId(id) {
    if (!id) return null;
    var db = (typeof carregarMain === 'function') ? carregarMain() : carregar();
    var listas = [(db && db.caixa) || [], (db && db.caixaBanco) || []];
    for (var i = 0; i < listas.length; i++) {
        var hit = listas[i].find(function (l) { return l && String(l.id) === String(id); });
        if (hit) return hit;
    }
    return null;
}

function abrirDocumentoDoLancamentoCaixa(x) {
    if (!x) return false;
    if (lancamentoEhFechamento(x)) {
        abrirRelatorioFechamento(x.fechamentoId || (x.fechamento && x.fechamento.id) || x.id);
        return true;
    }
    var ids = resolverDocCaixa(x);
    if (ids.idVd && typeof editarDocumentoVenda === 'function') {
        editarDocumentoVenda(ids.idVd);
        return true;
    }
    if (ids.idOs && typeof editarAtendimento === 'function') {
        editarAtendimento(ids.idOs, (x.osResumo && x.osResumo.placa) || x.descricao || '');
        return true;
    }
    return false;
}

function htmlAssinaturaCaixa(db, x) {
    if (lancamentoEhFechamento(x)) return '—';
    var ids = resolverDocCaixa(x);
    if (ids.idOs) {
        var at = (db.atendimentos || []).find(function (a) { return a && String(a.id) === ids.idOs; });
        if (at && at.assinaturaCliente) return '<span style="color:#2ecc71">✍️ OK</span>';
        return '<span style="color:#e74c3c">❌ Pend</span>';
    }
    if (ids.idVd) {
        var vd = (db.orcamentos || []).find(function (o) { return o && String(o.id) === ids.idVd; });
        if (vd && vd.assinaturaCliente) return '<span style="color:#2ecc71">✍️ OK</span>';
        return '<span style="color:#e74c3c">❌ Pend</span>';
    }
    return '—';
}

function appendBtnIconeCaixa(wrap, cls, emoji, texto, attr, valor, title) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn ' + cls + ' btn-cx-acao';
    b.innerHTML = '<span class="cx-acao-ico">' + emoji + '</span><span class="cx-acao-txt">' + texto + '</span>';
    b.setAttribute(attr, valor);
    b.title = title || texto;
    wrap.appendChild(b);
}

/** Imprimir / PDF / Assinar / Excluir dentro da engrenagem. */
function compactarAcoesCaixa(wrap) {
    var box = document.createElement('div');
    box.className = 'cx-opcoes-wrap';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-secondary btn-opcoes-nota btn-acoes-caixa';
    btn.setAttribute('title', 'AÇÕES');
    btn.setAttribute('aria-label', 'AÇÕES');
    btn.setAttribute('aria-haspopup', 'true');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span class="cx-acao-ico">⚙️</span><span class="cx-acoes-rotulo">AÇÕES</span>';
    var menu = document.createElement('div');
    menu.className = 'cx-opcoes-menu';
    while (wrap.firstChild) menu.appendChild(wrap.firstChild);
    box.appendChild(btn);
    box.appendChild(menu);
    return box;
}

function compactarAcoesOpcoesNota(wrap) {
    var box = document.createElement('div');
    box.className = 'cx-opcoes-wrap';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-secondary btn-opcoes-nota';
    btn.setAttribute('title', 'Ações da nota');
    btn.setAttribute('aria-label', 'Ações da nota');
    btn.textContent = '⚙️';
    var menu = document.createElement('div');
    menu.className = 'cx-opcoes-menu';
    while (wrap.firstChild) menu.appendChild(wrap.firstChild);
    box.appendChild(btn);
    box.appendChild(menu);
    return box;
}

function montarAcoesDocumentoCaixa(wrap, x) {
    if (!wrap || !x) return;
    if (lancamentoEhFechamento(x)) {
        var fid = String(x.fechamentoId || (x.fechamento && x.fechamento.id) || x.id);
        appendBtnIconeCaixa(wrap, 'btn-secondary', '👁️', 'Ver', 'data-cx-fech', fid, 'Ver relatório do fechamento');
        appendBtnIconeCaixa(wrap, 'btn-pdf', '📄', 'PDF', 'data-cx-fech-pdf', fid, 'Imprimir / salvar PDF do fechamento');
        return;
    }
    var ids = resolverDocCaixa(x);
    if (ids.idOs) {
        appendBtnIconeCaixa(wrap, 'btn-secondary', '🖨️', 'Imprimir', 'data-cx-imp', ids.idOs, 'Imprimir nota');
        appendBtnIconeCaixa(wrap, 'btn-pdf', '📄', 'PDF', 'data-cx-pdf', ids.idOs, 'Gerar PDF');
        appendBtnIconeCaixa(wrap, 'btn-assinar', '✍️', 'Assinar', 'data-cx-link', ids.idOs, 'Enviar para o cliente assinar');
        return;
    }
    if (ids.idVd) {
        appendBtnIconeCaixa(wrap, 'btn-secondary', '🖨️', 'Imprimir', 'data-cx-imp-vd', ids.idVd, 'Imprimir nota');
        appendBtnIconeCaixa(wrap, 'btn-pdf', '📄', 'PDF', 'data-cx-pdf-vd', ids.idVd, 'Gerar PDF');
        appendBtnIconeCaixa(wrap, 'btn-assinar', '✍️', 'Assinar', 'data-cx-link-vd', ids.idVd, 'Enviar para o cliente assinar');
    }
}

function appendBtnAcaoCaixa(wrap, cls, texto, attr, valor) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn ' + cls;
    b.textContent = texto;
    b.setAttribute(attr, valor);
    wrap.appendChild(b);
}

function tratarCliqueAcoesDocumentoCaixa(e) {
    var b;
    function fecharMenus() {
        document.querySelectorAll('.cx-opcoes-wrap.aberto').forEach(function (w) {
            w.classList.remove('aberto');
        });
    }
    function hit() {
        e.preventDefault();
        e.stopPropagation();
        fecharMenus();
    }
    b = e.target.closest('[data-cx-ver]');
    if (b) { hit(); abrirNota(b.getAttribute('data-cx-ver')); return true; }
    b = e.target.closest('[data-cx-imp]');
    if (b) { hit(); imprimirNotaPdf(b.getAttribute('data-cx-imp')); return true; }
    b = e.target.closest('[data-cx-pdf]');
    if (b) {
        hit();
        var idOsPdf = b.getAttribute('data-cx-pdf');
        var dbPdf = typeof carregar === 'function' ? carregar() : null;
        var aPdf = dbPdf && (dbPdf.atendimentos || []).find(function (x) { return x && String(x.id) === String(idOsPdf); });
        if (!aPdf) { if (typeof toast === 'function') toast('OS não encontrada.'); return true; }
        Promise.resolve(gerarHtmlClienteOs(aPdf, { perguntarFotos: true })).then(function (prep) {
            if (!prep) return;
            salvarNotaPdfArquivo();
        });
        return true;
    }
    b = e.target.closest('[data-cx-link]');
    if (b) { hit(); abrirLinkAssinatura(b.getAttribute('data-cx-link')); return true; }
    b = e.target.closest('[data-cx-edit-os]');
    if (b) { hit(); editarAtendimento(b.getAttribute('data-cx-edit-os')); return true; }
    b = e.target.closest('[data-cx-ver-os]');
    if (b) { hit(); abrirNota(b.getAttribute('data-cx-ver-os')); return true; }
    b = e.target.closest('[data-cx-rec-os]');
    if (b) {
        hit();
        if (typeof abrirModalReceberOs === 'function') abrirModalReceberOs(b.getAttribute('data-cx-rec-os'));
        return true;
    }
    b = e.target.closest('[data-cx-ver-vd]');
    if (b) { hit(); abrirDocumentoVenda(b.getAttribute('data-cx-ver-vd')); return true; }
    b = e.target.closest('[data-cx-imp-vd]');
    if (b) { hit(); imprimirDocumentoVenda(b.getAttribute('data-cx-imp-vd')); return true; }
    b = e.target.closest('[data-cx-pdf-vd]');
    if (b) { hit(); salvarPdfDocumentoVenda(b.getAttribute('data-cx-pdf-vd')); return true; }
    b = e.target.closest('[data-cx-link-vd]');
    if (b) {
        hit();
        if (typeof abrirLinkAssinaturaVenda === 'function') {
            abrirLinkAssinaturaVenda(b.getAttribute('data-cx-link-vd'));
        }
        return true;
    }
    b = e.target.closest('[data-cx-fech]');
    if (b) {
        hit();
        abrirRelatorioFechamento(b.getAttribute('data-cx-fech'));
        return true;
    }
    b = e.target.closest('[data-cx-fech-pdf]');
    if (b) {
        hit();
        var fPdf = fechamentoPorId(b.getAttribute('data-cx-fech-pdf'));
        if (fPdf) imprimirFechamentoDia(fPdf);
        else toast('Fechamento não encontrado.');
        return true;
    }
    b = e.target.closest('[data-cx-edit-vd]');
    if (b) { hit(); editarDocumentoVenda(b.getAttribute('data-cx-edit-vd')); return true; }
    return false;
}

(function ligarBuscaCaixaBalcao() {
    var el = document.getElementById('buscaCaixaBalcao');
    if (!el || el._ligadoCx) return;
    el._ligadoCx = true;
    el.addEventListener('input', function () {
        paginaAtualCaixa = 1;
        renderCaixa();
    });
})();

document.addEventListener('click', function (e) {
    if (!e.target.closest('.cx-opcoes-wrap')) {
        document.querySelectorAll('.cx-opcoes-wrap.aberto').forEach(function (w) {
            w.classList.remove('aberto');
        });
    }
});

(function ligarPaginacaoCaixa() {
    var ant = document.getElementById('btnCxPagAnt');
    var prox = document.getElementById('btnCxPagProx');
    if (ant && !ant._ligado) {
        ant._ligado = true;
        ant.addEventListener('click', function () {
            paginaAtualCaixa = Math.max(1, paginaAtualCaixa - 1);
            renderCaixa();
        });
    }
    if (prox && !prox._ligado) {
        prox._ligado = true;
        prox.addEventListener('click', function () {
            paginaAtualCaixa += 1;
            renderCaixa();
        });
    }
})();

document.getElementById('btnBkInicial').addEventListener('click', function () {
    var db = carregarMain();
    var cfg = getCaixaConfig(db);
    var atual = Number(cfg.inicialBanco) || 0;
    var v = prompt('Informe o saldo inicial do banco (R$):', String(atual).replace('.', ','));
    if (v == null) return;
    var valor = parseMoeda(v);
    if (isNaN(valor) || valor < 0) {
        toast('Valor inválido.');
        return;
    }
    cfg.inicialBanco = valor;
    salvarCaixaConfigOficial(cfg);
    toast('Saldo inicial do banco gravado: ' + moeda(valor));
    renderCaixaBanco();
    atualizarKPIs(carregarMain());
});

var btnFecharBk = document.getElementById('btnFecharCaixaBanco');
if (btnFecharBk) btnFecharBk.addEventListener('click', function () { fecharCaixaDoDia(); });

document.getElementById('formBanco').addEventListener('submit', function (e) {
    e.preventDefault();
    var db = carregar();
    if (!db.caixaBanco) db.caixaBanco = [];
    var lancBk = {
        id: uid(),
        tipo: document.getElementById('bkTipo').value,
        descricao: document.getElementById('bkDesc').value.trim(),
        valor: parseMoeda(document.getElementById('bkValor').value),
        forma: document.getElementById('bkForma').value,
        conta: 'banco',
        criadoEm: new Date().toISOString()
    };
    if (typeof gravarCompetenciaLancamento === 'function') gravarCompetenciaLancamento(lancBk);
    db.caixaBanco.push(lancBk);
    salvar(db);
    document.getElementById('formBanco').reset();
    toast('Lançamento no banco registrado.');
    renderCaixaBanco();
    atualizarKPIs(db);
});

function renderCaixaBanco() {
    var db = carregarMain();
    var cfg = getCaixaConfig(db);
    var exBk = garantirExcluidos(db).caixaBanco || {};
    var lista = aplicarExcluidosNaLista(db.caixaBanco || [], exBk);
    var bloq = (cfg.osBloqueadasCaixa && typeof cfg.osBloqueadasCaixa === 'object') ? cfg.osBloqueadasCaixa : {};
    if (Object.keys(bloq).length) {
        var antes = lista.length;
        lista = lista.filter(function (x) {
            if (!x || !x.atendimentoId) return true;
            if (!bloq[x.atendimentoId] && !bloq[String(x.atendimentoId)]) return true;
            marcarExcluido(db, 'caixaBanco', x.id);
            return false;
        });
        if (lista.length !== antes || lista.length !== (db.caixaBanco || []).length) {
            db.caixaBanco = lista;
            salvarMain(db);
        }
    } else if (lista.length !== (db.caixaBanco || []).length) {
        db.caixaBanco = lista;
        salvarMain(db);
    }
    if (typeof lancamentoAtivoNoCaixa === 'function') {
        lista = lista.filter(lancamentoAtivoNoCaixa);
    }
    var painelBk = totaisPainelCaixa(db).banco;
    var elBkIni = document.getElementById('bkInicial');
    if (elBkIni) elBkIni.textContent = moeda(painelBk.inicial);
    document.getElementById('bkEntradas').textContent = moeda(painelBk.entradas);
    document.getElementById('bkSaidas').textContent = moeda(painelBk.saidas);
    document.getElementById('bkSaldo').textContent = moeda(painelBk.saldo);
    if (typeof pintarTotaisAlinhadosCaixa === 'function') pintarTotaisAlinhadosCaixa(db, 'banco');

    var tb = document.getElementById('tabelaBanco');
    tb.innerHTML = '';
    if (typeof gerarArvorePastasCaixa === 'function') {
        gerarArvorePastasCaixa({ elId: 'arvorePastasBanco', filtro: 'banco', idPrefix: 'pasta_ban' });
    }
    var qBk = ((document.getElementById('buscaCaixaBanco') && document.getElementById('buscaCaixaBanco').value) || '').toLowerCase().trim();
    var listaFiltradaBk = ordenarLancamentosPorData(lista).filter(function (x) {
        if (!qBk) return true;
        var blob = [numDocCaixaFh(x), clienteCaixaFh(x), x.descricao, x.forma, x.tipo, fmtDataLancamento(x)].join(' ').toLowerCase();
        return blob.indexOf(qBk) > -1;
    });
    if (!listaFiltradaBk.length) {
        tb.innerHTML = '<tr><td colspan="9" class="muted" style="text-align:center">' +
            (lista.length ? 'Nenhum registro encontrado na busca.' : 'Sem lançamentos no banco.') + '</td></tr>';
        var infoVaziaBk = document.getElementById('infoPaginaBanco');
        if (infoVaziaBk) infoVaziaBk.textContent = 'Pág 1';
        return;
    }
    var maxPagBk = Math.max(1, Math.ceil(listaFiltradaBk.length / itensPorPaginaBanco));
    if (paginaAtualBanco > maxPagBk) paginaAtualBanco = maxPagBk;
    if (paginaAtualBanco < 1) paginaAtualBanco = 1;
    var paginaBk = listaFiltradaBk.slice((paginaAtualBanco - 1) * itensPorPaginaBanco, paginaAtualBanco * itensPorPaginaBanco);
    var infoBk = document.getElementById('infoPaginaBanco');
    if (infoBk) infoBk.textContent = 'Pág ' + paginaAtualBanco + ' de ' + maxPagBk;

    var mainBk = carregarMain();
    paginaBk.forEach(function (x) {
        var tip = classificarTipoCaixaFh(x);
        var doc = numDocCaixaFh(x);
        var cli = clienteCaixaFh(x);
        var dataLanc = fmtDataLancamento(x);
        var venc = x.vencimento ? fmtData(x.vencimento) : dataLanc;
        var valorCor = tip.cls === 'despesas' ? '#e74c3c' : '#2ecc71';
        var forma = (x.forma || '').toUpperCase();
        var statusHtml = (tip.cls === 'despesas' || tip.cls === 'fech')
            ? '—'
            : '<span class="badge-cx pago">✅ PAGO' + (forma ? ' - ' + esc(forma) : '') + '</span>';
        var assHtml = htmlAssinaturaCaixa(mainBk, x);
        var tr = document.createElement('tr');
        var idsBk = resolverDocCaixa(x);
        if (x.id) tr.setAttribute('data-cx-lanc', String(x.id));
        if (idsBk.idVd) {
            tr.setAttribute('data-cx-abrir-vd', idsBk.idVd);
            tr.style.cursor = 'pointer';
            tr.title = 'Clique para abrir a venda';
        } else if (idsBk.idOs) {
            tr.setAttribute('data-cx-abrir-os', idsBk.idOs);
            tr.style.cursor = 'pointer';
            tr.title = 'Clique para abrir a OS';
        }
        tr.innerHTML =
            '<td style="font-weight:800">' + esc(doc) + '</td>' +
            '<td><span class="badge-cx ' + tip.cls + '">' + tip.sigla + '</span></td>' +
            '<td data-cx-data-lanc="' + esc(x.id || '') + '" title="Clique para alterar a data de pagamento deste lançamento">' + esc(dataLanc) + htmlPagoEmCaixa(x) + '</td>' +
            '<td>' + esc(cli) + '</td>' +
            '<td>' + esc(venc) + '</td>' +
            '<td style="color:' + valorCor + ';font-weight:800">' + moeda(x.valor) + '</td>' +
            '<td style="text-align:center">' + statusHtml + '</td>' +
            '<td style="text-align:center;font-size:0.8rem">' + assHtml + '</td>' +
            '<td class="cx-acoes-cell"></td>';
        var acoesCell = tr.querySelector('.cx-acoes-cell');
        var wrap = document.createElement('div');
        wrap.className = 'cx-acoes-fh';
        montarAcoesDocumentoCaixa(wrap, x);
        var bEx = document.createElement('button');
        bEx.type = 'button';
        bEx.className = 'btn btn-danger btn-cx-acao';
        bEx.innerHTML = '<span class="cx-acao-ico">🗑️</span><span class="cx-acao-txt">Excluir</span>';
        bEx.title = 'Excluir lançamento';
        bEx.setAttribute('data-ex', String(x.id || ''));
        if (x.atendimentoId) bEx.setAttribute('data-ex-at', String(x.atendimentoId));
        wrap.appendChild(bEx);
        acoesCell.appendChild(compactarAcoesCaixa(wrap));
        tb.appendChild(tr);
    });
    if (!tb._bkClickLigado) {
        tb._bkClickLigado = true;
        tb.addEventListener('click', function (e) {
            if (e.target.closest('.btn-opcoes-nota')) return;
            if (tratarCliqueAcoesDocumentoCaixa(e)) return;
            var tdDataBk = e.target.closest('[data-cx-data-lanc]');
            if (tdDataBk && tdDataBk.getAttribute('data-cx-data-lanc')) {
                e.preventDefault();
                e.stopPropagation();
                pedirNovaDataPagamentoLancamento(tdDataBk.getAttribute('data-cx-data-lanc'));
                return;
            }
            if (!e.target.closest('button') && !e.target.closest('a')) {
                var trAbrirBk = e.target.closest('tr[data-cx-abrir-vd], tr[data-cx-abrir-os], tr[data-cx-lanc]');
                if (trAbrirBk) {
                    var lancBk = lancamentoCaixaPorId(trAbrirBk.getAttribute('data-cx-lanc'));
                    if (lancBk && abrirDocumentoDoLancamentoCaixa(lancBk)) return;
                    var idVdBk = trAbrirBk.getAttribute('data-cx-abrir-vd');
                    var idOsBk = trAbrirBk.getAttribute('data-cx-abrir-os');
                    if (idVdBk && typeof editarDocumentoVenda === 'function') {
                        editarDocumentoVenda(idVdBk);
                        return;
                    }
                    if (idOsBk && typeof editarAtendimento === 'function') {
                        editarAtendimento(idOsBk);
                        return;
                    }
                }
            }
            var b = e.target.closest('[data-ex]');
            if (!b) return;
            e.preventDefault();
            e.stopPropagation();
            abrirTelaEstornoLancamento(
                b.getAttribute('data-ex'),
                b.getAttribute('data-ex-at'),
                'banco'
            );
        });
    }
}

(function ligarBuscaPaginacaoBanco() {
    var el = document.getElementById('buscaCaixaBanco');
    if (el && !el._ligadoBk) {
        el._ligadoBk = true;
        el.addEventListener('input', function () {
            paginaAtualBanco = 1;
            renderCaixaBanco();
        });
    }
    var ant = document.getElementById('btnBkPagAnt');
    var prox = document.getElementById('btnBkPagProx');
    if (ant && !ant._ligado) {
        ant._ligado = true;
        ant.addEventListener('click', function () {
            paginaAtualBanco = Math.max(1, paginaAtualBanco - 1);
            renderCaixaBanco();
        });
    }
    if (prox && !prox._ligado) {
        prox._ligado = true;
        prox.addEventListener('click', function () {
            paginaAtualBanco += 1;
            renderCaixaBanco();
        });
    }
})();

document.getElementById('formPendente').addEventListener('submit', function (e) {
    e.preventDefault();
    var db = carregar();
    if (!db.pendentes) db.pendentes = [];
    db.pendentes.push({
        id: uid(),
        cliente: document.getElementById('pdCliente').value.trim(),
        descricao: document.getElementById('pdDesc').value.trim(),
        valor: parseMoeda(document.getElementById('pdValor').value),
        vencimento: document.getElementById('pdVenc').value,
        status: 'aberto',
        criadoEm: new Date().toISOString()
    });
    salvar(db);
    document.getElementById('formPendente').reset();
    toast('Conta pendente adicionada.');
    renderPendentes();
});

function receberPendente(id, destino) {
    if (typeof recusarAcaoFuncionario === 'function' && recusarAcaoFuncionario('Funcionário não recebe pagamento.')) return;
    var db = carregar();
    var i = (db.pendentes || []).findIndex(function (p) { return p.id === id; });
    if (i < 0) return;
    var p = db.pendentes[i];
    var hoje = (typeof hojeISO === 'function') ? hojeISO() : new Date().toISOString().slice(0, 10);
    var dAnt = (typeof ultimoDiaMesAnteriorISO === 'function') ? ultimoDiaMesAnteriorISO(hoje) : hoje;
    var ymd = prompt(
        'Data que este valor entra no caixa (define o mês).\n\n' +
        'Se for OS do MÊS PASSADO, use ' + dAnt + ' — assim não soma nas Entradas deste mês.',
        hoje
    );
    if (ymd == null) return;
    ymd = (typeof dataISODia === 'function' ? dataISODia(ymd) : String(ymd || '').slice(0, 10)) || hoje;
    var isoLanc = (typeof isoComDataLocal === 'function') ? isoComDataLocal(ymd) : (ymd + 'T12:00:00.000');
    var lanc = {
        id: uid(),
        tipo: 'entrada',
        descricao: p.cliente + ' — ' + p.descricao,
        valor: Number(p.valor) || 0,
        forma: destino === 'banco' ? 'PIX' : 'Dinheiro',
        conta: destino,
        pendenteId: p.id,
        vendaId: p.vendaId || '',
        atendimentoId: p.atendimentoId || '',
        pagoEm: ymd,
        data: ymd,
        competencia: ymd,
        competenciaMesAnterior: ymd.slice(0, 7) < hoje.slice(0, 7),
        criadoEm: new Date().toISOString()
    };
    if (destino === 'banco') {
        if (!db.caixaBanco) db.caixaBanco = [];
        db.caixaBanco.push(lanc);
    } else {
        if (!db.caixa) db.caixa = [];
        db.caixa.push(lanc);
    }
    if (p.vendaId) {
        var o = (db.orcamentos || []).find(function (x) { return x && String(x.id) === String(p.vendaId); });
        if (o) {
            var rec = (Number(o.valorRecebido) || 0) + (Number(p.valor) || 0);
            var tot = Number(o.valor) || 0;
            o.valorRecebido = +rec.toFixed(2);
            o.saldoAberto = Math.max(0, +(tot - rec).toFixed(2));
            o.statusPagamento = o.saldoAberto < 0.01 ? 'PAGO' : 'PARCIAL';
            if (!o.recebimentos) o.recebimentos = [];
            o.recebimentos.push({ forma: lanc.forma, valor: lanc.valor, em: isoLanc });
            o.atualizadoEm = new Date().toISOString();
        }
    }
    if (p.atendimentoId) {
        var os = (db.atendimentos || []).find(function (x) { return x && String(x.id) === String(p.atendimentoId); });
        if (os) {
            var recOs = (Number(os.valorRecebido) || 0) + (Number(p.valor) || 0);
            var totOs = Number(os.total) || 0;
            os.valorRecebido = +recOs.toFixed(2);
            os.saldoAberto = Math.max(0, +(totOs - recOs).toFixed(2));
            os.statusPagamento = os.saldoAberto < 0.01 ? 'PAGO' : 'PARCIAL';
            if (!os.recebimentos) os.recebimentos = [];
            os.recebimentos.push({ forma: lanc.forma, valor: lanc.valor, em: isoLanc });
            os.formaPagamento = (os.formaPagamento ? os.formaPagamento + ' + ' : '') + lanc.forma;
            os.atualizadoEm = new Date().toISOString();
            if (os.statusPagamento === 'PAGO' && (os.status || '') !== 'Entregue') {
                os.status = 'Entregue';
                if (!os.saida) os.saida = ymd;
            }
            os.recebidoEm = isoLanc;
        }
    }
    if (canalVendas !== 'interno') marcarExcluido(db, 'pendentes', p.id);
    db.pendentes.splice(i, 1);
    salvar(db);
    toast('Recebido no ' + (destino === 'banco' ? 'banco' : 'balcão') + '.');
    renderPendentes();
    renderCaixa();
    renderCaixaBanco();
    if (typeof renderOrcamentos === 'function') renderOrcamentos();
    atualizarKPIs(db);
}

function excluirPendenteDaLista(id) {
    id = String(id || '').trim();
    if (!id) return;
    if (!confirm('Excluir esta pendência da lista de contas a receber?\n\nA OS ou a venda continua no sistema. Só some daqui.')) return;
    var db2 = carregar();
    var p = (db2.pendentes || []).find(function (x) { return x && String(x.id) === id; });
    if (typeof marcarPendenteExcluido === 'function' && p) {
        marcarPendenteExcluido(db2, p);
    } else if (typeof marcarExcluido === 'function' && canalVendas !== 'interno') {
        marcarExcluido(db2, 'pendentes', id);
        if (p && p.atendimentoId) marcarExcluido(db2, 'pendentes', 'os:' + String(p.atendimentoId));
        if (p && p.vendaId) marcarExcluido(db2, 'pendentes', 'vd:' + String(p.vendaId));
    }
    db2.pendentes = (db2.pendentes || []).filter(function (x) { return String(x && x.id) !== id; });
    salvar(db2);
    toast('Pendente excluída da lista.');
    renderPendentes();
    if (typeof atualizarKPIs === 'function') {
        atualizarKPIs(typeof carregarMain === 'function' ? carregarMain() : db2);
    }
}
window.excluirPendenteDaLista = excluirPendenteDaLista;

var pdOrdemAtual = 'os';

function isoVencimentoPendente(p) {
    if (!p) return '';
    return (typeof dataISODia === 'function' ? dataISODia(p.vencimento) : '') ||
        String(p.vencimento || '').slice(0, 10);
}

function ordenarPendentesPorData(lista, db, ordem) {
    ordem = ordem === 'venc' ? 'venc' : 'os';
    return (lista || []).slice().sort(function (a, b) {
        var da = ordem === 'venc' ? isoVencimentoPendente(a) : dataServicoPendenteISO(a, db);
        var dbd = ordem === 'venc' ? isoVencimentoPendente(b) : dataServicoPendenteISO(b, db);
        if (!da) da = '9999-99-99';
        if (!dbd) dbd = '9999-99-99';
        if (da !== dbd) return da.localeCompare(dbd);
        var va = isoVencimentoPendente(a) || '9999-99-99';
        var vb = isoVencimentoPendente(b) || '9999-99-99';
        if (va !== vb) return va.localeCompare(vb);
        return String(a.cliente || '').localeCompare(String(b.cliente || ''), 'pt-BR');
    });
}

function ligarOrdemPendentes() {
    var busca = document.getElementById('pdBusca');
    if (busca && !busca._pdBuscaLigado) {
        busca._pdBuscaLigado = true;
        busca.addEventListener('input', function () { renderPendentes(); });
    }
    var sel = document.getElementById('pdOrdem');
    if (sel && !sel._pdOrdemLigado) {
        sel._pdOrdemLigado = true;
        sel.value = pdOrdemAtual;
        sel.addEventListener('change', function () {
            pdOrdemAtual = sel.value === 'venc' ? 'venc' : 'os';
            renderPendentes();
        });
    }
    document.querySelectorAll('[data-pd-ord]').forEach(function (b) {
        if (b._pdOrdemLigado) return;
        b._pdOrdemLigado = true;
        b.addEventListener('click', function () {
            pdOrdemAtual = b.getAttribute('data-pd-ord') === 'venc' ? 'venc' : 'os';
            if (sel) sel.value = pdOrdemAtual;
            renderPendentes();
        });
    });
    document.querySelectorAll('[data-pd-ord]').forEach(function (b) {
        b.classList.toggle('ativo', b.getAttribute('data-pd-ord') === pdOrdemAtual);
    });
}

function dataServicoPendenteISO(p, db) {
    if (!p) return '';
    db = db || (typeof carregar === 'function' ? carregar() : {});
    if (p.atendimentoId) {
        var a = (db.atendimentos || []).find(function (x) { return x && String(x.id) === String(p.atendimentoId); });
        if (a) {
            if (typeof dataServicoOsISO === 'function') return dataServicoOsISO(a);
            return (typeof dataLocalSaoPaulo === 'function')
                ? dataLocalSaoPaulo(a.entrada || a.saida || a.criadoEm)
                : String(a.entrada || a.saida || a.criadoEm || '').slice(0, 10);
        }
    }
    if (p.vendaId) {
        var o = (db.orcamentos || []).find(function (x) { return x && String(x.id) === String(p.vendaId); });
        if (o) {
            if (typeof dataServicoVendaISO === 'function') return dataServicoVendaISO(o);
            return (typeof dataLocalSaoPaulo === 'function')
                ? dataLocalSaoPaulo(o.dataEmissao || o.criadoEm)
                : String(o.dataEmissao || o.criadoEm || '').slice(0, 10);
        }
    }
    return (typeof dataLocalSaoPaulo === 'function')
        ? dataLocalSaoPaulo(p.dataServico || p.criadoEm)
        : String(p.dataServico || p.criadoEm || '').slice(0, 10);
}

function renderPendentes() {
    var db = carregar();
    if (typeof sincronizarPendentesDoAberto === 'function' &&
        sincronizarPendentesDoAberto(db, (typeof canalVendas !== 'undefined' && canalVendas === 'interno') ? 'interno' : 'oficial')) {
        salvar(db);
    }
    var exPd = (typeof garantirExcluidos === 'function') ? (garantirExcluidos(db).pendentes || {}) : {};
    var lista = (typeof aplicarExcluidosNaLista === 'function'
        ? aplicarExcluidosNaLista(db.pendentes || [], exPd)
        : (db.pendentes || [])).filter(function (p) {
        if (typeof pendenteContaNoTotal === 'function' ? !pendenteContaNoTotal(p) : (!p || p.status === 'pago')) return false;
        if (p.atendimentoId && exPd['os:' + String(p.atendimentoId)]) return false;
        if (p.vendaId && exPd['vd:' + String(p.vendaId)]) return false;
        return true;
    });
    var qBusca = String((document.getElementById('pdBusca') && document.getElementById('pdBusca').value) || '')
        .toLowerCase().trim();
    if (qBusca) {
        lista = lista.filter(function (p) {
            var blob = [p.cliente, p.descricao, p.valor];
            if (p.atendimentoId) {
                var a = (db.atendimentos || []).find(function (x) { return x && String(x.id) === String(p.atendimentoId); });
                if (a) blob.push(a.placa, a.carro, a.clienteNome);
            }
            if (p.vendaId) {
                var o = (db.orcamentos || []).find(function (x) { return x && String(x.id) === String(p.vendaId); });
                if (o) blob.push(o.placa, o.numero, o.clienteNome);
            }
            return blob.join(' ').toLowerCase().indexOf(qBusca) > -1;
        });
    }
    var total = (typeof totalContasReceber === 'function') ? totalContasReceber(db).total : lista.reduce(function (s, p) { return s + (Number(p.valor) || 0); }, 0);
    document.getElementById('pdTotal').textContent = moeda(total);
    document.getElementById('pdQtd').textContent = String(lista.length);
    ligarOrdemPendentes();
    var selOrd = document.getElementById('pdOrdem');
    if (selOrd) pdOrdemAtual = selOrd.value === 'venc' ? 'venc' : 'os';
    lista = ordenarPendentesPorData(lista, db, pdOrdemAtual);
    var tb = document.getElementById('tabelaPendentes');
    if (!tb._pdDocClickLigado) {
        tb._pdDocClickLigado = true;
        tb.addEventListener('click', function (e) {
            if (tratarCliqueAcoesDocumentoCaixa(e)) return;
            var bEx = e.target.closest('[data-ex]');
            if (bEx && tb.contains(bEx)) {
                e.preventDefault();
                e.stopPropagation();
                excluirPendenteDaLista(bEx.getAttribute('data-ex'));
            }
        });
    }
    tb.innerHTML = '';
    if (typeof gerarArvorePastasCaixa === 'function') {
        gerarArvorePastasCaixa({ elId: 'arvorePastasPendentes', filtro: 'pendentes', idPrefix: 'pasta_pen' });
    }
    if (!lista.length) {
        tb.innerHTML = '<tr><td colspan="6" class="muted">' +
            (qBusca ? 'Nenhuma nota aberta para “' + esc(qBusca) + '”.' : 'Nenhuma conta pendente.') +
            '</td></tr>';
        return;
    }
    lista.forEach(function (p) {
        var tr = document.createElement('tr');
        var descExibir = p.descricao || '';
        if (p.atendimentoId) {
            var osPend = (db.atendimentos || []).find(function (x) { return x && String(x.id) === String(p.atendimentoId); });
            var placaPend = (osPend && osPend.placa)
                ? String(osPend.placa).toUpperCase()
                : (typeof placaDeTextoLivre === 'function' ? placaDeTextoLivre(descExibir) : '');
            if (!descExibir || /^OS\b/i.test(descExibir) || /saldo em aberto/i.test(descExibir)) {
                descExibir = 'OS ' + (placaPend || 'sem placa');
            } else {
                descExibir = String(descExibir)
                    .replace(/\s*[·\-–—]\s*.*?saldo em aberto/i, '')
                    .replace(/\s*—\s*saldo em aberto/i, '')
                    .trim();
                var nomeCli = String(p.cliente || '').trim();
                if (nomeCli) {
                    var reNome = new RegExp('\\s*[·\\-]\\s*' + nomeCli.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
                    descExibir = descExibir.replace(reNome, '').trim();
                }
            }
        }
        var acoesDoc = p.vendaId
            ? '<button type="button" class="btn btn-secondary" data-cx-ver-vd="' + esc(p.vendaId) + '">Ver</button>' +
              '<button type="button" class="btn btn-secondary" data-cx-imp-vd="' + esc(p.vendaId) + '">Imprimir</button>' +
              '<button type="button" class="btn btn-pdf" data-cx-pdf-vd="' + esc(p.vendaId) + '">PDF</button>' +
              '<button type="button" class="btn btn-secondary" data-cx-edit-vd="' + esc(p.vendaId) + '">Editar</button>'
            : (p.atendimentoId
                ? '<button type="button" class="btn btn-ver" data-cx-ver-os="' + esc(p.atendimentoId) + '">Ver OS</button>' +
                  '<button type="button" class="btn btn-ok" data-cx-rec-os="' + esc(p.atendimentoId) + '">Receber OS</button>'
                : '');
        var atraso = 0;
        if (p.vencimento) {
            var dv = new Date(String(p.vencimento).slice(0, 10) + 'T12:00:00');
            var hj = new Date();
            hj.setHours(12, 0, 0, 0);
            if (!isNaN(dv.getTime())) atraso = Math.floor((hj.getTime() - dv.getTime()) / 86400000);
        }
        var dataOsIso = dataServicoPendenteISO(p, db);
        var dataOsHtml = esc(fmtData(dataOsIso) || '—');
        var vencIso = typeof dataISODia === 'function' ? dataISODia(p.vencimento) : String(p.vencimento || '').slice(0, 10);
        var vencHtml = esc(fmtData(p.vencimento) || '—');
        if (vencIso && atraso === 0) vencHtml += ' <span style="color:#b45309;font-weight:800">Vence hoje</span>';
        else if (atraso >= 30) vencHtml += ' <span style="color:#b91c1c;font-weight:800">30+ dias vencido</span>';
        else if (atraso > 0) vencHtml += ' <span style="color:#b45309;font-weight:800">Vencido</span>';
        var recAvulso = p.atendimentoId
            ? ''
            : '<button type="button" class="btn btn-ok" data-rec-b="' + p.id + '">Receber balcão</button>' +
              '<button type="button" class="btn btn-primary" data-rec-k="' + p.id + '">Receber banco</button>';
        tr.innerHTML =
            '<td>' + esc(p.cliente) + '</td>' +
            '<td>' + esc(descExibir) + '</td>' +
            '<td><strong>' + dataOsHtml + '</strong></td>' +
            '<td class="pd-venc-td">' +
            '<div class="pd-venc-linha"><span>' + vencHtml + '</span>' +
            '<button type="button" class="btn btn-secondary" data-pd-edit-venc="' + esc(p.id) + '">Editar</button></div>' +
            '<div class="pd-venc-edit" hidden>' +
            '<span class="muted">Dia combinado de pagamento</span>' +
            '<input type="date" data-pd-venc-input="' + esc(p.id) + '" value="' + esc(vencIso) + '">' +
            '<button type="button" class="btn btn-ok" data-pd-venc-salvar="' + esc(p.id) + '">Salvar data</button>' +
            '</div></td>' +
            '<td>' + moeda(p.valor) + '</td>' +
            '<td class="actions"><div class="cx-acoes-fh">' + acoesDoc + recAvulso +
            '<button type="button" class="btn btn-danger" data-ex="' + esc(p.id) + '">Excluir</button>' +
            '</div></td>';
        tb.appendChild(tr);
    });
    tb.querySelectorAll('[data-rec-b]').forEach(function (b) {
        b.addEventListener('click', function () { receberPendente(b.getAttribute('data-rec-b'), 'balcao'); });
    });
    tb.querySelectorAll('[data-rec-k]').forEach(function (b) {
        b.addEventListener('click', function () { receberPendente(b.getAttribute('data-rec-k'), 'banco'); });
    });
    tb.querySelectorAll('[data-pd-edit-venc]').forEach(function (b) {
        b.addEventListener('click', function () {
            var cell = b.closest('td');
            var box = cell ? cell.querySelector('.pd-venc-edit') : null;
            if (!box) return;
            box.hidden = !box.hidden;
            if (!box.hidden) {
                var inp = cell.querySelector('input[type="date"]');
                if (inp) inp.focus();
            }
        });
    });
    tb.querySelectorAll('[data-pd-venc-salvar]').forEach(function (b) {
        b.addEventListener('click', function () {
            var id = b.getAttribute('data-pd-venc-salvar');
            var cell = b.closest('td');
            var inp = cell ? cell.querySelector('[data-pd-venc-input]') : null;
            salvarVencimentoPendente(id, inp ? inp.value : '');
        });
    });
}

function salvarVencimentoPendente(id, ymd) {
    ymd = typeof dataISODia === 'function' ? dataISODia(ymd) : String(ymd || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) {
        toast('Informe o dia que o cliente combinou pagar.');
        return;
    }
    var db = carregar();
    var p = (db.pendentes || []).find(function (x) { return x && String(x.id) === String(id); });
    if (!p) {
        toast('Pendente não encontrada.');
        return;
    }
    p.vencimento = ymd;
    if (p.atendimentoId) {
        var a = (db.atendimentos || []).find(function (x) { return x && String(x.id) === String(p.atendimentoId); });
        if (a) {
            a.dataVencimento = ymd;
            a.atualizadoEm = new Date().toISOString();
        }
    }
    if (p.vendaId) {
        var o = (db.orcamentos || []).find(function (x) { return x && String(x.id) === String(p.vendaId); });
        if (o) {
            o.dataVencimento = ymd;
            o.atualizadoEm = new Date().toISOString();
        }
    }
    salvar(db);
    toast('Vencimento salvo. No Início o alerta usa essa data.');
    renderPendentes();
    if (typeof renderAlertaVencidos30 === 'function') renderAlertaVencidos30(typeof carregarMain === 'function' ? carregarMain() : db);
    if (typeof atualizarKPIs === 'function') atualizarKPIs(typeof carregarMain === 'function' ? carregarMain() : db);
}
window.salvarVencimentoPendente = salvarVencimentoPendente;

/* ---------- Relatório mensal + pastas (modelo FH Control) ---------- */
var MES_NOMES_CX = {
    '01': 'Janeiro', '02': 'Fevereiro', '03': 'Março', '04': 'Abril',
    '05': 'Maio', '06': 'Junho', '07': 'Julho', '08': 'Agosto',
    '09': 'Setembro', '10': 'Outubro', '11': 'Novembro', '12': 'Dezembro'
};
var REL_MES_TITULOS = {
    geral: 'RELATÓRIO MENSAL GERAL (BALCÃO + BANCO + CONTAS A RECEBER)',
    balcao: 'RELATÓRIO MENSAL — CAIXA / BALCÃO',
    banco: 'RELATÓRIO MENSAL — CAIXA BANCO (PIX / CARTÕES)',
    pendentes: 'RELATÓRIO MENSAL — CONTAS A RECEBER',
    despesas: 'RELATÓRIO MENSAL — DESPESAS / SAÍDAS'
};
var REL_MES_PREFIXO = {
    geral: 'Relatorio-Geral',
    balcao: 'Relatorio-Balcao',
    banco: 'Relatorio-Banco',
    pendentes: 'Relatorio-ContasReceber',
    despesas: 'Relatorio-Despesas'
};

function mesAnoDeIso(iso) {
    if (!iso) return '';
    var s = String(iso).trim();
    if (typeof dataLocalSaoPaulo === 'function' && (s.indexOf('T') >= 0 || /[zZ]|[+-]\d{2}:?\d{2}$/.test(s))) {
        s = dataLocalSaoPaulo(s) || s;
    }
    if (/^\d{4}-\d{2}/.test(s)) return s.slice(5, 7) + '/' + s.slice(0, 4);
    var limpa = s.split(/[\s,]/)[0];
    var p = limpa.split('/');
    if (p.length === 3) return p[1].padStart(2, '0') + '/' + p[2].slice(0, 4);
    return '';
}

function mesAnoAtualPadrao() {
    var hoje = (typeof hojeISO === 'function') ? hojeISO() : '';
    if (/^\d{4}-\d{2}/.test(hoje)) return hoje.slice(5, 7) + '/' + hoje.slice(0, 4);
    var d = new Date();
    return String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
}

function pastaMesLabel(mesAno) {
    var p = String(mesAno || '').split('/');
    if (p.length !== 2) return mesAno;
    return (MES_NOMES_CX[p[0]] || p[0]) + ' / ' + p[1];
}

function mesAnoParaYm(mesAno) {
    var p = String(mesAno || '').split('/');
    if (p.length !== 2) return '';
    return p[1] + '-' + p[0];
}

function ymParaMesAno(ym) {
    ym = String(ym || '');
    if (ym.length < 7) return '';
    return ym.slice(5, 7) + '/' + ym.slice(0, 4);
}

function ymAnteriorDe(ym) {
    var y = Number(String(ym).slice(0, 4));
    var m = Number(String(ym).slice(5, 7)) - 1;
    if (!y || isNaN(m)) return '';
    if (m < 1) {
        m = 12;
        y -= 1;
    }
    return y + '-' + String(m).padStart(2, '0');
}

function ultimoDiaYm(ym) {
    var y = Number(String(ym).slice(0, 4));
    var m = Number(String(ym).slice(5, 7));
    if (!y || !m) return String(ym) + '-31';
    var d = new Date(y, m, 0).getDate();
    return String(ym) + '-' + String(d).padStart(2, '0');
}

var _htmlPrintRelatorioAberto = '';

function fecharVisualizacaoRelatorio() {
    var overlay = document.getElementById('modalVerRelatorio');
    if (overlay) overlay.classList.remove('aberto');
}

function abrirVisualizacaoRelatorio(titulo, html) {
    _htmlPrintRelatorioAberto = html || '';
    var overlay = document.getElementById('modalVerRelatorio');
    var tit = document.getElementById('modalVerRelTitulo');
    var corpo = document.getElementById('modalVerRelCorpo');
    if (tit) tit.textContent = titulo || 'Relatório';
    if (corpo) corpo.innerHTML = html || '';
    if (overlay) overlay.classList.add('aberto');
    if (corpo) corpo.scrollTop = 0;
}

(function ligarModalVerRelatorio() {
    var overlay = document.getElementById('modalVerRelatorio');
    var btnF = document.getElementById('btnVerRelFechar');
    var btnI = document.getElementById('btnVerRelImprimir');
    if (btnF && !btnF._ligadoVerRel) {
        btnF._ligadoVerRel = true;
        btnF.addEventListener('click', fecharVisualizacaoRelatorio);
    }
    if (btnI && !btnI._ligadoVerRel) {
        btnI._ligadoVerRel = true;
        btnI.addEventListener('click', function () {
            if (_htmlPrintRelatorioAberto && typeof executarImpressaoHtml === 'function') {
                executarImpressaoHtml(_htmlPrintRelatorioAberto);
            }
        });
    }
    if (overlay && !overlay._ligadoVerRel) {
        overlay._ligadoVerRel = true;
        overlay.addEventListener('click', function (e) {
            if (e.target === overlay) fecharVisualizacaoRelatorio();
        });
    }
})();

function arquivoPastasMes(db) {
    if (!db.pastasMes || typeof db.pastasMes !== 'object' || Array.isArray(db.pastasMes)) {
        db.pastasMes = {};
    }
    return db.pastasMes;
}

function snapshotPastaMes(db, ym) {
    db = db || ((typeof carregarMain === 'function') ? carregarMain() : carregar());
    var mesAno = ymParaMesAno(ym);
    var ini = ym + '-01';
    var fim = ultimoDiaYm(ym);
    var of = { pecas: 0, ganho: 0, mao: 0, maoCasa: 0, comissao: 0, despesas: 0, resultado: 0 };
    if (typeof calcularRelatorioOficina === 'function') {
        of = calcularRelatorioOficina({ inicio: ini, fim: fim, label: mesAno });
    }
    var itens = coletarItensRelatorioMensal(db, 'geral', mesAno);
    var mont = montarHtmlSecoesRelatorioMes(itens, 'geral');
    var nAtend = (typeof contarAtendimentosNoMes === 'function')
        ? contarAtendimentosNoMes(db, ym).total
        : 0;
    return {
        ym: ym,
        mesAno: mesAno,
        nome: pastaMesLabel(mesAno),
        pecas: Number(of.pecas) || 0,
        ganho: Number(of.ganho) || 0,
        mao: Number(of.mao) || 0,
        maoCasa: Number(of.maoCasa) || 0,
        comissao: Number(of.comissao) || 0,
        despesas: Number(of.despesas) || 0,
        resultado: Number(of.resultado) || 0,
        totEntradas: Number(mont.totEntradas) || 0,
        totSaidas: Number(mont.totSaidas) || 0,
        totPendentes: Number(mont.totPendentes) || 0,
        saldo: Number(mont.saldo) || 0,
        nAtend: nAtend,
        geradoEm: new Date().toISOString()
    };
}

function pastaMesTemMovimento(snap) {
    if (!snap) return false;
    return !!(snap.pecas || snap.ganho || snap.mao || snap.totEntradas ||
        snap.totSaidas || snap.totPendentes || snap.nAtend);
}

function garantirPastasMesEncerrados() {
    var db = (typeof carregarMain === 'function') ? carregarMain() : carregar();
    var arq = arquivoPastasMes(db);
    var atual = (typeof hojeISO === 'function' ? hojeISO() : new Date().toISOString().slice(0, 10)).slice(0, 7);
    var yms = {};
    var prev = ymAnteriorDe(atual);
    if (prev) yms[prev] = true;
    Object.keys(arq).forEach(function (k) {
        if (k) yms[k] = true;
    });
    try {
        var arvore = montarArvoreCaixaDados(db);
        Object.keys(arvore).forEach(function (ano) {
            Object.keys(arvore[ano] || {}).forEach(function (mesNome) {
                var ma = arvore[ano][mesNome] && arvore[ano][mesNome].mesAno;
                var ym = mesAnoParaYm(ma);
                if (ym) yms[ym] = true;
            });
        });
    } catch (eArv) { /* ok */ }
    (db.fechamentosCaixa || []).forEach(function (f) {
        var ym = String((f && (f.data || f.criadoEm)) || '').slice(0, 7);
        if (/^\d{4}-\d{2}$/.test(ym)) yms[ym] = true;
    });
    Object.keys(db.contagemAtendimentosMes || {}).forEach(function (ym) {
        if (/^\d{4}-\d{2}$/.test(ym)) yms[ym] = true;
    });
    var mudou = false;
    Object.keys(yms).forEach(function (ym) {
        if (!/^\d{4}-\d{2}$/.test(ym) || ym >= atual) return;
        var snap = snapshotPastaMes(db, ym);
        if (!pastaMesTemMovimento(snap) && !arq[ym]) return;
        var old = arq[ym];
        if (old) {
            snap.geradoEm = old.geradoEm || snap.geradoEm;
            if (old.pecas === snap.pecas && old.ganho === snap.ganho && old.mao === snap.mao &&
                old.maoCasa === snap.maoCasa && old.totEntradas === snap.totEntradas &&
                old.totSaidas === snap.totSaidas && old.totPendentes === snap.totPendentes &&
                old.nAtend === snap.nAtend && old.resultado === snap.resultado) {
                return;
            }
        }
        arq[ym] = snap;
        mudou = true;
    });
    if (mudou) {
        db.pastasMes = arq;
        if (typeof salvarMain === 'function') salvarMain(db);
        else salvar(db);
    }
    return arq;
}

function renderPastasMesEncerrados() {
    var box = document.getElementById('relCxPastasMes');
    if (!box) return;
    var db = (typeof carregarMain === 'function') ? carregarMain() : carregar();
    var arq = arquivoPastasMes(db);
    var keys = Object.keys(arq).sort().reverse();
    if (!keys.length) {
        box.innerHTML = '<p class="muted">Quando o mês acabar, a pasta aparece aqui sozinha (mão de obra, ganho em peças, entradas e saídas).</p>';
        return;
    }
    function item(label, val) {
        return '<div class="pm-item"><span>' + esc(label) + '</span><b>' + moeda(val) + '</b></div>';
    }
    box.innerHTML = keys.map(function (ym) {
        var p = arq[ym] || {};
        return '<div class="pasta-mes-enc">' +
            '<h3>📂 ' + esc(p.nome || pastaMesLabel(p.mesAno || ymParaMesAno(ym))) + '</h3>' +
            '<div class="pm-grid">' +
            item('Mão de obra', p.mao) +
            item('Ganho em peças', p.ganho) +
            item('Peças (venda)', p.pecas) +
            item('Entradas', p.totEntradas) +
            item('Saídas', p.totSaidas) +
            item('Pendentes', p.totPendentes) +
            item('Resultado da casa', p.resultado) +
            '<div class="pm-item"><span>Atendimentos pagos</span><b>' + (Number(p.nAtend) || 0) + '</b></div>' +
            '</div>' +
            '<div class="acoes-relatorio-mes">' +
            '<button type="button" class="btn btn-secondary" data-ver-pasta-mes="' + esc(ym) + '">👁️ Ver</button>' +
            '<button type="button" class="btn btn-pdf" data-imp-pasta-mes="' + esc(ym) + '">🖨️ Imprimir</button>' +
            '</div></div>';
    }).join('');
    box.querySelectorAll('[data-ver-pasta-mes]').forEach(function (b) {
        b.addEventListener('click', function () {
            var ym = b.getAttribute('data-ver-pasta-mes');
            var pasta = arq[ym] || {};
            gerarRelatorioMensalPDF('geral', pasta.mesAno || ymParaMesAno(ym), 'ver');
        });
    });
    box.querySelectorAll('[data-imp-pasta-mes]').forEach(function (b) {
        b.addEventListener('click', function () {
            var ym = b.getAttribute('data-imp-pasta-mes');
            var pasta = arq[ym] || {};
            gerarRelatorioMensalPDF('geral', pasta.mesAno || ymParaMesAno(ym), 'print');
        });
    });
}

function coletarItensRelatorioMensal(db, filtro, mesAno) {
    filtro = filtro || 'geral';
    mesAno = String(mesAno || '').trim();
    var itens = [];

    function pushLanc(x, canal) {
        if (!x) return;
        if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(x)) return;
        if (x.tipo === 'fechamento' || x.origemFechamento) return;
        var ma = mesAnoDeIso(dataLancISO(x));
        if (ma !== mesAno) return;
        var desc = x.descricao || '';
        if (x.atendimentoId && x.osResumo) {
            desc = '[OS ' + (x.osResumo.placa || '') + '] ' + desc;
        } else if (x.vendaId || x.origemVenda) {
            desc = '[VENDA' + (x.numDoc ? ' ' + x.numDoc : '') + '] ' + desc;
        }
        itens.push({
            data: fmtDataLancamento(x),
            doc: x.atendimentoId ? 'OS' : ((x.vendaId || x.origemVenda || x.orcamentoId) ? 'VENDA' : (canal === 'banco' ? 'BANCO' : 'CX')),
            tipo: x.tipo === 'saida' ? 'SAÍDA' : 'ENTRADA',
            descricao: desc,
            forma: x.forma || '—',
            valor: Number(x.valor) || 0,
            natureza: x.tipo === 'saida' ? 'SAIDA' : 'ENTRADA',
            canal: canal
        });
    }

    (db.caixa || []).forEach(function (x) { pushLanc(x, 'balcao'); });
    (db.caixaBanco || []).forEach(function (x) { pushLanc(x, 'banco'); });

    (db.pendentes || []).forEach(function (p) {
        if (typeof pendenteContaNoTotal === 'function' ? !pendenteContaNoTotal(p) : (!p || p.status === 'pago')) return;
        var ref = dataServicoPendenteISO(p, db) || p.criadoEm || p.vencimento;
        var ma = mesAnoDeIso(ref);
        if (!ma && p.vencimento) {
            var v = String(p.vencimento);
            if (/^\d{4}-\d{2}/.test(v)) ma = v.slice(5, 7) + '/' + v.slice(0, 4);
        }
        if (ma !== mesAno) return;
        itens.push({
            data: fmtData(ref) || (p.vencimento || '—'),
            doc: 'PEND',
            tipo: 'A RECEBER',
            descricao: (p.cliente ? p.cliente + ' — ' : '') + (p.descricao || ''),
            forma: p.vencimento ? ('Venc. ' + fmtData(p.vencimento)) : '—',
            valor: Number(p.valor) || 0,
            natureza: 'PENDENTE',
            canal: 'pendente'
        });
    });

    itens = itens.filter(function (it) {
        if (filtro === 'pendentes') return it.natureza === 'PENDENTE';
        if (filtro === 'balcao') return it.canal === 'balcao' && it.natureza !== 'PENDENTE';
        if (filtro === 'banco') return it.canal === 'banco' && it.natureza !== 'PENDENTE';
        if (filtro === 'despesas') return it.natureza === 'SAIDA';
        return true;
    });

    itens.sort(function (a, b) {
        var da = String(a.data).split('/').reverse().join('');
        var db2 = String(b.data).split('/').reverse().join('');
        return da.localeCompare(db2);
    });
    return itens;
}

function montarHtmlSecoesRelatorioMes(itens, filtro, totaisFixos) {
    var totE = 0, totS = 0, totP = 0;
    var linE = '', linS = '', linP = '';
    itens.forEach(function (item) {
        var linha =
            '<tr>' +
            '<td style="padding:6px;border-bottom:1px solid #ddd;width:70px">' + esc(item.data) + '</td>' +
            '<td style="padding:6px;border-bottom:1px solid #ddd;width:60px">' + esc(item.doc) + '</td>' +
            '<td style="padding:6px;border-bottom:1px solid #ddd;font-size:9px;width:80px">' + esc(item.tipo) + '</td>' +
            '<td style="padding:6px;border-bottom:1px solid #ddd">' + esc(item.descricao) +
            '<br><small style="color:#777">' + esc(item.forma) + '</small></td>';
        if (item.natureza === 'PENDENTE') {
            totP += item.valor;
            linP += linha + '<td style="padding:6px;border-bottom:1px solid #ddd;color:#d35400;font-weight:bold;text-align:right">' +
                moeda(item.valor) + '</td></tr>';
        } else if (item.natureza === 'ENTRADA') {
            totE += item.valor;
            linE += linha + '<td style="padding:6px;border-bottom:1px solid #ddd;color:#27ae60;font-weight:bold;text-align:right">+ ' +
                moeda(item.valor) + '</td></tr>';
        } else {
            totS += item.valor;
            linS += linha + '<td style="padding:6px;border-bottom:1px solid #ddd;color:#e74c3c;font-weight:bold;text-align:right">- ' +
                moeda(item.valor) + '</td></tr>';
        }
    });
    if (!linE) linE = '<tr><td colspan="5" style="padding:10px;text-align:center;color:#777">Nenhuma entrada neste período.</td></tr>';
    if (!linS) linS = '<tr><td colspan="5" style="padding:10px;text-align:center;color:#777">Nenhuma saída neste período.</td></tr>';
    if (!linP) linP = '<tr><td colspan="5" style="padding:10px;text-align:center;color:#777">Nenhum pendente neste período.</td></tr>';

    var abertura = 0;
    var saldoMes = totE - totS;
    if (totaisFixos) {
        totE = Number(totaisFixos.entradas) || 0;
        totS = Number(totaisFixos.saidas) || 0;
        if (totaisFixos.pendentes != null) totP = Number(totaisFixos.pendentes) || 0;
        abertura = Number(totaisFixos.inicial) || 0;
        saldoMes = totaisFixos.saldo != null ? Number(totaisFixos.saldo) : (abertura + totE - totS);
    }
    var resumo;
    if (filtro === 'pendentes') {
        resumo =
            '<div class="resumo"><div class="resumo-box" style="color:#f39c12">TOTAL A RECEBER<b>' + moeda(totP) + '</b></div></div>';
    } else if (filtro === 'despesas' || filtro === 'saidas') {
        resumo =
            '<div class="resumo"><div class="resumo-box" style="color:#e74c3c">TOTAL DESPESAS / SAÍDAS<b>' + moeda(totS) + '</b></div></div>';
    } else {
        resumo =
            '<div class="resumo">' +
            '<div class="resumo-box" style="color:#27ae60">RECEBIMENTOS / ENTRADAS<b>' + moeda(totE) + '</b></div>' +
            '<div class="resumo-box" style="color:#e74c3c">PAGAMENTOS / SAÍDAS<b>' + moeda(totS) + '</b></div>' +
            '<div class="resumo-box" style="color:#2980b9">SALDO LÍQUIDO DO MÊS<b>' + moeda(saldoMes) + '</b></div>' +
            '</div>';
    }

    var secE =
        '<div class="section-title entrada"><span>ENTRADAS (RECEBIMENTOS)</span><span>TOTAL: ' + moeda(totE) + '</span></div>' +
        '<table><thead><tr><th>Data</th><th>Doc</th><th>Tipo</th><th>Descrição / Forma</th><th style="text-align:right">Valor</th></tr></thead>' +
        '<tbody>' + linE + '</tbody></table>';
    var secS =
        '<div class="section-title saida"><span>SAÍDAS E DESPESAS</span><span>TOTAL: ' + moeda(totS) + '</span></div>' +
        '<table><thead><tr><th>Data</th><th>Doc</th><th>Tipo</th><th>Descrição / Motivo</th><th style="text-align:right">Valor</th></tr></thead>' +
        '<tbody>' + linS + '</tbody></table>';
    var secP =
        '<div class="section-title pendente"><span>CONTAS A RECEBER</span><span>TOTAL: ' + moeda(totP) + '</span></div>' +
        '<table><thead><tr><th>Data</th><th>Doc</th><th>Tipo</th><th>Cliente / Vencimento</th><th style="text-align:right">Valor</th></tr></thead>' +
        '<tbody>' + linP + '</tbody></table>';

    var secoes;
    if (filtro === 'pendentes') secoes = secP;
    else if (filtro === 'entradas') secoes = secE;
    else if (filtro === 'saidas' || filtro === 'despesas') secoes = secS;
    else if (filtro === 'geral') secoes = secE + secS + secP;
    else secoes = secE + secS;

    return {
        html: resumo + secoes,
        totEntradas: totE,
        totSaidas: totS,
        totPendentes: totP,
        saldo: saldoMes
    };
}

function htmlBlocoOficinaMes(of, nAtend) {
    of = of || {};
    return '<div class="resumo">' +
        '<div class="resumo-box" style="color:#2980b9">MÃO DE OBRA<b>' + moeda(of.mao) + '</b></div>' +
        '<div class="resumo-box" style="color:#16a085">GANHO EM PEÇAS<b>' + moeda(of.ganho) + '</b></div>' +
        '<div class="resumo-box" style="color:#34495e">PEÇAS (VENDA)<b>' + moeda(of.pecas) + '</b></div>' +
        '<div class="resumo-box" style="color:#8e44ad">MO DA CASA<b>' + moeda(of.maoCasa) + '</b></div>' +
        '<div class="resumo-box" style="color:#c0392b">COMISSÃO<b>' + moeda(of.comissao) + '</b></div>' +
        '<div class="resumo-box" style="color:#e74c3c">DESPESAS OFICINA<b>' + moeda(of.despesas) + '</b></div>' +
        '<div class="resumo-box" style="color:#1e3a5f">RESULTADO DA CASA<b>' + moeda(of.resultado) + '</b></div>' +
        '<div class="resumo-box" style="color:#1e3a5f">ATENDIMENTOS PAGOS<b>' + (Number(nAtend) || 0) + '</b></div>' +
        '</div>';
}

function htmlTabelaLinhasOficinaMes(linhas) {
    linhas = linhas || [];
    if (!linhas.length) {
        return '<p style="text-align:center;color:#777;padding:8px">Nenhuma OS/venda paga neste período.</p>';
    }
    var html = '<table><thead><tr><th>Data</th><th>Doc</th><th>Cliente</th><th style="text-align:right">Peças</th>' +
        '<th style="text-align:right">Mão de obra</th><th style="text-align:right">Ganho peças</th>' +
        '<th style="text-align:right">Total cobrado</th></tr></thead><tbody>';
    var totP = 0, totM = 0, totG = 0, totT = 0;
    linhas.forEach(function (l) {
        var pecas = Number(l.pecas) || 0;
        var mao = Number(l.mao) || 0;
        var ganho = Number(l.ganho) || 0;
        var tot = Number(l.total) || (pecas + mao);
        totP += pecas;
        totM += mao;
        totG += ganho;
        totT += tot;
        var doc = l.origem === 'VENDA'
            ? ('Venda' + (l.numero != null && l.numero !== '' ? ' Nº ' + l.numero : ''))
            : ('OS' + (l.placa ? ' ' + String(l.placa).toUpperCase() : ''));
        html += '<tr><td>' + esc(fmtData(l.data) || l.data || '—') + '</td><td>' + esc(doc) +
            '</td><td>' + esc(l.cliente || '—') +
            '</td><td style="text-align:right">' + moeda(pecas) +
            '</td><td style="text-align:right">' + moeda(mao) +
            '</td><td style="text-align:right">' + moeda(ganho) +
            '</td><td style="text-align:right">' + moeda(tot) + '</td></tr>';
    });
    html += '</tbody><tfoot><tr><td colspan="3"><strong>TOTAL OFICINA</strong></td>' +
        '<td style="text-align:right"><strong>' + moeda(totP) + '</strong></td>' +
        '<td style="text-align:right"><strong>' + moeda(totM) + '</strong></td>' +
        '<td style="text-align:right"><strong>' + moeda(totG) + '</strong></td>' +
        '<td style="text-align:right"><strong>' + moeda(totT) + '</strong></td></tr></tfoot></table>';
    return html;
}

function montarHtmlRelatorioMensal(filtro, mesAnoFixo) {
    filtro = filtro || 'geral';
    var mesAno = mesAnoFixo || prompt('Digite o mês e ano do relatório (Ex: 07/2026):', mesAnoAtualPadrao());
    if (!mesAno) return null;
    mesAno = String(mesAno).trim();
    if (!/^\d{2}\/\d{4}$/.test(mesAno)) {
        alert('Use o formato MM/AAAA (Ex: 07/2026).');
        return null;
    }
    var db = (typeof carregarMain === 'function') ? carregarMain() : carregar();
    var emp = getEmpresa(db);
    var ymRel = mesAno.slice(3) + '-' + mesAno.slice(0, 2);
    var ini = ymRel + '-01';
    var fim = ultimoDiaYm(ymRel);
    var of = { pecas: 0, ganho: 0, mao: 0, maoCasa: 0, comissao: 0, despesas: 0, resultado: 0 };
    if (typeof calcularRelatorioOficina === 'function') {
        of = calcularRelatorioOficina({ inicio: ini, fim: fim, label: mesAno });
    }
    var nAtend = 0;
    if (typeof contarAtendimentosNoMes === 'function') {
        nAtend = contarAtendimentosNoMes(db, ymRel).total;
    }
    var itens = coletarItensRelatorioMensal(db, filtro, mesAno);
    var temOficina = (Number(of.pecas) || 0) || (Number(of.mao) || 0) || (Number(of.ganho) || 0) || nAtend;
    if (!itens.length && !temOficina) {
        alert('Nenhum registro encontrado para o período: ' + mesAno);
        return null;
    }
    var totMesRel = (typeof totaisCaixaUnico === 'function')
        ? totaisCaixaUnico(db, { modo: 'periodo', inicio: ini, fim: fim, incluirAbertura: true })
        : null;
    var montado = montarHtmlSecoesRelatorioMes(itens, filtro, totMesRel ? {
        entradas: totMesRel.entradas,
        saidas: totMesRel.saidas,
        inicial: totMesRel.inicial,
        saldo: totMesRel.saldo,
        pendentes: (typeof totalContasReceber === 'function') ? totalContasReceber(db).total : null
    } : null);
    var titulo = REL_MES_TITULOS[filtro] || REL_MES_TITULOS.geral;
    var blocoTopo = (filtro === 'geral')
        ? htmlBlocoOficinaMes(of, nAtend)
        : ('<div class="resumo"><div class="resumo-box" style="color:#1e3a5f">ATENDIMENTOS PAGOS NO MÊS (OS + VENDA)<b>' +
            nAtend + '</b></div></div>');
    var blocoLinhas = (filtro === 'geral')
        ? ('<div class="section-title entrada"><span>DISCRIMINAÇÃO DA OFICINA (OS E VENDAS PAGAS)</span></div>' +
            htmlTabelaLinhasOficinaMes(of.linhas || []))
        : '';
    var html =
        '<div class="nota-espelho relatorio-mensal-print">' +
        htmlCabecalhoNotaEmpresa(emp,
            '<div class="nota-sub nota-titulo-espelho">' + esc(titulo) + '</div>' +
            '<div class="nota-sub">Competência: ' + esc(mesAno) + ' · ' + esc(pastaMesLabel(mesAno)) + '</div>'
        ) +
        '<style>' +
        '.relatorio-mensal-print .resumo{display:flex;justify-content:space-around;flex-wrap:wrap;gap:10px;background:#f4f4f4;padding:12px;border:1px solid #ccc;margin:12px 0}' +
        '.relatorio-mensal-print .resumo-box{text-align:center;font-size:11px}' +
        '.relatorio-mensal-print .resumo-box b{display:block;font-size:14px;margin-top:4px}' +
        '.relatorio-mensal-print .section-title{padding:8px 10px;font-size:11px;font-weight:bold;margin-top:18px;text-transform:uppercase;border-radius:4px 4px 0 0;display:flex;justify-content:space-between;color:#fff}' +
        '.relatorio-mensal-print .section-title.entrada{background:#27ae60}' +
        '.relatorio-mensal-print .section-title.saida{background:#e74c3c}' +
        '.relatorio-mensal-print .section-title.pendente{background:#f39c12}' +
        '.relatorio-mensal-print table{width:100%;border-collapse:collapse;margin-bottom:8px;font-size:11px}' +
        '.relatorio-mensal-print th{background:#ecf0f1;color:#111;padding:8px;text-align:left;font-size:10px;border-bottom:2px solid #bdc3c7}' +
        '</style>' +
        blocoTopo +
        blocoLinhas +
        montado.html +
        '<div style="text-align:center;margin-top:24px;font-size:9px;color:#777">' +
        'Documento gerado pelo Joninha Suspensões em ' + esc(new Date().toLocaleString('pt-BR')) +
        '</div></div>';
    return { html: html, titulo: titulo, mesAno: mesAno };
}

function gerarRelatorioMensalPDF(filtro, mesAnoFixo, modo) {
    var doc = montarHtmlRelatorioMensal(filtro, mesAnoFixo);
    if (!doc) return;
    if (modo === 'ver') {
        abrirVisualizacaoRelatorio(doc.titulo + ' · ' + doc.mesAno, doc.html);
        return;
    }
    if (typeof executarImpressaoHtml === 'function') executarImpressaoHtml(doc.html);
}

function montarArvoreCaixaDados(db) {
    var arvore = {};
    function addDoc(iso, item) {
        var ma = mesAnoDeIso(iso);
        if (!ma) return;
        var p = ma.split('/');
        var ano = p[1];
        var mesNum = p[0];
        var mesNome = MES_NOMES_CX[mesNum] || mesNum;
        if (!arvore[ano]) arvore[ano] = {};
        if (!arvore[ano][mesNome]) {
            arvore[ano][mesNome] = { mesNum: mesNum, mesAno: ma, entradas: [], saidas: [], pendentes: [] };
        }
        var bucket = arvore[ano][mesNome];
        if (item.natureza === 'ENTRADA') bucket.entradas.push(item);
        else if (item.natureza === 'SAIDA') bucket.saidas.push(item);
        else bucket.pendentes.push(item);
    }

    (db.caixa || []).forEach(function (x) {
        if (!x || x.tipo === 'fechamento' || x.origemFechamento) return;
        if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(x)) return;
        addDoc(dataLancISO(x), {
            data: fmtDataLancamento(x),
            descricao: x.descricao || '—',
            forma: x.forma || '—',
            valor: Number(x.valor) || 0,
            natureza: x.tipo === 'saida' ? 'SAIDA' : 'ENTRADA',
            origem: 'Balcão'
        });
    });
    (db.caixaBanco || []).forEach(function (x) {
        if (!x) return;
        if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(x)) return;
        addDoc(dataLancISO(x), {
            data: fmtDataLancamento(x),
            descricao: x.descricao || '—',
            forma: x.forma || '—',
            valor: Number(x.valor) || 0,
            natureza: x.tipo === 'saida' ? 'SAIDA' : 'ENTRADA',
            origem: 'Banco'
        });
    });
    (db.pendentes || []).forEach(function (p) {
        if (typeof pendenteContaNoTotal === 'function' ? !pendenteContaNoTotal(p) : (!p || p.status === 'pago')) return;
        var ref = dataServicoPendenteISO(p, db) || p.criadoEm || p.vencimento;
        addDoc(ref, {
            data: fmtData(ref),
            descricao: (p.cliente ? p.cliente + ' — ' : '') + (p.descricao || '—'),
            forma: p.vencimento ? ('Venc. ' + fmtData(p.vencimento)) : '—',
            valor: Number(p.valor) || 0,
            natureza: 'PENDENTE',
            origem: 'Pendente'
        });
    });
    return arvore;
}

function htmlItensPastaCx(lista, classeValor) {
    if (!lista || !lista.length) {
        return '<div class="muted" style="padding:6px 0">Nenhum lançamento nesta pasta.</div>';
    }
    return lista.map(function (it) {
        return '<div class="pasta-cx-item">' +
            '<span><strong>[' + esc(it.origem || '') + ']</strong> ' + esc(it.data) + ' · ' + esc(it.descricao) +
            ' <small class="muted">(' + esc(it.forma) + ')</small></span>' +
            '<span class="' + classeValor + '">' + moeda(it.valor) + '</span></div>';
    }).join('');
}

function togglePastaCaixa(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.style.display = (el.style.display === 'none' || el.style.display === '') ? 'block' : 'none';
}
window.togglePastaCaixa = togglePastaCaixa;

function expandirPastaCaixa(elId, tipo) {
    var raiz = document.getElementById(elId);
    if (!raiz) return false;
    raiz.querySelectorAll('.pasta-cx-tipo').forEach(function (n) {
        n.classList.remove('pasta-cx-destaque');
    });
    var anoBox = raiz.querySelector('[data-pasta-nivel="ano"]');
    if (!anoBox) {
        raiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return false;
    }
    anoBox.style.display = 'block';
    var mesBox = anoBox.querySelector('[data-pasta-nivel="mes"]');
    if (mesBox) mesBox.style.display = 'block';
    var alvoTipo = tipo === 'saidas' ? 'saidas' : tipo;
    var host = mesBox || anoBox;
    var conteudo = host.querySelector('[data-pasta-tipo="' + alvoTipo + '"]');
    if (!conteudo && alvoTipo === 'saidas') {
        conteudo = host.querySelector('[data-pasta-tipo="despesas"]');
    }
    if (conteudo) {
        conteudo.style.display = 'block';
        var btn = conteudo.previousElementSibling;
        if (btn && btn.classList.contains('pasta-cx-tipo')) btn.classList.add('pasta-cx-destaque');
        setTimeout(function () {
            (btn || conteudo).scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 60);
        return true;
    }
    raiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return false;
}
window.expandirPastaCaixa = expandirPastaCaixa;

function irParaPastaInicio(tipo) {
    var mapa = {
        entradas: { panel: 'painelCaixa', elId: 'arvorePastasBalcao', tipo: 'entradas' },
        saidas: { panel: 'painelCaixa', elId: 'arvorePastasBalcao', tipo: 'saidas' },
        pendentes: { panel: 'painelPendentes', elId: 'arvorePastasPendentes', tipo: 'pendentes' }
    };
    var dest = mapa[tipo];
    if (!dest) return;
    abrirPainel(dest.panel);
    setTimeout(function () {
        expandirPastaCaixa(dest.elId, dest.tipo);
    }, 180);
}
window.irParaPastaInicio = irParaPastaInicio;

function destacarAtalhoCaixa(el) {
    if (!el) return;
    el.classList.add('cx-atalho-foco');
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(function () { el.classList.remove('cx-atalho-foco'); }, 1800);
}

function abrirRelatorioOficinaDia(focoId) {
    var rof = document.getElementById('rofPeriodo');
    if (rof) rof.value = 'dia';
    abrirPainel('painelRelatorioOficina');
    if (typeof renderRelatorioOficina === 'function') renderRelatorioOficina();
    setTimeout(function () {
        var alvo = focoId ? document.getElementById(focoId) : null;
        destacarAtalhoCaixa(alvo ? (alvo.closest('.card') || alvo) : document.getElementById('rofConteudo'));
    }, 220);
}

function irParaAtalhoCaixa(acao, origem) {
    origem = origem || 'balcao';
    var pastaId = origem === 'banco' ? 'arvorePastasBanco' : 'arvorePastasBalcao';

    if (acao === 'inicial') {
        if (origem === 'banco') {
            var btnBk = document.getElementById('btnBkInicial');
            if (btnBk) btnBk.click();
        } else {
            editarCaixaInicial();
        }
        return;
    }
    if (acao === 'entradas') {
        if (typeof abrirRelatorioServicos === 'function') {
            abrirRelatorioServicos('entradas');
        } else {
            expandirPastaCaixa(pastaId, acao);
        }
        return;
    }
    if (acao === 'saidas') {
        expandirPastaCaixa(pastaId, acao);
        return;
    }
    if (acao === 'balanco') {
        destacarAtalhoCaixa(document.querySelector('#painelCaixa .resumo-caixa-hoje'));
        return;
    }
    if (acao === 'saldo') {
        var movBk = document.getElementById('tabelaBanco');
        destacarAtalhoCaixa(movBk ? (movBk.closest('.box') || movBk) : document.getElementById('arvorePastasBanco'));
        return;
    }
    if (acao === 'oficina-pecas' || acao === 'oficina-ganho' || acao === 'oficina-mao' || acao === 'oficina-os') {
        if (typeof abrirRelatorioServicos === 'function') {
            abrirRelatorioServicos('oficina');
            return;
        }
    }
    if (acao === 'oficina-pecas') {
        abrirRelatorioOficinaDia('rofPecasBruto');
        return;
    }
    if (acao === 'oficina-ganho') {
        abrirRelatorioOficinaDia('rofPecasLucro');
        return;
    }
    if (acao === 'oficina-mao') {
        abrirRelatorioOficinaDia('rofMaoBruta');
        return;
    }
    if (acao === 'oficina-os') {
        expandirPastaCaixa('arvorePastasBalcao', 'entradas');
        setTimeout(function () {
            var tb = document.getElementById('tabelaCaixa');
            destacarAtalhoCaixa(tb ? tb.closest('.table-wrap') : null);
        }, 280);
        return;
    }
    if (acao === 'rel-geral') {
        expandirPastaCaixa('arvorePastasCaixa', 'entradas');
    }
}
window.irParaAtalhoCaixa = irParaAtalhoCaixa;

document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-cx-atalho]');
    if (!btn) return;
    irParaAtalhoCaixa(btn.getAttribute('data-cx-atalho'), btn.getAttribute('data-cx-origem') || 'balcao');
});

function filtrarItensArvoreCaixa(lista, filtro) {
    if (!lista) return [];
    if (filtro === 'balcao') return lista.filter(function (x) { return x.origem === 'Balcão'; });
    if (filtro === 'banco') return lista.filter(function (x) { return x.origem === 'Banco'; });
    if (filtro === 'pendentes') return lista.filter(function (x) { return x.origem === 'Pendente'; });
    return lista.slice();
}

function gerarArvorePastasCaixa(opts) {
    opts = opts || {};
    var elId = opts.elId || 'arvorePastasCaixa';
    var filtro = opts.filtro || 'geral';
    var idPrefix = opts.idPrefix || 'pasta_cx';
    var el = document.getElementById(elId);
    if (!el) return;
    var db = carregar();
    var arvoreFull = montarArvoreCaixaDados(db);
    var arvore = {};
    Object.keys(arvoreFull).forEach(function (ano) {
        Object.keys(arvoreFull[ano]).forEach(function (mesNome) {
            var b = arvoreFull[ano][mesNome];
            var entradas = filtrarItensArvoreCaixa(b.entradas, filtro);
            var saidas = filtrarItensArvoreCaixa(b.saidas, filtro);
            var pendentes = filtrarItensArvoreCaixa(b.pendentes, filtro);
            if (filtro === 'pendentes') {
                entradas = [];
                saidas = [];
            } else if (filtro === 'despesas') {
                entradas = [];
                pendentes = [];
                saidas = (b.saidas || []).slice();
            } else if (filtro === 'balcao' || filtro === 'banco') {
                pendentes = [];
            }
            if (!entradas.length && !saidas.length && !pendentes.length) return;
            if (!arvore[ano]) arvore[ano] = {};
            arvore[ano][mesNome] = {
                mesNum: b.mesNum,
                mesAno: b.mesAno,
                entradas: entradas,
                saidas: saidas,
                pendentes: pendentes
            };
        });
    });
    var anos = Object.keys(arvore).sort().reverse();
    if (!anos.length) {
        el.innerHTML = '<div class="muted" style="padding:10px;text-align:center">' +
            (filtro === 'despesas'
                ? 'Ainda não há despesas lançadas para montar as pastas do mês.'
                : 'Ainda não há lançamentos para montar as pastas do mês.') +
            '</div>';
        return;
    }
    var html = '';
    var idc = 0;
    anos.forEach(function (ano) {
        idc++;
        var idAno = idPrefix + '_ano_' + idc;
        html += '<div class="pasta-cx-ano" onclick="togglePastaCaixa(\'' + idAno + '\')">📁 Ano: ' + esc(ano) + '</div>';
        html += '<div id="' + idAno + '" data-pasta-nivel="ano" style="display:none">';
        Object.keys(arvore[ano]).forEach(function (mesNome) {
            var bucket = arvore[ano][mesNome];
            idc++;
            var idMes = idPrefix + '_mes_' + idc;
            var totE = bucket.entradas.reduce(function (s, x) { return s + x.valor; }, 0);
            var totS = bucket.saidas.reduce(function (s, x) { return s + x.valor; }, 0);
            var totP = bucket.pendentes.reduce(function (s, x) { return s + x.valor; }, 0);
            var resumoMes = filtro === 'pendentes'
                ? ('a receber ' + moeda(totP))
                : (filtro === 'despesas'
                    ? ('despesas ' + moeda(totS))
                    : ('saldo ' + moeda(totE - totS)));
            var ymBucket = mesAnoParaYm(bucket.mesAno);
            var atualYm = (typeof hojeISO === 'function' ? hojeISO() : '').slice(0, 7);
            var tagEnc = (ymBucket && atualYm && ymBucket < atualYm) ? ' · 📁 encerrado' : '';
            var pastaSnap = (typeof arquivoPastasMes === 'function' && db)
                ? (arquivoPastasMes(db)[ymBucket] || null)
                : null;
            html += '<div class="pasta-cx-mes" onclick="togglePastaCaixa(\'' + idMes + '\')">📂 Mês: ' +
                esc(mesNome) + ' <small style="font-weight:500;opacity:.85">(' + esc(bucket.mesAno) +
                ' · ' + resumoMes + tagEnc + ')</small></div>';
            html += '<div class="pasta-cx-mes-acoes">' +
                '<button type="button" class="btn btn-secondary" style="padding:6px 10px;font-size:12px" data-rel-mes-fixo="' +
                esc(bucket.mesAno) + '" data-rel-mes-ver="' + esc(filtro) + '">👁️ Ver</button>' +
                '<button type="button" class="btn btn-pdf" style="padding:6px 10px;font-size:12px" data-rel-mes-fixo="' +
                esc(bucket.mesAno) + '" data-rel-mes="' + esc(filtro) + '">🖨️ Imprimir</button>' +
                '<button type="button" class="btn btn-secondary" style="padding:6px 10px;font-size:12px" data-arquivar-mes="' +
                esc(bucket.mesAno) + '" data-arquivar-filtro="' + esc(filtro) + '">📂 Arquivar no PC</button></div>';
            if (filtro === 'geral' && pastaSnap) {
                html += '<div class="pasta-cx-tipo" style="cursor:default">📊 Oficina · MO ' +
                    moeda(pastaSnap.mao) + ' · ganho peças ' + moeda(pastaSnap.ganho) +
                    ' · entradas ' + moeda(pastaSnap.totEntradas) +
                    ' · saídas ' + moeda(pastaSnap.totSaidas) + '</div>';
            }
            html += '<div id="' + idMes + '" data-pasta-nivel="mes" style="display:none">';

            if (filtro === 'despesas') {
                idc++;
                var idS = idPrefix + '_s_' + idc;
                html += '<div class="pasta-cx-tipo" data-pasta-tipo-btn="despesas" onclick="togglePastaCaixa(\'' + idS + '\')">🔻 Despesas (' +
                    bucket.saidas.length + ' · ' + moeda(totS) + ')</div>';
                html += '<div id="' + idS + '" class="pasta-cx-conteudo" data-pasta-tipo="despesas" style="display:none">' +
                    htmlItensPastaCx(bucket.saidas, 'val-sai') + '</div>';
            } else if (filtro !== 'pendentes') {
                idc++;
                var idE = idPrefix + '_e_' + idc;
                html += '<div class="pasta-cx-tipo" data-pasta-tipo-btn="entradas" onclick="togglePastaCaixa(\'' + idE + '\')">✅ Entradas (' +
                    bucket.entradas.length + ' · ' + moeda(totE) + ')</div>';
                html += '<div id="' + idE + '" class="pasta-cx-conteudo" data-pasta-tipo="entradas" style="display:none">' +
                    htmlItensPastaCx(bucket.entradas, 'val-ent') + '</div>';

                idc++;
                var idS2 = idPrefix + '_s_' + idc;
                html += '<div class="pasta-cx-tipo" data-pasta-tipo-btn="saidas" onclick="togglePastaCaixa(\'' + idS2 + '\')">🔻 Saídas (' +
                    bucket.saidas.length + ' · ' + moeda(totS) + ')</div>';
                html += '<div id="' + idS2 + '" class="pasta-cx-conteudo" data-pasta-tipo="saidas" style="display:none">' +
                    htmlItensPastaCx(bucket.saidas, 'val-sai') + '</div>';
            }

            if (filtro === 'geral' || filtro === 'pendentes') {
                idc++;
                var idP = idPrefix + '_p_' + idc;
                html += '<div class="pasta-cx-tipo" data-pasta-tipo-btn="pendentes" onclick="togglePastaCaixa(\'' + idP + '\')">⏳ Pendentes (' +
                    bucket.pendentes.length + ' · ' + moeda(totP) + ')</div>';
                html += '<div id="' + idP + '" class="pasta-cx-conteudo" data-pasta-tipo="pendentes" style="display:none">' +
                    htmlItensPastaCx(bucket.pendentes, 'val-pen') + '</div>';
            }

            html += '</div>';
        });
        html += '</div>';
    });
    el.innerHTML = html;

    el.querySelectorAll('[data-rel-mes-fixo][data-rel-mes-ver]').forEach(function (b) {
        b.addEventListener('click', function (ev) {
            ev.stopPropagation();
            gerarRelatorioMensalPDF(b.getAttribute('data-rel-mes-ver') || 'geral', b.getAttribute('data-rel-mes-fixo'), 'ver');
        });
    });
    el.querySelectorAll('[data-rel-mes-fixo][data-rel-mes]').forEach(function (b) {
        b.addEventListener('click', function (ev) {
            ev.stopPropagation();
            gerarRelatorioMensalPDF(b.getAttribute('data-rel-mes') || 'geral', b.getAttribute('data-rel-mes-fixo'), 'print');
        });
    });
    el.querySelectorAll('[data-arquivar-mes]').forEach(function (b) {
        b.addEventListener('click', function (ev) {
            ev.stopPropagation();
            arquivarMesPastaPC(b.getAttribute('data-arquivar-mes'), b.getAttribute('data-arquivar-filtro') || filtro);
        });
    });
}

function atualizarTodasPastasCaixa() {
    gerarArvorePastasCaixa({ elId: 'arvorePastasCaixa', filtro: 'geral', idPrefix: 'pasta_cx' });
    gerarArvorePastasCaixa({ elId: 'arvorePastasBalcao', filtro: 'balcao', idPrefix: 'pasta_bal' });
    gerarArvorePastasCaixa({ elId: 'arvorePastasDespesas', filtro: 'despesas', idPrefix: 'pasta_des' });
    gerarArvorePastasCaixa({ elId: 'arvorePastasBanco', filtro: 'banco', idPrefix: 'pasta_ban' });
    gerarArvorePastasCaixa({ elId: 'arvorePastasPendentes', filtro: 'pendentes', idPrefix: 'pasta_pen' });
}

function renderRelatorioDespesas() {
    var db = carregar();
    var mesAno = mesAnoAtualPadrao();
    var itensMes = coletarItensRelatorioMensal(db, 'despesas', mesAno);
    var totMes = itensMes.reduce(function (s, x) { return s + (Number(x.valor) || 0); }, 0);
    var totGeral = 0;
    (db.caixa || []).forEach(function (x) {
        if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(x)) return;
        if (x.tipo === 'saida') totGeral += Number(x.valor) || 0;
    });
    (db.caixaBanco || []).forEach(function (x) {
        if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(x)) return;
        if (x.tipo === 'saida') totGeral += Number(x.valor) || 0;
    });
    var elM = document.getElementById('rdDespesasMes');
    var elQ = document.getElementById('rdQtdMes');
    var elT = document.getElementById('rdDespesasTotal');
    if (elM) elM.textContent = moeda(totMes);
    if (elQ) elQ.textContent = String(itensMes.length);
    if (elT) elT.textContent = moeda(totGeral);
    gerarArvorePastasCaixa({ elId: 'arvorePastasDespesas', filtro: 'despesas', idPrefix: 'pasta_des' });
}

function htmlArquivoRelatorioMes(emp, titulo, mesAno, corpoHtml) {
    return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">' +
        '<title>Joninha Suspensões</title>' +
        '<style>body{font-family:Segoe UI,Arial,sans-serif;font-size:12px;color:#222;margin:24px}' +
        'h1{font-size:18px;margin:0 0 4px}h2{font-size:14px;color:#555;margin:0 0 16px}' +
        'table{width:100%;border-collapse:collapse;margin:10px 0}th,td{border-bottom:1px solid #ddd;padding:6px;text-align:left}' +
        'th{background:#ecf0f1}.section-title{padding:8px 10px;color:#fff;font-weight:bold;margin-top:18px;display:flex;justify-content:space-between}' +
        '.entrada{background:#27ae60}.saida{background:#e74c3c}.pendente{background:#f39c12}' +
        '.resumo{display:flex;gap:12px;flex-wrap:wrap;background:#f4f4f4;padding:12px;border:1px solid #ccc;margin:12px 0}' +
        '.resumo-box{text-align:center;flex:1;min-width:120px}.resumo-box b{display:block;margin-top:4px;font-size:14px}</style></head><body>' +
        '<h1>' + esc(titulo) + '</h1>' +
        '<h2>' + esc(emp.nome || 'Joninha Suspensões') + ' — Competência: ' + esc(mesAno) + '</h2>' +
        corpoHtml +
        '<p style="margin-top:28px;font-size:10px;color:#888;text-align:center">Gerado em ' +
        esc(new Date().toLocaleString('pt-BR')) + ' · Joninha Suspensões</p></body></html>';
}

async function gravarTextoNaPasta(dirHandle, nomeArquivo, texto) {
    var fh = await dirHandle.getFileHandle(nomeArquivo, { create: true });
    var w = await fh.createWritable();
    await w.write(texto);
    await w.close();
}

async function arquivarMesPastaPC(mesAnoFixo, filtroFixo) {
    if (!('showDirectoryPicker' in window)) {
        toast('Arquivar na pasta do PC só funciona no Chrome/Edge no computador.');
        return;
    }
    var filtro = filtroFixo || 'geral';
    var mesAno = mesAnoFixo || prompt('Qual mês arquivar na pasta do PC? (Ex: 07/2026)', mesAnoAtualPadrao());
    if (!mesAno) return;
    mesAno = String(mesAno).trim();
    if (!/^\d{2}\/\d{4}$/.test(mesAno)) {
        alert('Use o formato MM/AAAA (Ex: 07/2026).');
        return;
    }
    var root = await carregarHandlePastaRaiz();
    if (!root) {
        toast('Configure a pasta do PC em Config primeiro.');
        return;
    }
    if (!(await solicitarPermissaoPasta(root))) {
        toast('Sem permissão na pasta do PC.');
        return;
    }

    var db = carregar();
    var emp = getEmpresa(db);
    var itens = coletarItensRelatorioMensal(db, filtro, mesAno);
    if (!itens.length) {
        alert('Nenhum registro para arquivar em ' + mesAno);
        return;
    }
    var entradas = itens.filter(function (x) { return x.natureza === 'ENTRADA'; });
    var saidas = itens.filter(function (x) { return x.natureza === 'SAIDA'; });
    var pendentes = itens.filter(function (x) { return x.natureza === 'PENDENTE'; });
    var filtroHtml = filtro === 'pendentes' ? 'pendentes' : (filtro === 'geral' ? 'geral' : filtro);
    var montGeral = montarHtmlSecoesRelatorioMes(itens, filtroHtml);
    var montEnt = montarHtmlSecoesRelatorioMes(entradas, 'entradas');
    var montSai = montarHtmlSecoesRelatorioMes(saidas, 'saidas');

    var partes = mesAno.split('/');
    var ano = partes[1];
    var mesNum = partes[0];
    var mesNome = MES_NOMES_CX[mesNum] || mesNum;
    var nomePastaMes = mesNum + '-' + slugPasta(mesNome);
    var subTipo = filtro === 'balcao' ? 'Balcao'
        : (filtro === 'banco' ? 'Banco'
            : (filtro === 'pendentes' ? 'Pendentes'
                : (filtro === 'despesas' ? 'Despesas' : 'Geral')));
    var tituloRel = REL_MES_TITULOS[filtro] || REL_MES_TITULOS.geral;

    try {
        var pastaCaixa = await root.getDirectoryHandle('Caixa', { create: true });
        var pastaTipo = await pastaCaixa.getDirectoryHandle(subTipo, { create: true });
        var pastaAno = await pastaTipo.getDirectoryHandle(ano, { create: true });
        var pastaMes = await pastaAno.getDirectoryHandle(nomePastaMes, { create: true });

        if (filtro === 'despesas') {
            var pastaSaidasD = await pastaMes.getDirectoryHandle('Despesas', { create: true });
            await gravarTextoNaPasta(pastaSaidasD, 'despesas-' + mesNum + '-' + ano + '.html',
                htmlArquivoRelatorioMes(emp, 'DESPESAS DO MÊS', mesAno, montSai.html));
            await gravarTextoNaPasta(pastaSaidasD, 'despesas-' + mesNum + '-' + ano + '.json',
                JSON.stringify(saidas, null, 2));
        } else if (filtro !== 'pendentes') {
            var pastaEntradas = await pastaMes.getDirectoryHandle('Entradas', { create: true });
            var pastaSaidas = await pastaMes.getDirectoryHandle('Saidas', { create: true });
            await gravarTextoNaPasta(pastaEntradas, 'entradas-' + mesNum + '-' + ano + '.html',
                htmlArquivoRelatorioMes(emp, 'ENTRADAS DO MÊS', mesAno, montEnt.html));
            await gravarTextoNaPasta(pastaEntradas, 'entradas-' + mesNum + '-' + ano + '.json',
                JSON.stringify(entradas, null, 2));
            await gravarTextoNaPasta(pastaSaidas, 'saidas-' + mesNum + '-' + ano + '.html',
                htmlArquivoRelatorioMes(emp, 'SAÍDAS DO MÊS', mesAno, montSai.html));
            await gravarTextoNaPasta(pastaSaidas, 'saidas-' + mesNum + '-' + ano + '.json',
                JSON.stringify(saidas, null, 2));
        } else {
            var pastaPend = await pastaMes.getDirectoryHandle('Pendentes', { create: true });
            await gravarTextoNaPasta(pastaPend, 'pendentes-' + mesNum + '-' + ano + '.html',
                htmlArquivoRelatorioMes(emp, 'CONTAS A RECEBER', mesAno, montGeral.html));
            await gravarTextoNaPasta(pastaPend, 'pendentes-' + mesNum + '-' + ano + '.json',
                JSON.stringify(pendentes, null, 2));
        }

        await gravarTextoNaPasta(pastaMes, 'Relatorio-' + subTipo + '-' + mesNum + '-' + ano + '.html',
            htmlArquivoRelatorioMes(emp, tituloRel, mesAno, montGeral.html));
        await gravarTextoNaPasta(pastaMes, 'resumo-' + mesNum + '-' + ano + '.json', JSON.stringify({
            mesAno: mesAno,
            mes: mesNome,
            filtro: filtro,
            geradoEm: new Date().toISOString(),
            totais: {
                entradas: montGeral.totEntradas,
                saidas: montGeral.totSaidas,
                pendentes: montGeral.totPendentes,
                saldo: montGeral.saldo
            },
            qtd: { entradas: entradas.length, saidas: saidas.length, pendentes: pendentes.length },
            pendentes: pendentes
        }, null, 2));

        var caminho = 'Caixa/' + subTipo + '/' + ano + '/' + nomePastaMes;
        toast('Mês ' + mesAno + ' arquivado em ' + caminho);
        alert(
            'Pasta do mês criada com sucesso!\n\n' +
            root.name + '/' + caminho + '/\n' +
            (filtro === 'pendentes'
                ? '  ├─ Pendentes/\n  └─ Relatorio-…html\n\nA receber: ' + moeda(montGeral.totPendentes)
                : (filtro === 'despesas'
                    ? '  ├─ Despesas/\n  └─ Relatorio-…html\n\nDespesas: ' + moeda(montGeral.totSaidas)
                    : '  ├─ Entradas/\n  ├─ Saidas/\n  └─ Relatorio-…html\n\nEntradas: ' + moeda(montGeral.totEntradas) +
                      '\nSaídas: ' + moeda(montGeral.totSaidas) +
                      '\nSaldo: ' + moeda(montGeral.saldo)))
        );
    } catch (err) {
        console.error(err);
        toast('Falha ao gravar a pasta do mês no PC.');
    }
}

/* ---------- Pastas mensais — Despesas por OS (Modo Interno) ---------- */
if (typeof window.listarDespesasInternasPorOs !== 'function') {
    window.listarDespesasInternasPorOs = function (atendimentoId) {
        var intDb = carregarInternoRaw();
        return (intDb.caixa || []).concat(intDb.caixaBanco || []).filter(function (x) {
            if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(x)) return false;
            return x && x.tipo === 'saida' && atendimentoId && x.atendimentoId === atendimentoId;
        });
    };
}
if (typeof window.totalDespesasInternasPorOs !== 'function') {
    window.totalDespesasInternasPorOs = function (atendimentoId) {
        return listarDespesasInternasPorOs(atendimentoId).reduce(function (s, x) {
            return s + (Number(x.valor) || 0);
        }, 0);
    };
}
if (typeof window.obterOsOcultasDespesas !== 'function') {
    window.obterOsOcultasDespesas = function () {
        var intDb = carregarInternoRaw();
        return intDb.despesasOsOcultas && typeof intDb.despesasOsOcultas === 'object' ? intDb.despesasOsOcultas : {};
    };
}
if (typeof window.resumoLucroOs !== 'function') {
    window.resumoLucroOs = function (atendimento) {
        var bruto = Number(atendimento && atendimento.total) || 0;
        var despesas = totalDespesasInternasPorOs(atendimento && atendimento.id);
        return { bruto: bruto, despesas: despesas, lucro: bruto - despesas };
    };
}

function listarOsDoMes(mesAno) {
    var main = carregarMain();
    var ocultas = obterOsOcultasDespesas();
    return (main.atendimentos || []).filter(function (a) {
        if (!a || !a.id) return false;
        if (ocultas[a.id] || ocultas[String(a.id)]) return false;
        return mesAnoDeIso(a.entrada || a.criadoEm) === mesAno;
    }).map(function (a) {
        var r = resumoLucroOs(a);
        var despesas = listarDespesasInternasPorOs(a.id);
        return {
            id: a.id,
            data: fmtData(a.entrada || a.criadoEm),
            cliente: nomeAtendimento(main, a),
            placa: (a.placa || '—').toUpperCase(),
            carro: a.carro || '—',
            status: a.status || '—',
            bruto: r.bruto,
            despesas: r.despesas,
            lucro: r.lucro,
            lancamentosDespesa: despesas.map(function (x) {
                return {
                    data: fmtDataLancamento(x),
                    descricao: x.descricao || '—',
                    forma: x.forma || '—',
                    valor: Number(x.valor) || 0
                };
            })
        };
    }).sort(function (a, b) {
        return String(b.data).split('/').reverse().join('').localeCompare(String(a.data).split('/').reverse().join(''));
    });
}

function montarArvoreDespesasOs() {
    var main = carregarMain();
    var arvore = {};
    (main.atendimentos || []).forEach(function (a) {
        var ma = mesAnoDeIso(a.entrada || a.criadoEm);
        if (!ma) return;
        var p = ma.split('/');
        var ano = p[1];
        var mesNum = p[0];
        var mesNome = MES_NOMES_CX[mesNum] || mesNum;
        if (!arvore[ano]) arvore[ano] = {};
        if (!arvore[ano][mesNome]) {
            arvore[ano][mesNome] = { mesNum: mesNum, mesAno: ma, os: [] };
        }
        var r = resumoLucroOs(a);
        arvore[ano][mesNome].os.push({
            id: a.id,
            data: fmtData(a.entrada || a.criadoEm),
            cliente: nomeAtendimento(main, a),
            placa: (a.placa || '—').toUpperCase(),
            carro: a.carro || '—',
            status: a.status || '—',
            bruto: r.bruto,
            despesas: r.despesas,
            lucro: r.lucro,
            lancamentos: listarDespesasInternasPorOs(a.id)
        });
    });
    return arvore;
}

function htmlCorpoRelatorioDespesasOs(listaOs) {
    var totB = 0, totD = 0, totL = 0;
    var linhasOs = '';
    var linhasDesp = '';
    listaOs.forEach(function (o) {
        totB += o.bruto;
        totD += o.despesas;
        totL += o.lucro;
        linhasOs +=
            '<tr>' +
            '<td style="padding:6px;border-bottom:1px solid #ddd">' + esc(o.data) + '</td>' +
            '<td style="padding:6px;border-bottom:1px solid #ddd">' + esc(o.cliente) + '</td>' +
            '<td style="padding:6px;border-bottom:1px solid #ddd">' + esc(o.carro) + ' · ' + esc(o.placa) + '</td>' +
            '<td style="padding:6px;border-bottom:1px solid #ddd;text-align:right;color:#27ae60;font-weight:bold">' + moeda(o.bruto) + '</td>' +
            '<td style="padding:6px;border-bottom:1px solid #ddd;text-align:right;color:#e74c3c;font-weight:bold">' + moeda(o.despesas) + '</td>' +
            '<td style="padding:6px;border-bottom:1px solid #ddd;text-align:right;color:#2980b9;font-weight:bold">' + moeda(o.lucro) + '</td>' +
            '</tr>';
        (o.lancamentosDespesa || o.lancamentos || []).forEach(function (d) {
            linhasDesp +=
                '<tr>' +
                '<td style="padding:6px;border-bottom:1px solid #ddd">' + esc(d.data || fmtDataLancamento(d)) + '</td>' +
                '<td style="padding:6px;border-bottom:1px solid #ddd">' + esc(o.placa) + '</td>' +
                '<td style="padding:6px;border-bottom:1px solid #ddd">' + esc(d.descricao) + '</td>' +
                '<td style="padding:6px;border-bottom:1px solid #ddd">' + esc(d.forma) + '</td>' +
                '<td style="padding:6px;border-bottom:1px solid #ddd;text-align:right;color:#e74c3c;font-weight:bold">' + moeda(d.valor) + '</td>' +
                '</tr>';
        });
    });
    if (!linhasOs) linhasOs = '<tr><td colspan="6" style="padding:10px;text-align:center;color:#777">Nenhuma OS neste período.</td></tr>';
    if (!linhasDesp) linhasDesp = '<tr><td colspan="5" style="padding:10px;text-align:center;color:#777">Nenhuma despesa interna neste período.</td></tr>';

    return {
        html:
            '<div class="resumo">' +
            '<div class="resumo-box" style="color:#27ae60">BRUTO (OS)<b>' + moeda(totB) + '</b></div>' +
            '<div class="resumo-box" style="color:#e74c3c">DESPESAS INTERNAS<b>' + moeda(totD) + '</b></div>' +
            '<div class="resumo-box" style="color:#2980b9">LUCRO ESTIMADO<b>' + moeda(totL) + '</b></div>' +
            '</div>' +
            '<div class="section-title entrada"><span>BRUTO / ENTRADAS POR OS</span><span>TOTAL: ' + moeda(totB) + '</span></div>' +
            '<table><thead><tr><th>Data</th><th>Cliente</th><th>Veículo / Placa</th><th style="text-align:right">Bruto</th><th style="text-align:right">Despesas</th><th style="text-align:right">Lucro</th></tr></thead>' +
            '<tbody>' + linhasOs + '</tbody></table>' +
            '<div class="section-title saida"><span>DESPESAS / SAÍDAS INTERNAS</span><span>TOTAL: ' + moeda(totD) + '</span></div>' +
            '<table><thead><tr><th>Data</th><th>Placa</th><th>Descrição</th><th>Forma</th><th style="text-align:right">Valor</th></tr></thead>' +
            '<tbody>' + linhasDesp + '</tbody></table>',
        totBruto: totB,
        totDespesas: totD,
        totLucro: totL
    };
}

function gerarRelatorioMensalDespesasOsPDF(mesAnoFixo) {
    var mesAno = mesAnoFixo || prompt('Digite o mês e ano do relatório de despesas por OS (Ex: 07/2026):', mesAnoAtualPadrao());
    if (!mesAno) return;
    mesAno = String(mesAno).trim();
    if (!/^\d{2}\/\d{4}$/.test(mesAno)) {
        alert('Use o formato MM/AAAA (Ex: 07/2026).');
        return;
    }
    var lista = listarOsDoMes(mesAno);
    if (!lista.length) {
        alert('Nenhuma OS encontrada para o período: ' + mesAno);
        return;
    }
    var emp = getEmpresa(carregarMain());
    var montado = htmlCorpoRelatorioDespesasOs(lista);
    var html =
        '<div class="nota-espelho relatorio-mensal-print">' +
        htmlCabecalhoNotaEmpresa(emp,
            '<div class="nota-sub nota-titulo-espelho">RELATÓRIO MENSAL — LUCRO POR OS (INTERNO)</div>' +
            '<div class="nota-sub">Competência: ' + esc(mesAno) + ' · ' + esc(pastaMesLabel(mesAno)) + '</div>'
        ) +
        '<style>' +
        '.relatorio-mensal-print .resumo{display:flex;justify-content:space-around;flex-wrap:wrap;gap:10px;background:#f4f4f4;padding:12px;border:1px solid #ccc;margin:12px 0}' +
        '.relatorio-mensal-print .resumo-box{text-align:center;font-size:11px}' +
        '.relatorio-mensal-print .resumo-box b{display:block;font-size:14px;margin-top:4px}' +
        '.relatorio-mensal-print .section-title{padding:8px 10px;font-size:11px;font-weight:bold;margin-top:18px;text-transform:uppercase;border-radius:4px 4px 0 0;display:flex;justify-content:space-between;color:#fff}' +
        '.relatorio-mensal-print .section-title.entrada{background:#27ae60}' +
        '.relatorio-mensal-print .section-title.saida{background:#e74c3c}' +
        '.relatorio-mensal-print table{width:100%;border-collapse:collapse;margin-bottom:8px;font-size:11px}' +
        '.relatorio-mensal-print th{background:#ecf0f1;color:#111;padding:8px;text-align:left;font-size:10px;border-bottom:2px solid #bdc3c7}' +
        '</style>' +
        montado.html +
        '<div style="text-align:center;margin-top:24px;font-size:9px;color:#777">' +
        'Documento interno · Joninha Suspensões · ' + esc(new Date().toLocaleString('pt-BR')) +
        '</div></div>';
    executarImpressaoHtml(html);
}

function gerarArvorePastasDespesasOs() {
    var el = document.getElementById('arvorePastasDespesasOs');
    if (!el) return;
    var arvore = montarArvoreDespesasOs();
    var anos = Object.keys(arvore).sort().reverse();
    if (!anos.length) {
        el.innerHTML = '<div class="muted" style="padding:10px;text-align:center">Ainda não há OS oficiais para montar as pastas do mês.</div>';
        return;
    }
    var html = '';
    var idc = 0;
    anos.forEach(function (ano) {
        idc++;
        var idAno = 'pasta_dos_ano_' + idc;
        html += '<div class="pasta-cx-ano" onclick="togglePastaCaixa(\'' + idAno + '\')">📁 Ano: ' + esc(ano) + '</div>';
        html += '<div id="' + idAno + '" style="display:none">';
        Object.keys(arvore[ano]).forEach(function (mesNome) {
            var bucket = arvore[ano][mesNome];
            var totB = 0, totD = 0, totL = 0;
            bucket.os.forEach(function (o) {
                totB += o.bruto;
                totD += o.despesas;
                totL += o.lucro;
            });
            idc++;
            var idMes = 'pasta_dos_mes_' + idc;
            html += '<div class="pasta-cx-mes" onclick="togglePastaCaixa(\'' + idMes + '\')">📂 Mês: ' +
                esc(mesNome) + ' <small style="font-weight:500;opacity:.85">(' + esc(bucket.mesAno) +
                ' · ' + bucket.os.length + ' OS · lucro ' + moeda(totL) + ')</small></div>';
            html += '<div class="pasta-cx-mes-acoes">' +
                '<button type="button" class="btn btn-pdf" style="padding:6px 10px;font-size:12px" data-dos-rel="' +
                esc(bucket.mesAno) + '">📄 Relatório geral</button>' +
                '<button type="button" class="btn btn-secondary" style="padding:6px 10px;font-size:12px" data-dos-arquivar="' +
                esc(bucket.mesAno) + '">📂 Arquivar no PC</button></div>';
            html += '<div id="' + idMes + '" style="display:none">';

            /* Bruto / Entradas */
            idc++;
            var idE = 'pasta_dos_e_' + idc;
            html += '<div class="pasta-cx-tipo" onclick="togglePastaCaixa(\'' + idE + '\')">✅ Bruto / Entradas (' +
                bucket.os.length + ' OS · ' + moeda(totB) + ')</div>';
            html += '<div id="' + idE + '" class="pasta-cx-conteudo" style="display:none">';
            if (!bucket.os.length) {
                html += '<div class="muted">Nenhuma OS neste mês.</div>';
            } else {
                bucket.os.forEach(function (o) {
                    html += '<div class="pasta-cx-item">' +
                        '<span><strong>' + esc(o.data) + '</strong> · ' + esc(o.cliente) +
                        ' · ' + esc(o.placa) +
                        ' <button type="button" class="btn btn-primary" style="padding:3px 8px;font-size:11px;margin-left:8px" data-dos-abrir-pasta="' +
                        esc(o.id) + '">Despesas</button></span>' +
                        '<span class="val-ent">' + moeda(o.bruto) + '</span></div>';
                });
            }
            html += '</div>';

            /* Despesas / Saídas */
            idc++;
            var idS = 'pasta_dos_s_' + idc;
            var qtdDesp = 0;
            bucket.os.forEach(function (o) { qtdDesp += (o.lancamentos || []).length; });
            html += '<div class="pasta-cx-tipo" onclick="togglePastaCaixa(\'' + idS + '\')">🔻 Despesas / Saídas (' +
                qtdDesp + ' · ' + moeda(totD) + ')</div>';
            html += '<div id="' + idS + '" class="pasta-cx-conteudo" style="display:none">';
            if (!qtdDesp) {
                html += '<div class="muted">Nenhuma despesa interna lançada neste mês.</div>';
            } else {
                bucket.os.forEach(function (o) {
                    (o.lancamentos || []).forEach(function (d) {
                        html += '<div class="pasta-cx-item">' +
                            '<span><strong>[' + esc(o.placa) + ']</strong> ' + esc(fmtDataLancamento(d)) +
                            ' · ' + esc(d.descricao || '—') +
                            ' <small class="muted">(' + esc(d.forma || '—') + ')</small></span>' +
                            '<span class="val-sai">' + moeda(d.valor) + '</span></div>';
                    });
                });
            }
            html += '</div>';

            /* Relatório / Lucro */
            idc++;
            var idL = 'pasta_dos_l_' + idc;
            html += '<div class="pasta-cx-tipo" onclick="togglePastaCaixa(\'' + idL + '\')">📊 Lucro / Relatório (' +
                moeda(totL) + ')</div>';
            html += '<div id="' + idL + '" class="pasta-cx-conteudo" style="display:none">' +
                '<div class="pasta-cx-item"><span>Total bruto</span><span class="val-ent">' + moeda(totB) + '</span></div>' +
                '<div class="pasta-cx-item"><span>Total despesas</span><span class="val-sai">' + moeda(totD) + '</span></div>' +
                '<div class="pasta-cx-item"><span><strong>Lucro estimado do mês</strong></span><span class="val-ent"><strong>' +
                moeda(totL) + '</strong></span></div></div>';

            html += '</div>';
        });
        html += '</div>';
    });
    el.innerHTML = html;

    el.querySelectorAll('[data-dos-rel]').forEach(function (b) {
        b.addEventListener('click', function (ev) {
            ev.stopPropagation();
            gerarRelatorioMensalDespesasOsPDF(b.getAttribute('data-dos-rel'));
        });
    });
    el.querySelectorAll('[data-dos-arquivar]').forEach(function (b) {
        b.addEventListener('click', function (ev) {
            ev.stopPropagation();
            arquivarMesDespesasOsPastaPC(b.getAttribute('data-dos-arquivar'));
        });
    });
    el.querySelectorAll('[data-dos-abrir-pasta]').forEach(function (b) {
        b.addEventListener('click', function (ev) {
            ev.stopPropagation();
            abrirLancarDespesaOs(b.getAttribute('data-dos-abrir-pasta'));
        });
    });
}

async function arquivarMesDespesasOsPastaPC(mesAnoFixo) {
    if (!('showDirectoryPicker' in window)) {
        toast('Arquivar na pasta do PC só funciona no Chrome/Edge no computador.');
        return;
    }
    var mesAno = mesAnoFixo || prompt('Qual mês de despesas por OS arquivar? (Ex: 07/2026)', mesAnoAtualPadrao());
    if (!mesAno) return;
    mesAno = String(mesAno).trim();
    if (!/^\d{2}\/\d{4}$/.test(mesAno)) {
        alert('Use o formato MM/AAAA (Ex: 07/2026).');
        return;
    }
    var root = await carregarHandlePastaRaiz();
    if (!root) {
        toast('Configure a pasta do PC em Config primeiro.');
        return;
    }
    if (!(await solicitarPermissaoPasta(root))) {
        toast('Sem permissão na pasta do PC.');
        return;
    }

    var lista = listarOsDoMes(mesAno);
    if (!lista.length) {
        alert('Nenhuma OS para arquivar em ' + mesAno);
        return;
    }
    var emp = getEmpresa(carregarMain());
    var montado = htmlCorpoRelatorioDespesasOs(lista);
    var entradas = lista.map(function (o) {
        return { data: o.data, cliente: o.cliente, placa: o.placa, carro: o.carro, bruto: o.bruto, status: o.status };
    });
    var saidas = [];
    lista.forEach(function (o) {
        (o.lancamentosDespesa || []).forEach(function (d) {
            saidas.push({
                data: d.data,
                placa: o.placa,
                cliente: o.cliente,
                descricao: d.descricao,
                forma: d.forma,
                valor: d.valor
            });
        });
    });

    var partes = mesAno.split('/');
    var ano = partes[1];
    var mesNum = partes[0];
    var mesNome = MES_NOMES_CX[mesNum] || mesNum;
    var nomePastaMes = mesNum + '-' + slugPasta(mesNome);

    var htmlEntradas =
        '<div class="resumo"><div class="resumo-box" style="color:#27ae60">BRUTO TOTAL<b>' + moeda(montado.totBruto) + '</b></div></div>' +
        '<table><thead><tr><th>Data</th><th>Cliente</th><th>Veículo / Placa</th><th style="text-align:right">Bruto</th></tr></thead><tbody>' +
        entradas.map(function (o) {
            return '<tr><td>' + esc(o.data) + '</td><td>' + esc(o.cliente) + '</td><td>' +
                esc(o.carro) + ' · ' + esc(o.placa) + '</td><td style="text-align:right;color:#27ae60;font-weight:bold">' +
                moeda(o.bruto) + '</td></tr>';
        }).join('') + '</tbody></table>';

    var htmlSaidas =
        '<div class="resumo"><div class="resumo-box" style="color:#e74c3c">DESPESAS TOTAL<b>' + moeda(montado.totDespesas) + '</b></div></div>' +
        '<table><thead><tr><th>Data</th><th>Placa</th><th>Descrição</th><th>Forma</th><th style="text-align:right">Valor</th></tr></thead><tbody>' +
        (saidas.length ? saidas.map(function (d) {
            return '<tr><td>' + esc(d.data) + '</td><td>' + esc(d.placa) + '</td><td>' + esc(d.descricao) +
                '</td><td>' + esc(d.forma) + '</td><td style="text-align:right;color:#e74c3c;font-weight:bold">' +
                moeda(d.valor) + '</td></tr>';
        }).join('') : '<tr><td colspan="5" style="text-align:center;color:#777;padding:10px">Sem despesas neste mês.</td></tr>') +
        '</tbody></table>';

    try {
        var pastaRaizDos = await root.getDirectoryHandle('Despesas-OS', { create: true });
        var pastaAno = await pastaRaizDos.getDirectoryHandle(ano, { create: true });
        var pastaMes = await pastaAno.getDirectoryHandle(nomePastaMes, { create: true });
        var pastaEntradas = await pastaMes.getDirectoryHandle('Entradas', { create: true });
        var pastaSaidas = await pastaMes.getDirectoryHandle('Saidas', { create: true });

        await gravarTextoNaPasta(pastaEntradas, 'bruto-os-' + mesNum + '-' + ano + '.html',
            htmlArquivoRelatorioMes(emp, 'BRUTO / ENTRADAS POR OS', mesAno, htmlEntradas));
        await gravarTextoNaPasta(pastaEntradas, 'bruto-os-' + mesNum + '-' + ano + '.json',
            JSON.stringify(entradas, null, 2));

        await gravarTextoNaPasta(pastaSaidas, 'despesas-' + mesNum + '-' + ano + '.html',
            htmlArquivoRelatorioMes(emp, 'DESPESAS / SAÍDAS INTERNAS', mesAno, htmlSaidas));
        await gravarTextoNaPasta(pastaSaidas, 'despesas-' + mesNum + '-' + ano + '.json',
            JSON.stringify(saidas, null, 2));

        await gravarTextoNaPasta(pastaMes, 'Relatorio-Geral-Lucro-OS-' + mesNum + '-' + ano + '.html',
            htmlArquivoRelatorioMes(emp, 'RELATÓRIO MENSAL — LUCRO POR OS (INTERNO)', mesAno, montado.html));
        await gravarTextoNaPasta(pastaMes, 'resumo-lucro-os-' + mesNum + '-' + ano + '.json', JSON.stringify({
            mesAno: mesAno,
            mes: mesNome,
            geradoEm: new Date().toISOString(),
            totais: {
                bruto: montado.totBruto,
                despesas: montado.totDespesas,
                lucro: montado.totLucro
            },
            qtdOs: lista.length,
            os: lista
        }, null, 2));

        toast('Mês ' + mesAno + ' arquivado em Despesas-OS/' + ano + '/' + nomePastaMes);
        alert(
            'Pasta de despesas por OS criada!\n\n' +
            root.name + '/Despesas-OS/' + ano + '/' + nomePastaMes + '/\n' +
            '  ├─ Entradas/  (bruto das OS)\n' +
            '  ├─ Saidas/    (despesas internas)\n' +
            '  └─ Relatorio-Geral-Lucro-OS-…html\n\n' +
            'Bruto: ' + moeda(montado.totBruto) +
            '\nDespesas: ' + moeda(montado.totDespesas) +
            '\nLucro: ' + moeda(montado.totLucro)
        );
    } catch (err) {
        console.error(err);
        toast('Falha ao gravar a pasta de despesas por OS no PC.');
    }
}

function renderRelatorioCaixa() {
    try { garantirFechamentosSincronizaveis(); } catch (eFsync) { /* ok */ }
    try { garantirPastasMesEncerrados(); } catch (ePastas) { /* ok */ }
    var db = carregar();
    var hoje = hojeISO();
    var iniMes = hoje.slice(0, 7) + '-01';
    var totRel = (typeof totaisCaixaUnico === 'function')
        ? totaisCaixaUnico(db, { modo: 'periodo', inicio: iniMes, fim: hoje, incluirAbertura: true })
        : { balcao: { saldo: 0 }, banco: { saldo: 0 }, saldo: 0 };
    var pend = (typeof totalContasReceber === 'function') ? totalContasReceber(db).total : 0;
    var salBal = totRel.balcao.saldo;
    var salBan = totRel.banco.saldo;
    document.getElementById('relCxBalcao').textContent = moeda(salBal);
    document.getElementById('relCxBanco').textContent = moeda(salBan);
    document.getElementById('relCxPend').textContent = moeda(pend);
    document.getElementById('relCxGeral').textContent = moeda(salBal + salBan);

    var mapa = {};
    function acum(origem, item) {
        if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(item)) return;
        var d = dataLancISO(item);
        if (d < iniMes || d > hoje) return;
        var k = origem + '|' + (item.forma || '—') + '|' + (item.tipo || '—');
        if (!mapa[k]) mapa[k] = { origem: origem, forma: item.forma || '—', tipo: item.tipo || '—', qtd: 0, total: 0 };
        mapa[k].qtd++;
        mapa[k].total += Number(item.valor) || 0;
    }
    (db.caixa || []).forEach(function (x) { acum('Balcão', x); });
    (db.caixaBanco || []).forEach(function (x) { acum('Banco', x); });

    var tb = document.getElementById('tabelaRelCx');
    var rows = Object.keys(mapa).map(function (k) { return mapa[k]; });
    tb.innerHTML = '';
    if (!rows.length) {
        tb.innerHTML = '<tr><td colspan="5" class="muted">Sem movimentações para resumir.</td></tr>';
    } else {
        rows.sort(function (a, b) { return a.origem.localeCompare(b.origem) || a.forma.localeCompare(b.forma); });
        rows.forEach(function (r) {
            var tr = document.createElement('tr');
            tr.innerHTML =
                '<td>' + esc(r.origem) + '</td>' +
                '<td>' + esc(r.forma) + '</td>' +
                '<td>' + esc(r.tipo) + '</td>' +
                '<td>' + r.qtd + '</td>' +
                '<td>' + moeda(r.total) + '</td>';
            tb.appendChild(tr);
        });
    }

    /* No modo interno: resumo de lucro por OS (despesas vinculadas) */
    var boxRel = document.getElementById('relCxConteudo');
    var oldLucro = document.getElementById('relLucroOsBox');
    if (oldLucro) oldLucro.remove();
    if (canalVendas === 'interno') {
        var main = carregarMain();
        var linhasLucro = [];
        var totBruto = 0, totDesp = 0;
        (main.atendimentos || []).forEach(function (a) {
            var r = resumoLucroOs(a);
            if (r.despesas <= 0 && r.bruto <= 0) return;
            if (r.despesas <= 0) return; /* só OS com despesa interna */
            totBruto += r.bruto;
            totDesp += r.despesas;
            linhasLucro.push({
                data: fmtData(a.entrada || a.criadoEm),
                cliente: nomeAtendimento(main, a),
                placa: (a.placa || '—').toUpperCase(),
                bruto: r.bruto,
                despesas: r.despesas,
                lucro: r.lucro
            });
        });
        var wrap = document.createElement('div');
        wrap.id = 'relLucroOsBox';
        wrap.style.marginTop = '18px';
        if (!linhasLucro.length) {
            wrap.innerHTML = '<h2>Lucro por OS (despesas internas)</h2><p class="muted">Nenhuma despesa vinculada a OS ainda.</p>';
        } else {
            wrap.innerHTML =
                '<h2>Lucro por OS (despesas internas)</h2>' +
                '<p class="hint">Bruto das OS oficiais − saídas do caixa interno vinculadas. Total despesas: <strong>' +
                moeda(totDesp) + '</strong> · Lucro: <strong>' + moeda(totBruto - totDesp) + '</strong></p>' +
                '<table><thead><tr><th>Data</th><th>Cliente</th><th>Placa</th><th>Bruto</th><th>Despesas</th><th>Lucro</th></tr></thead>' +
                '<tbody>' +
                linhasLucro.map(function (r) {
                    return '<tr><td>' + esc(r.data) + '</td><td>' + esc(r.cliente) + '</td><td>' +
                        esc(r.placa) + '</td><td>' + moeda(r.bruto) + '</td><td>' +
                        moeda(r.despesas) + '</td><td><strong>' + moeda(r.lucro) + '</strong></td></tr>';
                }).join('') +
                '</tbody></table>';
        }
        boxRel.appendChild(wrap);
    }

    gerarArvorePastasCaixa({ elId: 'arvorePastasCaixa', filtro: 'geral', idPrefix: 'pasta_cx' });
    try { renderPastasMesEncerrados(); } catch (ePm) { /* ok */ }

    var boxF = document.getElementById('relCxFechamentos');
    if (boxF) {
        var listaF = (db.fechamentosCaixa || []).slice().sort(function (a, b) {
            return String(b.data || b.criadoEm || '').localeCompare(String(a.data || a.criadoEm || ''));
        });
        if (!listaF.length) {
            boxF.innerHTML = '<p class="muted">Ainda não há fechamento gravado. Ao fechar o caixa, o saldo da tela entra aqui e os cards zeram.</p>';
        } else {
            boxF.innerHTML = '<table><thead><tr><th>Data</th><th>Balcão</th><th>Digital</th><th>Total</th><th></th></tr></thead><tbody>' +
                listaF.map(function (f) {
                    var sb = f.saldoBalcao != null ? f.saldoBalcao : f.saldo;
                    var sd = Number(f.saldoBanco) || 0;
                    return '<tr><td>' + esc(fmtData(f.data)) + '</td><td>' + moeda(sb) +
                        '</td><td>' + moeda(sd) + '</td><td><strong>' + moeda(f.saldo) +
                        '</strong></td><td class="acoes-relatorio-mes">' +
                        '<button type="button" class="btn btn-secondary" data-ver-fech="' + esc(f.id) + '">👁️ Ver</button>' +
                        '<button type="button" class="btn btn-pdf" data-imp-fech="' + esc(f.id) + '">🖨️ Imprimir</button>' +
                        '</td></tr>';
                }).join('') + '</tbody></table>';
            boxF.querySelectorAll('[data-ver-fech]').forEach(function (b) {
                b.addEventListener('click', function () {
                    var id = b.getAttribute('data-ver-fech');
                    var hit = listaF.find(function (x) { return String(x.id) === String(id); });
                    if (hit) verFechamentoDia(hit);
                });
            });
            boxF.querySelectorAll('[data-imp-fech]').forEach(function (b) {
                b.addEventListener('click', function () {
                    var id = b.getAttribute('data-imp-fech');
                    var hit = listaF.find(function (x) { return String(x.id) === String(id); });
                    if (hit) imprimirFechamentoDia(hit);
                });
            });
        }
    }
}

document.getElementById('btnAtualizarRelCx').addEventListener('click', function () {
    renderRelatorioCaixa();
    toast('Relatório atualizado.');
});
document.getElementById('btnImprimirRelCx').addEventListener('click', function () {
    renderRelatorioCaixa();
    var db = carregar();
    var emp = getEmpresa(db);
    executarImpressaoHtml(
        '<div class="nota-espelho">' +
        htmlCabecalhoNotaEmpresa(emp,
            '<div class="nota-sub nota-titulo-espelho">Relatório de Caixa · ' + esc(fmtData(hojeISO())) + '</div>'
        ) +
        document.getElementById('relCxConteudo').innerHTML +
        '<div style="margin-top:12px">Balcão: <strong>' + document.getElementById('relCxBalcao').textContent +
        '</strong> · Banco: <strong>' + document.getElementById('relCxBanco').textContent +
        '</strong> · Pendentes: <strong>' + document.getElementById('relCxPend').textContent +
        '</strong> · Geral: <strong>' + document.getElementById('relCxGeral').textContent + '</strong></div></div>'
    );
});

document.querySelectorAll('[data-rel-mes]').forEach(function (b) {
    if (b.hasAttribute('data-rel-mes-fixo')) return;
    b.addEventListener('click', function () {
        gerarRelatorioMensalPDF(b.getAttribute('data-rel-mes') || 'geral', null, 'print');
    });
});
document.querySelectorAll('[data-rel-mes-ver]').forEach(function (b) {
    if (b.hasAttribute('data-rel-mes-fixo')) return;
    b.addEventListener('click', function () {
        gerarRelatorioMensalPDF(b.getAttribute('data-rel-mes-ver') || 'geral', null, 'ver');
    });
});
/* Pastas Ano→Mês removidas da UI (1.3.1) — listeners desligados de propósito */

var ROTULOS_CARDS_ZERAR = {
    entradas: 'Entradas', saidas: 'Saídas', pendentes: 'Contas a receber',
    ganho: 'Ganho nosso', custo: 'Despesa (custo peças)'
};

function textoCardsZerados(op) {
    var l = CARDS_ZERAR_PAINEL.filter(function (k) { return op[k]; }).map(function (k) { return ROTULOS_CARDS_ZERAR[k]; });
    return l.length ? l.join(', ') : 'nenhum';
}

/* opcoes = quais cards zerar; vindo do modal do Início já está confirmado */
function fecharCaixaDoDia(opcoes) {
    if (typeof recusarAcaoFuncionario === 'function' && recusarAcaoFuncionario('Funcionário não fecha o caixa.')) return false;
    var jaConfirmado = !!opcoes;
    var opZ = normalizarOpcoesZerar(opcoes);
    if (typeof sincronizarOficinaNoCaixaEmpresa === 'function') {
        try { sincronizarOficinaNoCaixaEmpresa(); } catch (eSyncF) { /* ok */ }
    }
    var db = carregarMain();
    var hoje = hojeISO();
    var painel = totaisPainelCaixa(db);
    var bal = painel.balcao;
    var ban = painel.banco;
    var cfg = painel.cfg;
    var corte = String(cfg.cortePainelEm || cfg.zeradoEm || cfg.fechadoEm || '');
    var iniOf = /^\d{4}-\d{2}-\d{2}$/.test(corte.slice(0, 10)) ? corte.slice(0, 10) : (hoje.slice(0, 7) + '-01');
    if (typeof validarFechamentoPeriodo === 'function') {
        var valDia = validarFechamentoPeriodo(db, iniOf, hoje, 'ambas');
        if (!valDia.ok) {
            toast(valDia.aviso);
            return valDia.existente || false;
        }
    }
    var of = totaisOficinaPainel(db);
    var snap = snapshotDiscricaoFechamento(db, iniOf, hoje, corte);
    var totalOficina = snap.totalOficina != null ? snap.totalOficina : ((Number(of.pecas) || 0) + (Number(of.mao) || 0));
    if (!jaConfirmado && !confirm(
        'Fechar o caixa com o saldo da TELA e zerar balcão + digital + oficina?\n\n' +
        '(Se não fechou os dias anteriores, fecha tudo que está aberto agora.)\n\n' +
        'BALCÃO\n' +
        'Inicial: ' + moeda(bal.inicial) + '\nEntradas: ' + moeda(bal.entradas) +
        '\nSaídas: ' + moeda(bal.saidas) + '\nBalanço: ' + moeda(bal.saldo) + '\n\n' +
        'DIGITAL / BANCO\n' +
        'Inicial: ' + moeda(ban.inicial) + '\nEntradas: ' + moeda(ban.entradas) +
        '\nSaídas: ' + moeda(ban.saidas) + '\nSaldo: ' + moeda(ban.saldo) + '\n\n' +
        'OFICINA (peças + mão de obra = cobrado)\n' +
        'Peças (venda): ' + moeda(snap.pecas) +
        '\nMão de obra: ' + moeda(snap.mao) +
        '\nTotal oficina: ' + moeda(totalOficina) +
        '\nGanho em peças (já está nas peças): ' + moeda(snap.ganho) + '\n\n' +
        'O fechamento entra na tabela com a discriminação. Os cards voltam para R$ 0,00.'
    )) return;

    if (!db.fechamentosCaixa) db.fechamentosCaixa = [];
    if (!db.caixa) db.caixa = [];
    var rec = {
        id: uid(),
        data: hoje,
        periodoDe: iniOf,
        periodoAte: hoje,
        inicialBalcao: bal.inicial,
        entradasBalcao: bal.entradas,
        saidasBalcao: bal.saidas,
        saldoBalcao: bal.saldo,
        inicialBanco: ban.inicial,
        entradasBanco: ban.entradas,
        saidasBanco: ban.saidas,
        saldoBanco: ban.saldo,
        inicial: bal.inicial,
        entradas: bal.entradas + ban.entradas,
        saidas: bal.saidas + ban.saidas,
        saldo: bal.saldo + ban.saldo,
        pecasBruto: snap.pecas,
        ganhoPecas: snap.ganho,
        maoObra: snap.mao,
        totalOficina: totalOficina,
        comissao: snap.comissao,
        maoCasa: snap.maoCasa,
        despesas: snap.despesas,
        resultado: snap.resultado,
        linhasOficina: snap.linhasOficina,
        entradasCaixaOficina: snap.entradasCaixaOficina,
        entradasCaixaOutras: snap.entradasCaixaOutras,
        ganhoNosso: (Number(snap.ganho) || 0) + (Number(snap.mao) || 0),
        custoPecas: Math.max(0, (Number(snap.pecas) || 0) - (Number(snap.ganho) || 0)),
        contasReceber: totalPendentesAbertos(db),
        cardsZerados: opZ,
        criadoEm: new Date().toISOString()
    };
    if (typeof montarRegistroFechamento === 'function') {
        var corteDia = montarRegistroFechamento(db, iniOf, hoje, { id: rec.id, criadoEm: rec.criadoEm, porPeriodo: false });
        rec.idsIncluidos = corteDia.idsIncluidos;
        rec.snapshotLancamentos = corteDia.snapshotLancamentos;
        rec.sequenciaCorte = corteDia.sequenciaCorte;
        rec.entradas = corteDia.entradas;
        rec.saidas = corteDia.saidas;
        rec.saldo = corteDia.saldo;
        rec.entradasBalcao = corteDia.entradasBalcao;
        rec.saidasBalcao = corteDia.saidasBalcao;
        rec.saldoBalcao = corteDia.saldoBalcao;
        rec.entradasBanco = corteDia.entradasBanco;
        rec.saidasBanco = corteDia.saidasBanco;
        rec.saldoBanco = corteDia.saldoBanco;
        rec.inicial = corteDia.inicial;
        rec.inicialBalcao = corteDia.inicialBalcao;
        rec.inicialBanco = corteDia.inicialBanco;
        rec.conta = 'ambas';
    }
    db.fechamentosCaixa.push(rec);
    db.caixa.push(montarLancamentoFechamentoCaixa(rec));
    db.caixaConfig = aplicarZerarPaineisCaixa(db, opZ);
    if (typeof aplicarCortePainelFechamento === 'function') aplicarCortePainelFechamento(db, rec);
    else {
        db.caixaConfig.cortePainelIds = rec.idsIncluidos || db.caixaConfig.cortePainelIds;
        db.caixaConfig.cortePainelEm = rec.sequenciaCorte || rec.criadoEm;
    }
    db.caixaConfig.atualizadoEm = rec.criadoEm;
    salvarMain(db);
    if (typeof agendarSyncAutomatico === 'function') agendarSyncAutomatico('salvar');
    toast('Caixa fechado. Cards zerados: ' + textoCardsZerados(opZ) + '. O mês continua no Relatório Oficina.');
    renderCaixa();
    renderCaixaBanco();
    if (typeof renderRelatorioCaixa === 'function') renderRelatorioCaixa();
    atualizarKPIs(carregarMain());
    imprimirFechamentoDia(rec);
}
window.fecharCaixaDoDia = fecharCaixaDoDia;

function somarListaAte(lista, tipo, fim) {
    return somarListaPeriodo(lista, tipo, '', fim);
}

function totaisCaixaPeriodo(db, ini, fim) {
    if (typeof totaisCaixaUnico === 'function') {
        return totaisCaixaUnico(db, { modo: 'periodo', inicio: ini, fim: fim, incluirAbertura: true });
    }
    var bal = {
        inicial: 0,
        entradas: somarListaPeriodo(db.caixa, 'entrada', ini, fim),
        saidas: somarListaPeriodo(db.caixa, 'saida', ini, fim)
    };
    bal.saldo = bal.entradas - bal.saidas;
    var ban = {
        inicial: 0,
        entradas: somarListaPeriodo(db.caixaBanco, 'entrada', ini, fim),
        saidas: somarListaPeriodo(db.caixaBanco, 'saida', ini, fim)
    };
    ban.saldo = ban.entradas - ban.saidas;
    return { balcao: bal, banco: ban };
}

/** Zera os cards do painel considerando só o que foi lançado até o dia final. */
function aplicarZerarPaineisAte(db, fim, opcoes) {
    var hoje = hojeISO();
    if (!fim || fim >= hoje) return aplicarZerarPaineisCaixa(db, opcoes);
    var op = normalizarOpcoesZerar(opcoes);
    var cfg = getCaixaConfig(db);
    if (op.entradas || op.saidas) {
        var corteAte = (typeof coletarLancamentosPeriodo === 'function')
            ? coletarLancamentosPeriodo(db, '', fim)
            : { ids: [] };
        if (typeof unirIdsCortePainel === 'function') unirIdsCortePainel(cfg, corteAte.ids || []);
        else cfg.cortePainelIds = corteAte.ids || [];
        if (typeof fechamentoAlcancaPeriodoAberto !== 'function' || fechamentoAlcancaPeriodoAberto(db, fim)) {
            cfg.cortePainelEm = fim + 'T23:59:59.999';
        }
    }
    aplicarZerarCardsExtras(db, cfg, op, fim);
    var ym = hoje.slice(0, 7);
    if ((op.ganho || op.custo) && typeof calcularRelatorioOficina === 'function') {
        var ofAte = fim.slice(0, 7) === ym
            ? calcularRelatorioOficina({ inicio: ym + '-01', fim: fim, label: ym })
            : { pecas: 0, ganho: 0, mao: 0 };
        cfg.baseOficinaMes = ym;
        cfg.baseOficinaInicio = fim;
        cfg.baseOficinaPecas = Number(ofAte.pecas) || 0;
        cfg.baseOficinaGanho = Number(ofAte.ganho) || 0;
        cfg.baseOficinaMao = Number(ofAte.mao) || 0;
    }
    cfg.zeradoEm = fim + 'T23:59:59.999';
    cfg.fechadoEm = cfg.zeradoEm;
    return cfg;
}

/* zerar: true = todos os cards · false = nenhum · objeto = só os marcados */
function fecharCaixaPeriodo(ini, fim, zerar) {
    if (typeof recusarAcaoFuncionario === 'function' && recusarAcaoFuncionario('Funcionário não fecha o caixa.')) return false;
    var opZ = zerar === true ? normalizarOpcoesZerar(null)
        : (zerar && typeof zerar === 'object' ? normalizarOpcoesZerar(zerar) : null);
    zerar = !!(opZ && algumCardParaZerar(opZ));
    ini = dataISODia(ini);
    fim = dataISODia(fim);
    if (!ini || !fim || ini > fim) {
        toast('Informe o período (De / Até).');
        return false;
    }
    if (typeof sincronizarOficinaNoCaixaEmpresa === 'function') {
        try { sincronizarOficinaNoCaixaEmpresa(); } catch (eSyncP) { /* ok */ }
    }
    var db = carregarMain();
    if (typeof validarFechamentoPeriodo === 'function') {
        var valPer = validarFechamentoPeriodo(db, ini, fim, 'ambas');
        if (!valPer.ok) {
            toast(valPer.aviso);
            return valPer.codigo === 'duplicado' ? valPer.existente : false;
        }
    }
    var tot = totaisCaixaPeriodo(db, ini, fim);
    var bal = tot.balcao;
    var ban = tot.banco;
    var snap = snapshotDiscricaoFechamento(db, ini, fim, ini + 'T00:00:00.000');
    var ateFim = function (x) { return !x.data || x.data <= fim; };
    var entOf = (snap.entradasCaixaOficina || []).filter(ateFim);
    var entOut = (snap.entradasCaixaOutras || []).filter(ateFim);
    var totalOficina = snap.totalOficina != null ? snap.totalOficina : ((Number(snap.pecas) || 0) + (Number(snap.mao) || 0));
    if (!confirm(
        'Fechar o caixa de ' + fmtData(ini) + ' a ' + fmtData(fim) + '?\n\n' +
        'BALCÃO\nEntradas: ' + moeda(bal.entradas) + '\nSaídas: ' + moeda(bal.saidas) + '\nBalanço: ' + moeda(bal.saldo) + '\n\n' +
        'DIGITAL / BANCO\nEntradas: ' + moeda(ban.entradas) + '\nSaídas: ' + moeda(ban.saidas) + '\nSaldo: ' + moeda(ban.saldo) + '\n\n' +
        'OFICINA\nPeças: ' + moeda(snap.pecas) + '\nMão de obra: ' + moeda(snap.mao) + '\nTotal oficina: ' + moeda(totalOficina) + '\n\n' +
        (zerar ? 'Zeram na tela inicial (até ' + fmtData(fim) + '): ' + textoCardsZerados(opZ) + '.' : 'Os cards da tela inicial NÃO serão zerados.')
    )) return false;
    if (!db.fechamentosCaixa) db.fechamentosCaixa = [];
    if (!db.caixa) db.caixa = [];
    var agora = new Date().toISOString();
    var rec = {
        id: uid(),
        data: fim,
        periodoDe: ini,
        periodoAte: fim,
        porPeriodo: true,
        inicialBalcao: 0,
        entradasBalcao: bal.entradas,
        saidasBalcao: bal.saidas,
        saldoBalcao: bal.saldo,
        inicialBanco: 0,
        entradasBanco: ban.entradas,
        saidasBanco: ban.saidas,
        saldoBanco: ban.saldo,
        inicial: 0,
        entradas: bal.entradas + ban.entradas,
        saidas: bal.saidas + ban.saidas,
        saldo: bal.saldo + ban.saldo,
        pecasBruto: snap.pecas,
        ganhoPecas: snap.ganho,
        maoObra: snap.mao,
        totalOficina: totalOficina,
        comissao: snap.comissao,
        maoCasa: snap.maoCasa,
        despesas: snap.despesas,
        resultado: snap.resultado,
        linhasOficina: snap.linhasOficina,
        entradasCaixaOficina: entOf,
        entradasCaixaOutras: entOut,
        ganhoNosso: (Number(snap.ganho) || 0) + (Number(snap.mao) || 0),
        custoPecas: Math.max(0, (Number(snap.pecas) || 0) - (Number(snap.ganho) || 0)),
        contasReceber: totalPendentesAbertos(db),
        cardsZerados: zerar ? opZ : null,
        criadoEm: agora
    };
    if (typeof montarRegistroFechamento === 'function') {
        var cortePer = montarRegistroFechamento(db, ini, fim, { id: rec.id, criadoEm: agora, porPeriodo: true });
        rec.idsIncluidos = cortePer.idsIncluidos;
        rec.snapshotLancamentos = cortePer.snapshotLancamentos;
        rec.sequenciaCorte = cortePer.sequenciaCorte;
        rec.entradas = cortePer.entradas;
        rec.saidas = cortePer.saidas;
        rec.saldo = cortePer.saldo;
        rec.entradasBalcao = cortePer.entradasBalcao;
        rec.saidasBalcao = cortePer.saidasBalcao;
        rec.saldoBalcao = cortePer.saldoBalcao;
        rec.entradasBanco = cortePer.entradasBanco;
        rec.saidasBanco = cortePer.saidasBanco;
        rec.saldoBanco = cortePer.saldoBanco;
        rec.inicial = cortePer.inicial;
        rec.inicialBalcao = cortePer.inicialBalcao;
        rec.inicialBanco = cortePer.inicialBanco;
        rec.conta = 'ambas';
    }
    db.fechamentosCaixa.push(rec);
    db.caixa.push(montarLancamentoFechamentoCaixa(rec));
    if (zerar) {
        db.caixaConfig = aplicarZerarPaineisAte(db, fim, opZ);
        db.caixaConfig.atualizadoEm = agora;
    }
    if (!db.caixaConfig) db.caixaConfig = getCaixaConfig(db);
    if (typeof aplicarCortePainelFechamento === 'function') aplicarCortePainelFechamento(db, rec);
    else {
        db.caixaConfig.cortePainelIds = rec.idsIncluidos || db.caixaConfig.cortePainelIds;
        if (zerar) db.caixaConfig.cortePainelEm = rec.sequenciaCorte || agora;
    }
    salvarMain(db);
    if (typeof agendarSyncAutomatico === 'function') agendarSyncAutomatico('salvar');
    toast('Fechamento de ' + fmtData(ini) + ' a ' + fmtData(fim) + ' gravado' + (zerar ? '. Zerados: ' + textoCardsZerados(opZ) + '.' : '.'));
    renderCaixa();
    renderCaixaBanco();
    if (typeof renderRelatorioCaixa === 'function') renderRelatorioCaixa();
    atualizarKPIs(carregarMain());
    imprimirFechamentoDia(rec);
    return true;
}
window.fecharCaixaPeriodo = fecharCaixaPeriodo;

function fpAtalhoPeriodo(tipo) {
    var hoje = hojeISO();
    var ym = hoje.slice(0, 7);
    var p = ym.split('-');
    var ult = new Date(Number(p[0]), Number(p[1]), 0).getDate();
    var ini = ym + '-01';
    var fim = ym + '-' + String(ult).padStart(2, '0');
    if (tipo === '1a15') fim = ym + '-15';
    else if (tipo === '16afim') ini = ym + '-16';
    else if (tipo === 'hoje') { ini = hoje; fim = hoje; }
    document.getElementById('fpIni').value = ini;
    document.getElementById('fpFim').value = fim;
    atualizarPreviaFecharPeriodo();
}

function atualizarPreviaFecharPeriodo() {
    var el = document.getElementById('fpPrevia');
    if (!el) return;
    var ini = dataISODia(document.getElementById('fpIni').value);
    var fim = dataISODia(document.getElementById('fpFim').value);
    if (!ini || !fim || ini > fim) { el.textContent = 'Escolha o dia inicial e o final.'; return; }
    var t = totaisCaixaPeriodo(carregarMain(), ini, fim);
    el.innerHTML = 'Entradas: <strong>' + moeda(t.balcao.entradas + t.banco.entradas) + '</strong> · ' +
        'Saídas: <strong>' + moeda(t.balcao.saidas + t.banco.saidas) + '</strong> · ' +
        'Saldo: <strong>' + moeda(t.balcao.saldo + t.banco.saldo) + '</strong>';
}

function abrirModalFecharPeriodo() {
    var m = document.getElementById('modalFecharPeriodo');
    if (!m) return;
    fpAtalhoPeriodo(Number(hojeISO().slice(8, 10)) <= 15 ? '1a15' : '16afim');
    m.classList.add('aberto');
}

(function ligarFecharPeriodo() {
    var m = document.getElementById('modalFecharPeriodo');
    if (!m) return;
    var fechar = function () { m.classList.remove('aberto'); };
    m.addEventListener('click', function (e) { if (e.target === m) fechar(); });
    m.querySelectorAll('[data-fp-atalho]').forEach(function (b) {
        b.addEventListener('click', function () { fpAtalhoPeriodo(b.getAttribute('data-fp-atalho')); });
    });
    ['fpIni', 'fpFim'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.addEventListener('change', atualizarPreviaFecharPeriodo);
    });
    document.getElementById('btnFpCancelar').addEventListener('click', fechar);
    document.getElementById('btnFpConfirmar').addEventListener('click', function () {
        var ok = fecharCaixaPeriodo(
            document.getElementById('fpIni').value,
            document.getElementById('fpFim').value,
            lerCardsZerar('fpZerarCards')
        );
        if (ok) fechar();
    });
    var bI = document.getElementById('btnInicioFecharPeriodo');
    if (bI) bI.addEventListener('click', abrirModalFecharPeriodo);
    var bF = document.getElementById('btnInicioFecharCaixa');
    if (bF) bF.addEventListener('click', abrirModalFecharCaixa);

    var mc = document.getElementById('modalFecharCaixa');
    if (!mc) return;
    var fecharMc = function () { mc.classList.remove('aberto'); };
    mc.addEventListener('click', function (e) { if (e.target === mc) fecharMc(); });
    document.getElementById('btnFcCancelar').addEventListener('click', fecharMc);
    document.getElementById('btnFcConfirmar').addEventListener('click', function () {
        var op = lerCardsZerar('fcZerarCards');
        fecharMc();
        fecharCaixaDoDia(op);
    });
})();

function lerCardsZerar(idBox) {
    var op = {};
    CARDS_ZERAR_PAINEL.forEach(function (k) { op[k] = false; });
    var box = document.getElementById(idBox);
    if (box) box.querySelectorAll('[data-zerar]').forEach(function (c) { op[c.getAttribute('data-zerar')] = c.checked; });
    return op;
}

function abrirModalFecharCaixa() {
    var m = document.getElementById('modalFecharCaixa');
    if (!m) { fecharCaixaDoDia(); return; }
    var db = carregarMain();
    var p = totaisPainelCaixa(db);
    var prev = document.getElementById('fcPrevia');
    if (prev) {
        prev.innerHTML = 'Aberto agora — Entradas: <strong>' + moeda(p.balcao.entradas + p.banco.entradas) + '</strong> · ' +
            'Saídas: <strong>' + moeda(p.balcao.saidas + p.banco.saidas) + '</strong> · ' +
            'Saldo: <strong>' + moeda(p.balcao.saldo + p.banco.saldo) + '</strong>';
    }
    m.querySelectorAll('[data-zerar]').forEach(function (c) { c.checked = true; });
    m.classList.add('aberto');
}
window.abrirModalFecharCaixa = abrirModalFecharCaixa;

function htmlCorpoFechamentoCaixa(f) {
    if (!f) return '';
    f = enriquecerFechamentoParaRelatorio(f);
    var iniB = f.inicialBalcao != null ? f.inicialBalcao : f.inicial;
    var entB = f.entradasBalcao != null ? f.entradasBalcao : f.entradas;
    var saiB = f.saidasBalcao != null ? f.saidasBalcao : f.saidas;
    var salB = f.saldoBalcao != null ? f.saldoBalcao : f.saldo;
    var pecas = Number(f.pecasBruto) || 0;
    var mao = Number(f.maoObra) || 0;
    var ganho = Number(f.ganhoPecas) || 0;
    var totOf = f.totalOficina != null ? Number(f.totalOficina) : (pecas + mao);
    var linhas = f.linhasOficina || [];
    if (linhas.length) {
        pecas = 0; mao = 0; ganho = 0; totOf = 0;
        linhas.forEach(function (l) {
            pecas += Number(l.pecas) || 0;
            mao += Number(l.mao) || 0;
            ganho += Number(l.ganho) || 0;
            totOf += Number(l.total) || ((Number(l.pecas) || 0) + (Number(l.mao) || 0));
        });
    }
    var entCxOf = f.entradasCaixaOficina || [];
    var entCxOut = f.entradasCaixaOutras || [];
    var somaEntOf = entCxOf.reduce(function (s, x) { return s + (Number(x.valor) || 0); }, 0);
    var somaEntOut = entCxOut.reduce(function (s, x) { return s + (Number(x.valor) || 0); }, 0);
    var totEnt = Number(f.entradas) || 0;
    var dif = totEnt - totOf;

    function bloco(titulo, pares) {
        var h = titulo
            ? '<h3 style="margin:16px 0 8px;border-bottom:2px solid #0d3b66;padding-bottom:4px">' + titulo + '</h3>'
            : '';
        return h + pares.map(function (p) {
            return '<div class="l" style="display:flex;justify-content:space-between;gap:16px;margin:6px 0;' +
                (p[2] ? 'font-weight:800;font-size:1.05em' : '') + '">' +
                '<span>' + p[0] + '</span><b>' + moeda(p[1]) + '</b></div>';
        }).join('');
    }
    function tabela(cols, rows, rodape) {
        if (!rows || !rows.length) {
            return '<p class="muted" style="margin:6px 0 12px">Nenhum item neste período.</p>';
        }
        var h = '<table style="width:100%;border-collapse:collapse;font-size:9pt;margin:6px 0 14px">';
        h += '<thead><tr>';
        cols.forEach(function (c) {
            h += '<th style="text-align:' + (c.num ? 'right' : 'left') +
                ';border-bottom:2px solid #0d3b66;padding:4px 6px">' + c.t + '</th>';
        });
        h += '</tr></thead><tbody>';
        rows.forEach(function (r) {
            h += '<tr>';
            cols.forEach(function (c) {
                var v = r[c.k];
                h += '<td style="text-align:' + (c.num ? 'right' : 'left') +
                    ';border-bottom:1px solid #ddd;padding:3px 6px">' +
                    (c.num ? moeda(v) : esc(v == null || v === '' ? '—' : String(v))) + '</td>';
            });
            h += '</tr>';
        });
        h += '</tbody>';
        if (rodape && rodape.length) {
            h += '<tfoot>';
            rodape.forEach(function (r) {
                h += '<tr>';
                cols.forEach(function (c, i) {
                    var v = r[c.k];
                    h += '<td style="text-align:' + (c.num ? 'right' : 'left') +
                        ';border-top:2px solid #0d3b66;padding:4px 6px;font-weight:800">' +
                        (i === 0 && r.label != null ? esc(r.label) : (c.num ? moeda(v || 0) : '')) +
                        '</td>';
                });
                h += '</tr>';
            });
            h += '</tfoot>';
        }
        h += '</table>';
        return h;
    }

    var html = '';
    if (f.periodoDe && f.periodoAte) {
        html += '<p>Período aberto: <b>' + esc(fmtData(f.periodoDe)) + '</b> a <b>' + esc(fmtData(f.periodoAte)) + '</b></p>';
    }
    html += bloco('Caixa / Balcão', [
        ['Caixa inicial', iniB],
        ['Entradas', entB],
        ['Saídas', saiB],
        ['Balanço do dia', salB, true]
    ]);
    html += bloco('Digital / Banco', [
        ['Saldo inicial', f.inicialBanco || 0],
        ['Entradas', f.entradasBanco || 0],
        ['Saídas', f.saidasBanco || 0],
        ['Saldo', f.saldoBanco || 0, true]
    ]);
    html += bloco('Total fechado', [
        ['Entradas', totEnt, true],
        ['Saídas', f.saidas],
        ['Balanço do dia', f.saldo, true]
    ]);

    html += '<h3 style="margin:16px 0 8px;border-bottom:2px solid #0d3b66;padding-bottom:4px">Oficina no fechamento</h3>';
    html += '<p style="margin:0 0 8px;font-size:9.5pt;color:#444">Peças + mão de obra é o que a oficina cobrou. ' +
        '<b>Ganho em peças</b> é lucro (já está dentro do valor das peças — não soma de novo nas entradas).</p>';
    html += bloco('', [
        ['Peças (venda)', pecas],
        ['Mão de obra', mao],
        ['Total oficina (peças + mão de obra)', totOf, true],
        ['Ganho em peças (lucro, já incluso nas peças)', ganho]
    ]);

    html += '<h3 style="margin:16px 0 8px;border-bottom:2px solid #0d3b66;padding-bottom:4px">Discriminação da oficina (OS e vendas pagas)</h3>';
    html += tabela(
        [
            { k: 'dataFmt', t: 'Data' },
            { k: 'doc', t: 'Doc' },
            { k: 'cliente', t: 'Cliente' },
            { k: 'pecas', t: 'Peças', num: true },
            { k: 'mao', t: 'Mão de obra', num: true },
            { k: 'ganho', t: 'Ganho peças', num: true },
            { k: 'total', t: 'Total cobrado', num: true }
        ],
        linhas.map(function (l) {
            var doc = l.origem === 'VENDA'
                ? ('Venda' + (l.numero != null && l.numero !== '' ? ' Nº ' + l.numero : ''))
                : ('OS' + (l.placa ? ' ' + String(l.placa).toUpperCase() : ''));
            return {
                dataFmt: fmtData(l.data) || l.data || '—',
                doc: doc,
                cliente: l.cliente || '—',
                pecas: l.pecas,
                mao: l.mao,
                ganho: l.ganho,
                total: l.total
            };
        }),
        [{ label: 'TOTAL OFICINA', pecas: pecas, mao: mao, ganho: ganho, total: totOf }]
    );

    html += '<h3 style="margin:16px 0 8px;border-bottom:2px solid #0d3b66;padding-bottom:4px">Conferência com as entradas</h3>';
    html += bloco('', [
        ['Total oficina (peças + mão de obra)', totOf, true],
        ['Entradas de OS/venda no caixa', somaEntOf],
        ['Outras entradas (não OS/venda)', somaEntOut],
        ['Total de entradas do caixa', totEnt, true],
        ['Diferença (entradas − oficina)', dif]
    ]);
    if (Math.abs(dif) > 0.05) {
        html += '<p style="margin:0 0 10px;font-size:9.5pt;color:#444">A diferença são outras entradas, desconto, entrada parcial ou lançamento que não é OS/venda. Veja a lista abaixo.</p>';
    } else {
        html += '<p style="margin:0 0 10px;font-size:9.5pt;color:#1e7a3a"><b>Oficina bate com as entradas.</b></p>';
    }

    if (entCxOut.length) {
        html += '<h3 style="margin:16px 0 8px;border-bottom:2px solid #0d3b66;padding-bottom:4px">Outras entradas (não OS/venda)</h3>';
        html += tabela(
            [
                { k: 'dataFmt', t: 'Data' },
                { k: 'canal', t: 'Canal' },
                { k: 'desc', t: 'Descrição' },
                { k: 'forma', t: 'Forma' },
                { k: 'valor', t: 'Valor', num: true }
            ],
            entCxOut.map(function (x) {
                return {
                    dataFmt: fmtData(x.data) || x.data || '—',
                    canal: x.canal || '—',
                    desc: x.desc || '—',
                    forma: x.forma || '—',
                    valor: x.valor
                };
            }),
            [{ label: 'TOTAL OUTRAS', valor: somaEntOut }]
        );
    }

    html += '<p style="margin-top:18px;color:#666;font-size:12px">Gerado em ' +
        esc(new Date().toLocaleString('pt-BR')) +
        ' · Os documentos do mês ficam no Relatório Caixa.</p>';
    return html;
}

function htmlDocumentoFechamento(f) {
    if (!f) return '';
    var emp = (typeof getEmpresa === 'function') ? getEmpresa() : {};
    if (typeof htmlCabecalhoNotaEmpresa === 'function') {
        return '<div class="nota-espelho">' +
            htmlCabecalhoNotaEmpresa(emp,
                '<div class="nota-sub nota-titulo-espelho">Fechamento de caixa · ' + esc(fmtData(f.data)) + '</div>'
            ) +
            htmlCorpoFechamentoCaixa(f) +
            '</div>';
    }
    return '<h1>' + esc((emp && emp.nome) || 'Joninha Suspensões') + '</h1>' +
        '<h2>Fechamento de caixa — ' + esc(fmtData(f.data)) + '</h2>' +
        htmlCorpoFechamentoCaixa(f);
}

function verFechamentoDia(f) {
    if (!f) return;
    abrirVisualizacaoRelatorio('Fechamento · ' + fmtData(f.data), htmlDocumentoFechamento(f));
}

function imprimirFechamentoDia(f) {
    if (!f) return;
    var html = htmlDocumentoFechamento(f);
    if (typeof executarImpressaoHtml === 'function') {
        executarImpressaoHtml(html);
        return;
    }
    var doc = '<html><head><title>Fechamento ' + esc(f.data) + '</title><style>body{font-family:Segoe UI,sans-serif;padding:24px} h1{margin:0 0 8px} .l{margin:6px 0} h3{margin:16px 0 6px}</style></head><body>';
    doc += html + '</body></html>';
    var w = window.open('', '_blank');
    if (!w) return;
    w.document.write(doc);
    w.document.close();
    if (typeof inserirBarraFecharImpressao === 'function') inserirBarraFecharImpressao(w);
    setTimeout(function () { try { w.print(); } catch (e) {} }, 300);
}

