'use strict';
/* Joninha — funcionários / comissões / pagamentos (etapa 2.2) */

/* ---------- Pagamento funcionários (Modo Interno) ---------- */
function inicioFimSemana(isoDate) {
    var d = new Date((isoDate || hojeISO()) + 'T12:00:00');
    if (isNaN(d.getTime())) d = new Date();
    var dia = d.getDay(); /* 0=dom */
    var diffSeg = dia === 0 ? -6 : 1 - dia;
    var seg = new Date(d);
    seg.setDate(d.getDate() + diffSeg);
    var dom = new Date(seg);
    dom.setDate(seg.getDate() + 6);
    function ymd(x) {
        return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
    }
    return { inicio: ymd(seg), fim: ymd(dom) };
}

function rotuloSemana(isoDate) {
    var s = inicioFimSemana(isoDate);
    function ddmm(iso) {
        var p = String(iso).split('-');
        return (p[2] || '') + '/' + (p[1] || '');
    }
    return ddmm(s.inicio) + ' a ' + ddmm(s.fim);
}

function comCanalInterno(fn) {
    var antes = canalVendas;
    canalVendas = 'interno';
    atualizarBadgeCanal();
    try {
        return fn();
    } finally {
        canalVendas = antes;
        atualizarBadgeCanal();
    }
}

function lerPctsComissaoFormFunc() {
    function n(id, fallback) {
        var el = document.getElementById(id);
        var v = el ? Number(el.value) : NaN;
        if (isNaN(v) || v < 0) v = fallback;
        return v;
    }
    function nMoeda(id) {
        var el = document.getElementById(id);
        if (!el) return 0;
        var v = typeof parseMoeda === 'function'
            ? parseMoeda(el.value)
            : Number(String(el.value || '').replace(/\./g, '').replace(',', '.'));
        if (isNaN(v) || v < 0) v = 0;
        return +Number(v).toFixed(2);
    }
    var alin = n('pfComissaoAlinhamento', 0);
    var serv = n('pfComissaoServico', 0);
    var amort = n('pfComissaoAmortecedor', 0);
    var amortOrig = nMoeda('pfComissaoAmortecedorOriginal');
    var amortOrig2 = nMoeda('pfComissaoAmortecedorOriginal2');
    return {
        comissaoAlinhamentoPct: alin,
        comissaoServicoPct: serv,
        comissaoAmortecedorPct: amort,
        comissaoAmortecedorOriginalValor: amortOrig,
        comissaoAmortecedorOriginalValor2: amortOrig2,
        comissaoPct: serv
    };
}

function txtMoedaCampo(v) {
    var n = Number(v);
    if (isNaN(n) || n <= 0) return '';
    return n.toFixed(2).replace('.', ',');
}

function lerDadosPontoFormFunc() {
    function moedaCampo(id) {
        var el = document.getElementById(id);
        var v = el ? parseMoeda(el.value) : 0;
        return v > 0 ? +Number(v).toFixed(2) : 0;
    }
    var dia = Number((document.getElementById('pfDiaPagFunc') || {}).value) || 0;
    var tol = Number((document.getElementById('pfToleranciaFunc') || {}).value);
    return {
        salario: moedaCampo('pfSalarioFunc'),
        diaPagamento: dia >= 1 && dia <= 31 ? dia : 0,
        horaEntrada: (document.getElementById('pfHoraEntradaFunc') || {}).value || '',
        toleranciaMin: isNaN(tol) || tol < 0 ? 0 : tol,
        descontoFalta: moedaCampo('pfDescFaltaFunc'),
        descontoAtrasoHora: moedaCampo('pfDescAtrasoFunc')
    };
}

function preencherDadosPontoFormFunc(f) {
    f = f || {};
    var set = function (id, v) { var el = document.getElementById(id); if (el) el.value = v; };
    set('pfSalarioFunc', txtMoedaCampo(f.salario));
    set('pfDiaPagFunc', f.diaPagamento ? String(f.diaPagamento) : '');
    set('pfHoraEntradaFunc', f.horaEntrada || '08:00');
    set('pfToleranciaFunc', f.toleranciaMin != null ? String(f.toleranciaMin) : '10');
    set('pfDescFaltaFunc', txtMoedaCampo(f.descontoFalta));
    set('pfDescAtrasoFunc', txtMoedaCampo(f.descontoAtrasoHora));
}

(function encherDiasPagamentoFunc() {
    var sel = document.getElementById('pfDiaPagFunc');
    if (!sel) return;
    var h = '<option value="">— escolher —</option>';
    for (var d = 1; d <= 31; d++) {
        h += '<option value="' + d + '">Dia ' + String(d).padStart(2, '0') + (d >= 29 ? ' (ou último dia do mês)' : '') + '</option>';
    }
    sel.innerHTML = h;
})();

function limparFormFuncionario() {
    document.getElementById('formFuncionario').reset();
    preencherDadosPontoFormFunc(null);
    document.getElementById('pfFuncEditId').value = '';
    document.getElementById('pfAtivoFunc').checked = true;
    var dtEnt = document.getElementById('pfDataEntradaFunc');
    if (dtEnt) {
        if (typeof hojeISO === 'function') dtEnt.value = hojeISO();
        else {
            var d = new Date();
            dtEnt.value = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        }
    }
    var a = document.getElementById('pfComissaoAlinhamento');
    var s = document.getElementById('pfComissaoServico');
    var m = document.getElementById('pfComissaoAmortecedor');
    var o = document.getElementById('pfComissaoAmortecedorOriginal');
    var o2 = document.getElementById('pfComissaoAmortecedorOriginal2');
    if (a) a.value = 30;
    if (s) s.value = 40;
    if (m) m.value = 50;
    if (o) o.value = '';
    if (o2) o2.value = '';
    var pctEl = document.getElementById('pfComissaoPct');
    if (pctEl) pctEl.value = 40;
    var pinEl = document.getElementById('pfPinFunc');
    if (pinEl) { pinEl.value = ''; pinEl.placeholder = 'Ex: 1234'; }
    document.getElementById('btnCancelarFunc').style.display = 'none';
    document.getElementById('btnSalvarFunc').textContent = 'Salvar funcionário';
}

(function initDataEntradaFuncNovo() {
    var el = document.getElementById('pfDataEntradaFunc');
    if (!el || el.value) return;
    if (typeof hojeISO === 'function') {
        el.value = hojeISO();
        return;
    }
    var d = new Date();
    el.value = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
})();

function preencherFormFuncionario(f) {
    if (!f) return;
    document.getElementById('pfFuncEditId').value = f.id;
    document.getElementById('pfNomeFunc').value = f.nome || '';
    document.getElementById('pfTelFunc').value = f.telefone || '';
    document.getElementById('pfCargoFunc').value = f.cargo || '';
    document.getElementById('pfObsFunc').value = f.obs || '';
    document.getElementById('pfAtivoFunc').checked = f.ativo !== false;
    var dtEnt = document.getElementById('pfDataEntradaFunc');
    if (dtEnt) {
        dtEnt.value = String(f.dataEntrada || f.criadoEm || '').slice(0, 10);
    }
    preencherDadosPontoFormFunc(f);
    var a = document.getElementById('pfComissaoAlinhamento');
    var s = document.getElementById('pfComissaoServico');
    var m = document.getElementById('pfComissaoAmortecedor');
    var o = document.getElementById('pfComissaoAmortecedorOriginal');
    var o2 = document.getElementById('pfComissaoAmortecedorOriginal2');
    if (a) a.value = f.comissaoAlinhamentoPct != null && f.comissaoAlinhamentoPct !== '' ? f.comissaoAlinhamentoPct : (f.comissaoPct != null ? f.comissaoPct : '');
    if (s) s.value = f.comissaoServicoPct != null && f.comissaoServicoPct !== '' ? f.comissaoServicoPct : (f.comissaoPct != null ? f.comissaoPct : '');
    if (m) m.value = f.comissaoAmortecedorPct != null && f.comissaoAmortecedorPct !== '' ? f.comissaoAmortecedorPct : (f.comissaoPct != null ? f.comissaoPct : '');
    function txtRs(v) {
        var n = Number(v);
        if (isNaN(n) || n <= 0) return '';
        return String(n).replace('.', ',');
    }
    if (o) o.value = txtRs(f.comissaoAmortecedorOriginalValor);
    if (o2) o2.value = txtRs(f.comissaoAmortecedorOriginalValor2);
    var pctEl = document.getElementById('pfComissaoPct');
    if (pctEl) pctEl.value = f.comissaoServicoPct != null && f.comissaoServicoPct !== '' ? f.comissaoServicoPct : (f.comissaoPct != null ? f.comissaoPct : '');
    var pinEl = document.getElementById('pfPinFunc');
    if (pinEl) pinEl.value = '';
    if (pinEl) pinEl.placeholder = f.pin ? 'PIN já definido (deixe em branco para manter)' : 'Ex: 1234';
    document.getElementById('btnCancelarFunc').style.display = '';
    document.getElementById('btnSalvarFunc').textContent = 'Salvar alterações';
}

function abrirEdicaoFuncionario(id) {
    comCanalInterno(function () {
        var db = carregar();
        var f = (db.funcionarios || []).find(function (x) { return x.id === id; });
        if (!f) { toast('Funcionário não encontrado.'); return; }
        preencherFormFuncionario(f);
    });
    abrirPainel('painelFuncionarios', document.querySelector('.nav-btn[data-panel="painelFuncionarios"]'));
    setTimeout(function () {
        var el = document.getElementById('pfNomeFunc');
        if (el) el.focus();
    }, 80);
}

function excluirFuncionarioPorId(id) {
    if (!id) return;
    if (typeof sessaoEhFuncionario === 'function' && sessaoEhFuncionario()) {
        toast('Funcionário não altera cadastro nem papel.');
        return;
    }
    if (!confirm('Excluir este funcionário? Histórico de pagamentos e vendas permanece.')) return;
    var idStr = String(id);
    comCanalInterno(function () {
        var db = carregar();
        marcarExcluido(db, 'funcionarios', idStr);
        db.funcionarios = (db.funcionarios || []).filter(function (f) {
            return f && String(f.id) !== idStr;
        });
        salvar(db);
        toast('Funcionário removido.');
        var editEl = document.getElementById('pfFuncEditId');
        if (editEl && String(editEl.value) === idStr) limparFormFuncionario();
    });
    /* Garante também no STORAGE_INTERNO direto (fonte dos logins/sync) */
    try {
        var lista = listarFuncionariosInterno().filter(function (f) {
            return f && String(f.id) !== idStr;
        });
        salvarFuncionariosInterno(lista);
        if (typeof sincronizarMapaLoginsFuncLimpo === 'function') sincronizarMapaLoginsFuncLimpo();
    } catch (eLimpa) { /* ok */ }
    /* Marca exclusão no banco oficial para o sync não ressuscitar */
    try {
        var main = carregarMain();
        marcarExcluido(main, 'funcionarios', idStr);
        main.funcionarios = (main.funcionarios || []).filter(function (f) {
            return f && String(f.id) !== idStr;
        });
        salvarMain(main);
    } catch (eMain) { /* ok */ }

    fecharModalVerFuncionario();
    renderListaFuncionarios();
    renderPagFuncionarios();
    if (typeof preencherSelectFuncionariosVenda === 'function') preencherSelectFuncionariosVenda();
    if (typeof preencherSelectMaoFunc === 'function') preencherSelectMaoFunc();
    if (typeof preencherSelectMecanicoVenda === 'function') preencherSelectMecanicoVenda();

    /* Empurra lista sem o excluído + mapa de exclusões para a nuvem */
    if (typeof agendarSyncAutomatico === 'function') agendarSyncAutomatico('excluir-funcionario');
    if (typeof enviarLoginsFuncNuvem === 'function') {
        enviarLoginsFuncNuvem({ permitirVazio: true }).catch(function () { /* offline */ });
    }
}

var _verFuncIdAtual = null;

function fecharModalVerFuncionario() {
    var m = document.getElementById('modalVerFuncionario');
    if (m) m.classList.remove('aberto');
    _verFuncIdAtual = null;
}

function abrirModalVerFuncionario(id) {
    comCanalInterno(function () {
        var db = carregar();
        var f = (db.funcionarios || []).find(function (x) { return x.id === id; });
        if (!f) { toast('Funcionário não encontrado.'); return; }
        _verFuncIdAtual = f.id;
        var leg = f.comissaoPct != null ? Number(f.comissaoPct) : 0;
        var alin = f.comissaoAlinhamentoPct != null ? Number(f.comissaoAlinhamentoPct) : leg;
        var serv = f.comissaoServicoPct != null ? Number(f.comissaoServicoPct) : leg;
        var amort = f.comissaoAmortecedorPct != null ? Number(f.comissaoAmortecedorPct) : leg;
        var amortOrig = f.comissaoAmortecedorOriginalValor != null ? Number(f.comissaoAmortecedorOriginalValor) : 0;
        var amortOrig2 = f.comissaoAmortecedorOriginalValor2 != null ? Number(f.comissaoAmortecedorOriginalValor2) : 0;
        if (isNaN(amortOrig) || amortOrig < 0) amortOrig = 0;
        if (isNaN(amortOrig2) || amortOrig2 < 0) amortOrig2 = 0;
        var ativo = f.ativo !== false;
        document.getElementById('modalVerFuncTitulo').textContent = f.nome || 'Funcionário';
        document.getElementById('modalVerFuncCorpo').innerHTML =
            '<div class="grid" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
            '<div><span class="lbl" style="color:#9a9aa3;font-size:0.7rem">NOME</span><div>' + esc(f.nome || '—') + '</div></div>' +
            '<div><span class="lbl" style="color:#9a9aa3;font-size:0.7rem">TELEFONE</span><div>' + esc(f.telefone || '—') + '</div></div>' +
            '<div><span class="lbl" style="color:#9a9aa3;font-size:0.7rem">CARGO</span><div>' + esc(f.cargo || '—') + '</div></div>' +
            '<div><span class="lbl" style="color:#9a9aa3;font-size:0.7rem">DATA DE ENTRADA</span><div>' + esc((typeof fmtData === 'function' ? fmtData(f.dataEntrada || f.criadoEm) : (f.dataEntrada || '—'))) + '</div></div>' +
            '<div><span class="lbl" style="color:#9a9aa3;font-size:0.7rem">MO ALINHAMENTO</span><div>' + esc(String(alin)) + '%</div></div>' +
            '<div><span class="lbl" style="color:#9a9aa3;font-size:0.7rem">MO SERVIÇO</span><div>' + esc(String(serv)) + '%</div></div>' +
            '<div><span class="lbl" style="color:#9a9aa3;font-size:0.7rem">MO AMORTECEDOR</span><div>' + esc(String(amort)) + '%</div></div>' +
            '<div><span class="lbl" style="color:#9a9aa3;font-size:0.7rem">MO AMORTECEDOR ORIGINAL 1</span><div>' + moeda(amortOrig) + '</div></div>' +
            '<div><span class="lbl" style="color:#9a9aa3;font-size:0.7rem">MO REBAIXADOS</span><div>' + moeda(amortOrig2) + '</div></div>' +
            '<div><span class="lbl" style="color:#9a9aa3;font-size:0.7rem">STATUS</span><div style="color:' + (ativo ? '#2ecc71' : '#e74c3c') + '">' + (ativo ? 'Ativo' : 'Inativo') + '</div></div>' +
            '<div><span class="lbl" style="color:#9a9aa3;font-size:0.7rem">SALÁRIO</span><div>' + moeda(Number(f.salario) || 0) + '</div></div>' +
            '<div><span class="lbl" style="color:#9a9aa3;font-size:0.7rem">DIA DO PAGAMENTO</span><div>' + (f.diaPagamento ? 'Dia ' + esc(String(f.diaPagamento)) : '—') + '</div></div>' +
            '<div><span class="lbl" style="color:#9a9aa3;font-size:0.7rem">HORÁRIO DE ENTRADA</span><div>' + esc(f.horaEntrada || '—') + '</div></div>' +
            '<div><span class="lbl" style="color:#9a9aa3;font-size:0.7rem">PIN</span><div>' + (f.pin ? 'Definido' : 'Não definido') + '</div></div>' +
            '<div style="grid-column:1/-1"><span class="lbl" style="color:#9a9aa3;font-size:0.7rem">OBSERVAÇÃO</span><div>' + esc(f.obs || '—') + '</div></div>' +
            '<div><span class="lbl" style="color:#9a9aa3;font-size:0.7rem">CADASTRADO EM</span><div>' + esc(fmtData(f.criadoEm) || '—') + '</div></div>' +
            '<div><span class="lbl" style="color:#9a9aa3;font-size:0.7rem">ATUALIZADO EM</span><div>' + esc(fmtData(f.atualizadoEm) || '—') + '</div></div>' +
            '</div>';
        document.getElementById('modalVerFuncionario').classList.add('aberto');
    });
}

function renderCadastroFuncionarios() {
    /* painel só do formulário — lista fica em Funcionários Cadastrados */
}

function atualizarTelasFuncionarios() {
    try { renderListaFuncionarios(); } catch (e1) { /* ok */ }
    try { renderPagFuncionarios(); } catch (e2) { /* ok */ }
    try { renderComissoes(); } catch (e3) { /* ok */ }
    try { if (typeof preencherSelectMaoFunc === 'function') preencherSelectMaoFunc(); } catch (e4) { /* ok */ }
    try { if (typeof preencherSelectMecanicoVenda === 'function') preencherSelectMecanicoVenda(); } catch (e4b) { /* ok */ }
    try { if (typeof preencherSelectFuncionariosVenda === 'function') preencherSelectFuncionariosVenda(); } catch (e5) { /* ok */ }
    try { if (typeof renderLoginsFuncCfg === 'function') renderLoginsFuncCfg(); } catch (e6) { /* ok */ }
    try { if (typeof preencherSelectLoginFunc === 'function') preencherSelectLoginFunc(); } catch (e7) { /* ok */ }
}
window.atualizarTelasFuncionarios = atualizarTelasFuncionarios;

var _funcUiTimer = null;
var _funcUiPuxando = false;
function agendarAtualizarTelasFuncionarios() {
    atualizarTelasFuncionarios();
    clearTimeout(_funcUiTimer);
    _funcUiTimer = setTimeout(atualizarTelasFuncionarios, 700);
    if (_funcUiPuxando) return;
    if (typeof baixarBaseNuvemSilencioso !== 'function') return;
    _funcUiPuxando = true;
    baixarBaseNuvemSilencioso().then(function (base) {
        if (base && base.funcionarios && base.funcionarios.length &&
            typeof aplicarFuncionariosDaNuvem === 'function') {
            aplicarFuncionariosDaNuvem(base.funcionarios);
        }
        atualizarTelasFuncionarios();
    }).catch(function () {
        atualizarTelasFuncionarios();
    }).then(function () {
        _funcUiPuxando = false;
    });
}
window.agendarAtualizarTelasFuncionarios = agendarAtualizarTelasFuncionarios;

function renderListaFuncionarios() {
    var panel = document.getElementById('painelListaFuncionarios');
    if (!panel) return;
    comCanalInterno(function () {
        var db = carregar();
        var q = ((document.getElementById('buscaFuncionario') && document.getElementById('buscaFuncionario').value) || '').trim().toLowerCase();
        var base = (typeof listarFuncionariosParaSelect === 'function')
            ? listarFuncionariosParaSelect(false)
            : listarFuncionariosOrdenados(db, false);
        var funcs = base.filter(function (f) {
            if (!q) return true;
            return [f.nome, f.telefone, f.cargo, f.obs, f.dataEntrada].join(' ').toLowerCase().indexOf(q) >= 0;
        });
        var tb = document.getElementById('tabelaFuncionarios');
        var vaz = document.getElementById('listaFuncionariosVazia');
        if (!tb) return;
        if (!funcs.length) {
            tb.innerHTML = '';
            if (vaz) vaz.style.display = 'block';
        } else {
            if (vaz) vaz.style.display = 'none';
            tb.innerHTML = funcs.map(function (f) {
                var ativo = f.ativo !== false;
                var leg = f.comissaoPct != null ? Number(f.comissaoPct) : 0;
                var alin = f.comissaoAlinhamentoPct != null ? Number(f.comissaoAlinhamentoPct) : leg;
                var serv = f.comissaoServicoPct != null ? Number(f.comissaoServicoPct) : leg;
                var amort = f.comissaoAmortecedorPct != null ? Number(f.comissaoAmortecedorPct) : leg;
                var amortOrig = f.comissaoAmortecedorOriginalValor != null ? Number(f.comissaoAmortecedorOriginalValor) : 0;
                var amortOrig2 = f.comissaoAmortecedorOriginalValor2 != null ? Number(f.comissaoAmortecedorOriginalValor2) : 0;
                if (isNaN(amortOrig) || amortOrig < 0) amortOrig = 0;
                if (isNaN(amortOrig2) || amortOrig2 < 0) amortOrig2 = 0;
                return '<tr>' +
                    '<td style="color:#fff;font-weight:800">' + esc(f.nome || '—') + '</td>' +
                    '<td style="color:#fff;font-weight:700">' + esc(f.telefone || '—') + '</td>' +
                    '<td style="color:#fff;font-weight:700">' + esc(f.cargo || '—') + '</td>' +
                    '<td style="color:#fff;font-weight:700">' + esc((typeof fmtData === 'function' ? fmtData(f.dataEntrada) : f.dataEntrada) || '—') + '</td>' +
                    '<td style="color:#fff;font-weight:800">' + esc(String(alin)) + '%</td>' +
                    '<td style="color:#fff;font-weight:800">' + esc(String(serv)) + '%</td>' +
                    '<td style="color:#fff;font-weight:800">' + esc(String(amort)) + '%</td>' +
                    '<td style="color:#fff;font-weight:800">' + moeda(amortOrig) + '</td>' +
                    '<td style="color:#fff;font-weight:800">' + moeda(amortOrig2) + '</td>' +
                    '<td>' + (ativo
                        ? '<span style="color:#2ecc71;font-weight:700">Ativo</span>'
                        : '<span style="color:#e74c3c;font-weight:700">Inativo</span>') + '</td>' +
                    '<td class="actions" style="white-space:nowrap">' +
                    '<button type="button" class="btn btn-ver" data-ver-func="' + esc(f.id) + '" style="padding:4px 8px;font-size:0.78rem">Ver</button> ' +
                    '<button type="button" class="btn btn-secondary" data-ed-func="' + esc(f.id) + '" style="padding:4px 8px;font-size:0.78rem">Editar</button> ' +
                    '<button type="button" class="btn btn-danger" data-excluir-func="' + esc(f.id) + '" style="padding:4px 8px;font-size:0.78rem">Excluir</button>' +
                    '</td></tr>';
            }).join('');
        }
    });
}

function renderPagFuncionarios() {
    var panel = document.getElementById('painelPagFuncionarios');
    if (!panel) return;
    comCanalInterno(function () {
        var db = carregar();
        var funcs = listarFuncionariosOrdenados(db, false);
        var pags = (db.pagamentosFuncionarios || []).slice().sort(function (a, b) {
            return String(b.data || b.criadoEm || '').localeCompare(String(a.data || a.criadoEm || ''));
        });

        var sem = inicioFimSemana(hojeISO());
        var mesAtual = hojeISO().slice(0, 7);
        var totSemana = 0;
        var totMes = 0;
        var totGeral = 0;
        pags.forEach(function (p) {
            var v = Number(p.valor) || 0;
            totGeral += v;
            var d = (p.data || '').slice(0, 10);
            if (d >= sem.inicio && d <= sem.fim) totSemana += v;
            if (d.slice(0, 7) === mesAtual) totMes += v;
        });

        document.getElementById('pfQtdFunc').textContent = String(funcs.length);
        document.getElementById('pfSemana').textContent = moeda(totSemana);
        document.getElementById('pfMes').textContent = moeda(totMes);
        document.getElementById('pfTotal').textContent = moeda(totGeral);

        var sel = document.getElementById('pfFuncId');
        var selVal = sel.value;
        sel.innerHTML = '<option value="">Selecione...</option>' + funcs.map(function (f) {
            var st = f.ativo === false ? ' (inativo)' : '';
            return '<option value="' + esc(f.id) + '">' + esc((f.nome || '') + st) + '</option>';
        }).join('');
        if (selVal && funcs.some(function (f) { return f.id === selVal; })) sel.value = selVal;

        var tbF = document.getElementById('tabelaFuncionariosPag');
        var vazF = document.getElementById('listaFuncionariosPagVazia');
        if (tbF && vazF) {
            if (!funcs.length) {
                tbF.innerHTML = '';
                vazF.style.display = 'block';
            } else {
                vazF.style.display = 'none';
                tbF.innerHTML = funcs.map(function (f) {
                    return '<tr><td>' + esc(f.nome || '—') + '</td><td>' + esc(f.cargo || '—') + '</td><td>' +
                        (f.ativo !== false
                            ? '<span style="color:#2ecc71;font-weight:700">Ativo</span>'
                            : '<span style="color:#e74c3c;font-weight:700">Inativo</span>') +
                        '</td></tr>';
                }).join('');
            }
        }

        var q = (document.getElementById('buscaPagFunc').value || '').trim().toLowerCase();
        var filtrados = pags.filter(function (p) {
            if (!q) return true;
            var nome = String(p.funcionarioNome || '').toLowerCase();
            var obs = String(p.obs || '').toLowerCase();
            return nome.indexOf(q) >= 0 || obs.indexOf(q) >= 0;
        });
        var tbP = document.getElementById('tabelaPagFuncionarios');
        var vazP = document.getElementById('listaPagFuncVazia');
        if (!filtrados.length) {
            tbP.innerHTML = '';
            vazP.style.display = 'block';
        } else {
            vazP.style.display = 'none';
            tbP.innerHTML = filtrados.map(function (p) {
                return '<tr>' +
                    '<td>' + esc(fmtData(p.data || p.criadoEm)) + '</td>' +
                    '<td>' + esc(rotuloSemana(p.data || hojeISO())) + '</td>' +
                    '<td>' + esc(p.funcionarioNome || '—') + '</td>' +
                    '<td>' + esc(p.forma || '—') + '</td>' +
                    '<td>' + esc(p.obs || '—') + '</td>' +
                    '<td>' + moeda(p.valor) + '</td>' +
                    '<td><button type="button" class="btn btn-secondary" data-excluir-pag-func="' + esc(p.id) + '" style="padding:4px 8px;font-size:0.8rem">Excluir</button></td>' +
                    '</tr>';
            }).join('');
        }

        var pfData = document.getElementById('pfData');
        if (pfData && !pfData.value) pfData.value = hojeISO();
    });
    if (typeof renderAnotacoesFunc === 'function') {
        try { renderAnotacoesFunc(); } catch (eAn) { console.warn(eAn); }
    }
}

document.getElementById('formFuncionario').addEventListener('submit', function (e) {
    e.preventDefault();
    var nome = textoMaiusculoSalvar(document.getElementById('pfNomeFunc').value);
    var telefone = document.getElementById('pfTelFunc').value.trim();
    var cargo = textoMaiusculoSalvar(document.getElementById('pfCargoFunc').value);
    var obs = document.getElementById('pfObsFunc').value.trim();
    var ativo = document.getElementById('pfAtivoFunc').checked;
    var dataEntrada = String((document.getElementById('pfDataEntradaFunc') && document.getElementById('pfDataEntradaFunc').value) || '').slice(0, 10);
    var pcts = lerPctsComissaoFormFunc();
    var ponto = lerDadosPontoFormFunc();
    var pin = (document.getElementById('pfPinFunc').value || '').trim();
    var editId = document.getElementById('pfFuncEditId').value;
    if (!nome) { toast('Informe o nome do funcionário.'); return; }
    if (!dataEntrada) { toast('Informe a data de entrada na empresa.'); return; }
    comCanalInterno(function () {
        if (typeof sessaoEhFuncionario === 'function' && sessaoEhFuncionario()) {
            toast('Funcionário não altera cadastro nem papel.');
            return;
        }
        var db = carregar();
        if (!db.funcionarios) db.funcionarios = [];
        var existe = db.funcionarios.some(function (f) {
            return String(f.nome || '').toLowerCase() === nome.toLowerCase() && f.id !== editId;
        });
        if (existe) { toast('Já existe funcionário com esse nome.'); return; }
        var agora = new Date().toISOString();
        if (editId) {
            var i = db.funcionarios.findIndex(function (f) { return f.id === editId; });
            if (i < 0) { toast('Funcionário não encontrado.'); return; }
            var prevPin = db.funcionarios[i].pin || '';
            db.funcionarios[i] = Object.assign({}, db.funcionarios[i], ponto, {
                nome: nome,
                telefone: telefone,
                cargo: cargo,
                obs: obs,
                ativo: ativo,
                dataEntrada: dataEntrada,
                comissaoAlinhamentoPct: pcts.comissaoAlinhamentoPct,
                comissaoServicoPct: pcts.comissaoServicoPct,
                comissaoAmortecedorPct: pcts.comissaoAmortecedorPct,
                comissaoAmortecedorOriginalValor: pcts.comissaoAmortecedorOriginalValor,
                comissaoAmortecedorOriginalValor2: pcts.comissaoAmortecedorOriginalValor2,
                comissaoPct: pcts.comissaoPct,
                pin: pin || prevPin,
                atualizadoEm: agora
            });
            toast((ativo ? 'Funcionário atualizado' : 'Funcionário inativo — some da OS / mão de obra') +
                ' — Alinh. ' + pcts.comissaoAlinhamentoPct + '% · Serv. ' + pcts.comissaoServicoPct + '% · Amort. ' + pcts.comissaoAmortecedorPct + '% · Orig.1 ' + moeda(pcts.comissaoAmortecedorOriginalValor) + ' · Rebaixados ' + moeda(pcts.comissaoAmortecedorOriginalValor2) + '.');
        } else {
            db.funcionarios.push(Object.assign({}, ponto, {
                id: uid(),
                nome: nome,
                telefone: telefone,
                cargo: cargo,
                obs: obs,
                ativo: ativo,
                dataEntrada: dataEntrada,
                comissaoAlinhamentoPct: pcts.comissaoAlinhamentoPct,
                comissaoServicoPct: pcts.comissaoServicoPct,
                comissaoAmortecedorPct: pcts.comissaoAmortecedorPct,
                comissaoAmortecedorOriginalValor: pcts.comissaoAmortecedorOriginalValor,
                comissaoAmortecedorOriginalValor2: pcts.comissaoAmortecedorOriginalValor2,
                comissaoPct: pcts.comissaoPct,
                pin: pin,
                criadoEm: agora,
                atualizadoEm: agora
            }));
            toast('Funcionário cadastrado — % por tipo e os dois R$ de amortecedor original salvos.');
        }
        salvar(db);
        var salvo = editId
            ? (db.funcionarios || []).find(function (f) { return f && String(f.id) === String(editId); })
            : (db.funcionarios || [])[(db.funcionarios || []).length - 1];
        if (salvo && salvo.authUid && typeof atualizarAtivoPapelFuncionario === 'function') {
            atualizarAtivoPapelFuncionario(salvo, ativo).catch(function () { /* offline */ });
        }
        limparFormFuncionario();
    });
    renderListaFuncionarios();
    renderPagFuncionarios();
    if (typeof preencherSelectFuncionariosVenda === 'function') preencherSelectFuncionariosVenda();
    if (typeof preencherSelectMaoFunc === 'function') preencherSelectMaoFunc();
    if (typeof preencherSelectMecanicoVenda === 'function') preencherSelectMecanicoVenda();
});

document.getElementById('btnCancelarFunc').addEventListener('click', limparFormFuncionario);
var buscaFuncEl = document.getElementById('buscaFuncionario');
if (buscaFuncEl) buscaFuncEl.addEventListener('input', renderListaFuncionarios);
document.getElementById('btnPagIrCadFunc').addEventListener('click', function () {
    abrirPainel('painelFuncionarios', document.querySelector('.nav-btn[data-panel="painelFuncionarios"]'));
});
document.getElementById('btnVdIrFuncionarios').addEventListener('click', function () {
    abrirPainel('painelFuncionarios', document.querySelector('.nav-btn[data-panel="painelFuncionarios"]'));
});
var btnIrLista = document.getElementById('btnIrListaFunc');
if (btnIrLista) btnIrLista.addEventListener('click', function () {
    abrirPainel('painelListaFuncionarios', document.querySelector('.nav-btn[data-panel="painelListaFuncionarios"]'));
});
var btnListaCad = document.getElementById('btnListaIrCadFunc');
if (btnListaCad) btnListaCad.addEventListener('click', function () {
    limparFormFuncionario();
    abrirPainel('painelFuncionarios', document.querySelector('.nav-btn[data-panel="painelFuncionarios"]'));
});
var btnAtuLista = document.getElementById('btnAtualizarListaFunc');
if (btnAtuLista) btnAtuLista.addEventListener('click', function () {
    if (typeof agendarAtualizarTelasFuncionarios === 'function') agendarAtualizarTelasFuncionarios();
    else renderListaFuncionarios();
});

document.getElementById('btnFecharVerFunc').addEventListener('click', fecharModalVerFuncionario);
document.getElementById('modalVerFuncionario').addEventListener('click', function (e) {
    if (e.target === this) fecharModalVerFuncionario();
});
document.getElementById('btnVerFuncEditar').addEventListener('click', function () {
    var id = _verFuncIdAtual;
    fecharModalVerFuncionario();
    if (id) abrirEdicaoFuncionario(id);
});
document.getElementById('btnVerFuncExcluir').addEventListener('click', function () {
    if (_verFuncIdAtual) excluirFuncionarioPorId(_verFuncIdAtual);
});

document.getElementById('formPagFuncionario').addEventListener('submit', function (e) {
    e.preventDefault();
    var funcId = document.getElementById('pfFuncId').value;
    var data = document.getElementById('pfData').value || hojeISO();
    var valor = parseMoeda(document.getElementById('pfValor').value);
    var forma = document.getElementById('pfForma').value;
    var obs = document.getElementById('pfObs').value.trim();
    if (!funcId) { toast('Selecione o funcionário.'); return; }
    if (!(valor > 0)) { toast('Informe um valor válido.'); return; }
    var semPag = inicioFimSemana(data);
    var dbAviso = (typeof carregarMain === 'function') ? carregarMain() : carregar();
    var emCurso = window._fechamentoComissaoEmCurso;
    if (typeof acharFechamentoComissao === 'function') {
        var jaFec = acharFechamentoComissao(dbAviso, funcId, semPag.inicio, semPag.fim);
        if (jaFec && !(emCurso && String(emCurso.id) === String(jaFec.id))) {
            alert('Comissão deste período já foi fechada em ' + (typeof fmtData === 'function' ? fmtData(jaFec.criadoEm) : jaFec.criadoEm) + '. O pagamento não foi repetido.');
            return;
        }
        if (!jaFec && typeof fecharComissaoPeriodo === 'function') {
            var fecNovo = fecharComissaoPeriodo(dbAviso, { funcionarioId: funcId, inicio: semPag.inicio, fim: semPag.fim });
            if (!fecNovo.ok) {
                alert((fecNovo.erro || 'Comissão já fechada.') + (fecNovo.existente ? '\nFechamento existente: ' + fecNovo.existente.id : ''));
                return;
            }
            if (typeof salvarMain === 'function') salvarMain(dbAviso);
            window._fechamentoComissaoEmCurso = fecNovo.fechamento;
        }
    }

    comCanalInterno(function () {
        var db = carregar();
        var func = (db.funcionarios || []).find(function (f) { return f.id === funcId; });
        if (!func) { toast('Funcionário não encontrado.'); return; }
        if (!db.pagamentosFuncionarios) db.pagamentosFuncionarios = [];
        if (!db.caixa) db.caixa = [];
        if (!db.caixaBanco) db.caixaBanco = [];

        var pagId = uid();
        var caixaId = uid();
        var desc = 'Pag. funcionário: ' + func.nome + ' · semana ' + rotuloSemana(data) + (obs ? ' — ' + obs : '');
        var ehDinheiro = String(forma).toLowerCase() === 'dinheiro';
        var lanc = {
            id: caixaId,
            tipo: 'saida',
            descricao: desc,
            valor: valor,
            forma: forma,
            conta: ehDinheiro ? 'balcao' : 'banco',
            funcionarioId: func.id,
            pagamentoFuncionarioId: pagId,
            competencia: String(data || '').slice(0, 10),
            criadoEm: new Date().toISOString()
        };
        if (ehDinheiro) db.caixa.push(lanc);
        else db.caixaBanco.push(lanc);

        db.pagamentosFuncionarios.push({
            id: pagId,
            funcionarioId: func.id,
            funcionarioNome: func.nome,
            data: data,
            valor: valor,
            forma: forma,
            obs: obs,
            caixaId: caixaId,
            conta: ehDinheiro ? 'balcao' : 'banco',
            criadoEm: new Date().toISOString()
        });
        salvar(db);
        window._fechamentoComissaoEmCurso = null;
        document.getElementById('formPagFuncionario').reset();
        document.getElementById('pfData').value = hojeISO();
        toast('Pagamento de ' + func.nome + ' registrado.');
    });
    renderPagFuncionarios();
    renderCaixa();
    renderCaixaBanco();
    renderRelatorioCaixa();
});

document.getElementById('tabelaFuncionarios').addEventListener('click', function (e) {
    var btnVer = e.target.closest('[data-ver-func]');
    if (btnVer) {
        abrirModalVerFuncionario(btnVer.getAttribute('data-ver-func'));
        return;
    }
    var btnEd = e.target.closest('[data-ed-func]');
    if (btnEd) {
        abrirEdicaoFuncionario(btnEd.getAttribute('data-ed-func'));
        return;
    }
    var btn = e.target.closest('[data-excluir-func]');
    if (!btn) return;
    excluirFuncionarioPorId(btn.getAttribute('data-excluir-func'));
});

document.getElementById('tabelaPagFuncionarios').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-excluir-pag-func]');
    if (!btn) return;
    var id = btn.getAttribute('data-excluir-pag-func');
    if (!confirm('Excluir este pagamento e a saída no caixa interno?')) return;
    comCanalInterno(function () {
        var db = carregar();
        var pag = (db.pagamentosFuncionarios || []).find(function (p) { return p.id === id; });
        db.pagamentosFuncionarios = (db.pagamentosFuncionarios || []).filter(function (p) { return p.id !== id; });
        if (pag) {
            var cid = pag.caixaId;
            if (pag.conta === 'banco') {
                db.caixaBanco = (db.caixaBanco || []).filter(function (x) {
                    return x.id !== cid && x.pagamentoFuncionarioId !== id;
                });
            } else {
                db.caixa = (db.caixa || []).filter(function (x) {
                    return x.id !== cid && x.pagamentoFuncionarioId !== id;
                });
            }
        }
        salvar(db);
        toast('Pagamento excluído.');
    });
    renderPagFuncionarios();
    renderCaixa();
    renderCaixaBanco();
    renderRelatorioCaixa();
});

document.getElementById('btnAtualizarPagFunc').addEventListener('click', function () {
    if (typeof agendarAtualizarTelasFuncionarios === 'function') agendarAtualizarTelasFuncionarios();
    else renderPagFuncionarios();
});
document.getElementById('buscaPagFunc').addEventListener('input', renderPagFuncionarios);

/* caixa: ver js/caixa.js */


function listarFuncionariosParaSelect(soAtivos) {
    var map = {};
    var mapaEx = {};
    try {
        if (typeof mapaExcluidosFuncionarios === 'function') mapaEx = mapaExcluidosFuncionarios() || {};
    } catch (eEx) { mapaEx = {}; }
    function add(lista) {
        (lista || []).forEach(function (f) {
            if (!f || !f.id) return;
            var id = String(f.id);
            if (typeof funcionarioEstaExcluido === 'function' &&
                funcionarioEstaExcluido(id, mapaEx, f.atualizadoEm || f.criadoEm)) return;
            var prev = map[id];
            if (!prev || String(f.atualizadoEm || f.criadoEm || '') >= String(prev.atualizadoEm || prev.criadoEm || '')) {
                map[id] = typeof mesclarCamposComissaoFuncionario === 'function'
                    ? mesclarCamposComissaoFuncionario(f, prev)
                    : f;
            } else if (typeof mesclarCamposComissaoFuncionario === 'function') {
                map[id] = mesclarCamposComissaoFuncionario(prev, f);
            }
        });
    }
    try {
        if (typeof listarFuncionariosInterno === 'function') add(listarFuncionariosInterno());
    } catch (e0) { /* ok */ }
    try {
        var rawI = localStorage.getItem(STORAGE_INTERNO);
        if (rawI) add((JSON.parse(rawI) || {}).funcionarios);
    } catch (e1) { /* ok */ }
    try {
        if (typeof carregarMain === 'function') add((carregarMain() || {}).funcionarios);
        else {
            var rawM = localStorage.getItem(STORAGE_KEY);
            if (rawM) add((JSON.parse(rawM) || {}).funcionarios);
        }
    } catch (e2) { /* ok */ }
    try {
        if (typeof comCanalInterno === 'function') {
            comCanalInterno(function () { add((carregar() || {}).funcionarios); });
        }
    } catch (e3) { /* ok */ }
    return Object.keys(map).map(function (k) { return map[k]; }).filter(function (f) {
        if (!f) return false;
        if (soAtivos && f.ativo === false) return false;
        return true;
    }).sort(function (a, b) {
        return String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR');
    });
}
window.listarFuncionariosParaSelect = listarFuncionariosParaSelect;

function preencherSelectMaoFunc(manterSelecao) {
    var funcs = [];
    try {
        funcs = listarFuncionariosParaSelect(true);
    } catch (e) {
        funcs = [];
    }
    var opts = funcs.map(function (f) {
        return '<option value="' + esc(f.id) + '">' + esc(f.nome || '') + '</option>';
    }).join('');
    function preencher(id, first) {
        var sel = document.getElementById(id);
        if (!sel) return;
        var cur = sel.value;
        sel.innerHTML = first + opts;
        if (manterSelecao !== false && cur && funcs.some(function (f) { return String(f.id) === String(cur); })) {
            sel.value = cur;
        }
    }
    preencher('maoFuncId', '<option value="">— sem funcionário —</option>');
    preencher('pecaFuncId', '<option value="">— sem comissão —</option>');
    if (typeof atualizarRotulosTipoMaoOriginal === 'function') atualizarRotulosTipoMaoOriginal();
    if (typeof atualizarPreviewComissaoMao === 'function') atualizarPreviewComissaoMao();
    if (typeof atualizarPreviewComissaoPeca === 'function') atualizarPreviewComissaoPeca();
}

function preencherSelectMecanicoVenda() {
    var sels = ['vdMecanicoId', 'vdMecanicoId2', 'vdMaoFuncId', 'vdProdFuncId', 'vdAvFuncId'];
    var funcs = [];
    try {
        funcs = typeof listarFuncionariosParaSelect === 'function'
            ? listarFuncionariosParaSelect(true)
            : [];
    } catch (e) {
        funcs = [];
    }
    var opts = funcs.map(function (f) {
        return '<option value="' + esc(f.id) + '">' + esc(f.nome || '') + '</option>';
    }).join('');
    sels.forEach(function (id) {
        var sel = document.getElementById(id);
        if (!sel) return;
        var cur = sel.value;
        var first = (id === 'vdMaoFuncId' || id === 'vdProdFuncId' || id === 'vdAvFuncId')
            ? (id === 'vdMaoFuncId' ? '<option value="">— usar funcionário 1 —</option>' : '<option value="">— sem comissão —</option>')
            : '<option value="">— sem funcionário —</option>';
        sel.innerHTML = first + opts;
        if (cur && funcs.some(function (f) { return String(f.id) === String(cur); })) sel.value = cur;
    });
    if (typeof atualizarRotulosTipoMaoOriginal === 'function') atualizarRotulosTipoMaoOriginal();
    if (typeof atualizarPreviewComissaoVd === 'function') atualizarPreviewComissaoVd();
    if (typeof atualizarPreviewComissaoEstoqueVd === 'function') atualizarPreviewComissaoEstoqueVd();
    if (typeof atualizarPreviewComissaoAvulsoVd === 'function') atualizarPreviewComissaoAvulsoVd();
}

function resolverComissaoLinha(it, f, tipoMao, base) {
    if (typeof ehTipoMaoAmortOriginal === 'function' && ehTipoMaoAmortOriginal(tipoMao)) {
        var fixo = typeof valorFixoAmortecedorOriginal === 'function'
            ? valorFixoAmortecedorOriginal(f, tipoMao)
            : (Number(f && (typeof faixaAmortecedorOriginal === 'function' && faixaAmortecedorOriginal(tipoMao) === 2
                ? f.comissaoAmortecedorOriginalValor2
                : f.comissaoAmortecedorOriginalValor)) || 0);
        if (!(fixo > 0) && it && it.comissaoValor != null) {
            var valorSalvoF = Number(it.comissaoValor);
            if (!isNaN(valorSalvoF) && valorSalvoF > 0) fixo = valorSalvoF;
        }
        var qtd = Math.max(1, Number(it && it.qtd) || 1);
        var valor = +((Number(fixo || 0) * qtd).toFixed(2));
        if (it && Number(it.comissaoValor) > 0.009) valor = +Number(it.comissaoValor).toFixed(2);
        return { pct: 0, pctTxt: 'fixo' + (qtd > 1 ? ' × ' + qtd : ''), valor: valor };
    }
    var pctSalvo = it && it.comissaoPct != null && it.comissaoPct !== '' ? Number(it.comissaoPct) : NaN;
    var pct = !isNaN(pctSalvo)
        ? pctSalvo
        : (typeof pctComissaoPorTipo === 'function'
            ? pctComissaoPorTipo(f, tipoMao)
            : (Number(f && (f.comissaoServicoPct != null ? f.comissaoServicoPct : f.comissaoPct)) || 0));
    if (isNaN(pct) || pct < 0) pct = 0;
    var valor = +((Number(base) || 0) * pct / 100).toFixed(2);
    return { pct: pct, pctTxt: String(pct) + '%', valor: valor };
}

function listarComissoes(filtroFuncId, mesYYYYMM, iniYmd, fimYmd) {
    var db = (typeof carregarMain === 'function') ? carregarMain() : carregar();
    function foraDoPeriodo(d) {
        if (mesYYYYMM && d.slice(0, 7) !== mesYYYYMM) return true;
        if (iniYmd && d < iniYmd) return true;
        if (fimYmd && d > fimYmd) return true;
        return false;
    }
    var funcsMap = {};
    function registrarFunc(f) {
        if (!f || !f.id) return;
        funcsMap[String(f.id)] = f;
    }
    try {
        if (typeof listarFuncionariosInterno === 'function') {
            listarFuncionariosInterno().forEach(registrarFunc);
        }
    } catch (e0) { /* ok */ }
    try {
        comCanalInterno(function () {
            (carregar().funcionarios || []).forEach(registrarFunc);
        });
    } catch (e) {
        try {
            var raw = localStorage.getItem(STORAGE_INTERNO);
            var int = raw ? JSON.parse(raw) : {};
            (int.funcionarios || []).forEach(registrarFunc);
        } catch (e2) {}
    }
    var out = [];
    function empurrar(doc, campo, origem, dataDoc) {
        if (typeof itensComissaoDocumento !== 'function') return;
        itensComissaoDocumento(doc, db, { campoId: campo, origem: origem, funcionarioId: filtroFuncId }).forEach(function (it) {
            if (foraDoPeriodo(dataDoc)) return;
            var f = funcsMap[it.funcionarioId] || {};
            out.push({
                data: dataDoc,
                cliente: doc.clienteNome || (origem === 'venda' ? ('Venda Nº ' + (doc.numero || '')) : (typeof nomeAtendimento === 'function' ? nomeAtendimento(db, doc) : '—')),
                placa: doc.placa || '',
                desc: (origem === 'venda' ? '[Venda] ' : '') + it.desc +
                    (it.semCustoAntigo ? ' · sem custo gravado — comissão sobre a venda' : ''),
                base: it.baseRecebida,
                pct: it.pct,
                pctTxt: it.pctTxt,
                valor: it.valor,
                funcionarioId: it.funcionarioId,
                funcionarioNome: f.nome || '—',
                chave: it.chave
            });
        });
    }
    (db.atendimentos || []).forEach(function (a) {
        var d = typeof dataAtendimentoISO === 'function' ? dataAtendimentoISO(a) : '';
        if (!d) return;
        empurrar(a, 'atendimentoId', 'os', d);
    });
    (db.orcamentos || []).forEach(function (o) {
        if (!o) return;
        var dV = String(o.dataEmissao || o.criadoEm || '').slice(0, 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dV)) return;
        empurrar(o, 'vendaId', 'venda', dV);
    });
    (db.ajustesComissao || []).forEach(function (aj) {
        if (!aj || aj.periodoAberto !== true) return;
        var fid = String(aj.funcionarioId || '');
        if (filtroFuncId && fid !== String(filtroFuncId)) return;
        var dAj = String(aj.criadoEm || '').slice(0, 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dAj)) dAj = (typeof hojeISO === 'function' ? hojeISO() : '');
        if (foraDoPeriodo(dAj)) return;
        var f = funcsMap[fid] || {};
        out.push({
            data: dAj,
            cliente: 'Ajuste de estorno',
            placa: '',
            desc: 'Ajuste após estorno de recebimento já fechado',
            base: 0,
            pct: 0,
            pctTxt: 'ajuste',
            valor: Number(aj.valor) || 0,
            funcionarioId: fid,
            funcionarioNome: f.nome || '—',
            chave: aj.id
        });
    });
    out.sort(function (a, b) { return String(b.data).localeCompare(String(a.data)); });
    return out;
}

function renderComissoes() {
    var panel = document.getElementById('painelComissoes');
    if (!panel) return;
    var mesEl = document.getElementById('comMes');
    if (mesEl && !mesEl.value) mesEl.value = hojeISO().slice(0, 7);
    var mes = mesEl ? mesEl.value : hojeISO().slice(0, 7);
    var filtro = sessaoFuncionarioId || (document.getElementById('comFuncFiltro') && document.getElementById('comFuncFiltro').value) || '';
    var lista = listarComissoes(filtro, mes);
    var tot = 0, base = 0;
    lista.forEach(function (c) { tot += c.valor; base += c.base; });
    document.getElementById('comTotalPeriodo').textContent = moeda(tot);
    document.getElementById('comBasePeriodo').textContent = moeda(base);
    document.getElementById('comQtd').textContent = String(lista.length);
    var hint = document.getElementById('comHint');
    if (sessaoFuncionarioId) {
        var nomeFuncSessao = '';
        try {
            var ff = listarFuncionariosInterno().find(function (x) {
                return x && String(x.id) === String(sessaoFuncionarioId);
            });
            if (ff) nomeFuncSessao = ff.nome || '';
        } catch (eN) { /* ok */ }
        hint.textContent = 'Só as suas comissões' +
            (nomeFuncSessao ? ' (' + nomeFuncSessao + ')' : '') +
            ' neste mês. Outros funcionários não aparecem.';
        var fa = document.getElementById('comFiltrosAdmin');
        if (fa) fa.style.display = 'none';
        filtro = sessaoFuncionarioId;
    } else {
        hint.textContent = 'Só entra comissão de OS/venda com recebimento ativo, no percentual gravado no item. Estorno depois do fechamento aparece como ajuste.';
        var fa2 = document.getElementById('comFiltrosAdmin');
        if (fa2) fa2.style.display = '';
        var sel = document.getElementById('comFuncFiltro');
        if (sel) {
            var cur = sel.value;
            var opts = '<option value="">Todos</option>';
            try {
                (typeof listarFuncionariosParaSelect === 'function'
                    ? listarFuncionariosParaSelect(false)
                    : []).forEach(function (f) {
                    opts += '<option value="' + esc(f.id) + '">' + esc(f.nome || '') + '</option>';
                });
            } catch (e) {}
            sel.innerHTML = opts;
            if (cur) sel.value = cur;
        }
    }
    var tb = document.getElementById('tabelaComissoes');
    var vaz = document.getElementById('listaComVazia');
    if (!lista.length) {
        tb.innerHTML = '';
        vaz.style.display = 'block';
    } else {
        vaz.style.display = 'none';
        tb.innerHTML = lista.map(function (c) {
            return '<tr><td>' + esc(fmtData(c.data)) + '</td><td>' + esc(c.cliente) + (c.placa ? ' · ' + esc(c.placa) : '') +
                (sessaoFuncionarioId ? '' : ' <span class="muted">(' + esc(c.funcionarioNome) + ')</span>') +
                '</td><td>' + esc(c.desc) + '</td><td>' + moeda(c.base) + '</td><td>' + esc(c.pctTxt || (String(c.pct) + '%')) + '</td><td class="ganho-linha">' + moeda(c.valor) + '</td></tr>';
        }).join('');
    }
}

var _comMesEl = document.getElementById('comMes');
if (_comMesEl) _comMesEl.addEventListener('change', renderComissoes);
var _comFiltroEl = document.getElementById('comFuncFiltro');
if (_comFiltroEl) _comFiltroEl.addEventListener('change', renderComissoes);

(function ligarSelectsFuncionario() {
    var ids = ['pecaFuncId', 'maoFuncId', 'vdMecanicoId', 'vdMecanicoId2', 'vdMaoFuncId',
        'vdProdFuncId', 'vdAvFuncId', 'vdFuncionarioId', 'comFuncFiltro', 'pfFuncId'];
    function encher() {
        if (typeof preencherSelectMaoFunc === 'function') preencherSelectMaoFunc();
        if (typeof preencherSelectMecanicoVenda === 'function') preencherSelectMecanicoVenda();
        if (typeof preencherSelectFuncionariosVenda === 'function') preencherSelectFuncionariosVenda();
    }
    ids.forEach(function (id) {
        var el = document.getElementById(id);
        if (!el || el.getAttribute('data-func-fill') === '1') return;
        el.setAttribute('data-func-fill', '1');
        el.addEventListener('focus', encher);
        el.addEventListener('pointerdown', function () {
            if (el.options && el.options.length <= 1) encher();
        });
    });
    encher();
})();

