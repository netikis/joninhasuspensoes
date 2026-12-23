'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var est = require('../js/caixa-estorno.js');
var tela = require('../js/estorno-tela.js');

function ler(rel) {
    return fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
}

function estadoDuplicado390() {
    return {
        atendimentos: [{
            id: 'os-dup',
            placa: 'DUP1A23',
            clienteNome: 'Cliente Dup',
            total: 390,
            valorRecebido: 390,
            saldoAberto: 0,
            statusPagamento: 'PAGO',
            recebimentos: [
                { id: 'rec-1', forma: 'Dinheiro', valor: 390 },
                { id: 'rec-2', forma: 'Dinheiro', valor: 390 }
            ]
        }],
        orcamentos: [],
        caixa: [
            { id: 'lanc-1', tipo: 'entrada', atendimentoId: 'os-dup', recebimentoId: 'rec-1', valor: 390, forma: 'Dinheiro', conta: 'balcao', competencia: '2026-12-10' },
            { id: 'lanc-2', tipo: 'entrada', atendimentoId: 'os-dup', recebimentoId: 'rec-2', valor: 390, forma: 'Dinheiro', conta: 'balcao', competencia: '2026-12-10' }
        ],
        caixaBanco: [],
        pendentes: [],
        historicoEstornos: [],
        caixaConfig: {}
    };
}

function estadoEduardo() {
    return {
        atendimentos: [{
            id: 'os-edu',
            placa: 'EDU1A23',
            clienteNome: 'Eduardo',
            total: 1626,
            valorRecebido: 1626,
            saldoAberto: 0,
            statusPagamento: 'PAGO',
            recebimentos: [
                { id: 'rec-1600', forma: 'PIX', valor: 1600 },
                { id: 'rec-1626', forma: 'PIX', valor: 1626 }
            ]
        }],
        orcamentos: [],
        caixa: [],
        caixaBanco: [
            { id: 'lanc-1600', tipo: 'entrada', atendimentoId: 'os-edu', recebimentoId: 'rec-1600', valor: 1600, forma: 'PIX', conta: 'banco', competencia: '2026-12-12' },
            { id: 'lanc-1626', tipo: 'entrada', atendimentoId: 'os-edu', recebimentoId: 'rec-1626', valor: 1626, forma: 'PIX', conta: 'banco', competencia: '2026-12-12' }
        ],
        pendentes: [],
        historicoEstornos: [],
        caixaConfig: {}
    };
}

var html = ler('index.html');
var caixaJs = ler('js/caixa.js');
var appCss = ler('css/app.css');

assert.ok(html.indexOf('id="modalEstornarLancamento"') >= 0, 'tela de estorno no sistema');
assert.ok(html.indexOf('id="estornoLancCliente"') >= 0);
assert.ok(html.indexOf('id="estornoLancData"') >= 0);
assert.ok(html.indexOf('id="estornoLancValor"') >= 0);
assert.ok(html.indexOf('id="estornoLancForma"') >= 0);
assert.ok(html.indexOf('id="estornoLancConta"') >= 0);
assert.ok(html.indexOf('id="estornoLancMotivo"') >= 0);
assert.ok(html.indexOf('id="btnEstornarLancamento"') >= 0);
assert.ok(html.indexOf('id="btnCancelarEstornoLanc"') >= 0);
assert.ok(html.indexOf('js/estorno-tela.js') >= 0);
assert.ok(caixaJs.indexOf("confirm('Excluir este lançamento do caixa / balcão?')") < 0, 'balcao nao usa confirm nativo');
assert.ok(caixaJs.indexOf("confirm('Excluir lançamento do caixa do banco (PIX / cartões)?')") < 0, 'banco nao usa confirm nativo');
assert.ok(caixaJs.indexOf('abrirTelaEstornoLancamento') >= 0);
assert.ok(caixaJs.indexOf('pedirMotivoEstorno(') >= 0, 'outros caminhos ainda podem pedir motivo');
assert.ok(/function excluirLancamentoCaixaBalcao[\s\S]*estornarUmLancamento/.test(caixaJs), 'estorno continua em estornarUmLancamento');

/* a) duplicado 390+390: estorna um, OS continua PAGA com 390, sem pendente novo */
var stA = estadoDuplicado390();
var dadosA = tela.dadosTelaEstornoLancamento(stA.caixa[1], { lista: 'caixa', cliente: 'Cliente Dup', data: '10/12/2026' });
assert.strictEqual(dadosA.cliente, 'Cliente Dup');
assert.strictEqual(dadosA.valor, 390);
assert.strictEqual(dadosA.forma, 'Dinheiro');
assert.strictEqual(dadosA.conta, 'balcao');
var rA = tela.confirmarEstornoPelaTela(stA, 'lanc-2', 'lancamento duplicado', {
    quem: 'operador',
    quando: '2026-12-23T12:00:00.000Z',
    novoEstornoId: 'est-2'
});
assert.strictEqual(rA.ok, true, 'a) estornou');
assert.strictEqual(stA.caixa.filter(est.lancamentoAtivoNoCaixa).length, 1, 'a) so um lancamento ativo');
assert.strictEqual(stA.caixa.filter(est.lancamentoAtivoNoCaixa)[0].id, 'lanc-1');
assert.strictEqual(stA.atendimentos[0].valorRecebido, 390, 'a) recebido continua 390');
assert.strictEqual(stA.atendimentos[0].statusPagamento, 'PAGO', 'a) OS continua PAGA');
assert.strictEqual(stA.pendentes.length, 0, 'a) sem pendente novo');
assert.strictEqual(stA.historicoEstornos[0].motivo, 'lancamento duplicado');
assert.strictEqual(stA.historicoEstornos[0].quem, 'operador');

/* b) cancelar na tela: nada muda */
var stB = estadoDuplicado390();
var antesB = JSON.stringify(stB);
var rB = tela.cancelarEstornoPelaTela();
assert.strictEqual(rB.alterou, false, 'b) cancelar nao altera');
assert.strictEqual(JSON.stringify(stB), antesB, 'b) estado igual');

/* c) motivo vazio: nao estorna e avisa */
var stC = estadoDuplicado390();
var antesC = JSON.stringify(stC);
var rC = tela.confirmarEstornoPelaTela(stC, 'lanc-2', '   ');
assert.strictEqual(rC.ok, false, 'c) nao estorna');
assert.strictEqual(rC.erro, 'Informe o motivo para continuar.');
assert.strictEqual(JSON.stringify(stC), antesC, 'c) nada muda');
assert.ok(html.indexOf('Informe o motivo para continuar.') >= 0, 'c) tela avisa');
assert.ok(caixaJs.indexOf('Informe o motivo para continuar.') >= 0, 'c) sistema avisa');

/* d) Eduardo: estornar 1600 mantem recebido 1626 e PAGA */
var stD = estadoEduardo();
var rD = tela.confirmarEstornoPelaTela(stD, 'lanc-1600', 'recebimento a maior', {
    quem: 'operador',
    quando: '2026-12-23T12:00:00.000Z',
    novoEstornoId: 'est-1600'
});
assert.strictEqual(rD.ok, true, 'd) estornou 1600');
assert.strictEqual(stD.caixaBanco.filter(est.lancamentoAtivoNoCaixa).length, 1);
assert.strictEqual(stD.caixaBanco.filter(est.lancamentoAtivoNoCaixa)[0].id, 'lanc-1626');
assert.strictEqual(stD.atendimentos[0].valorRecebido, 1626, 'd) recebido 1626');
assert.strictEqual(stD.atendimentos[0].statusPagamento, 'PAGO', 'd) continua PAGA');
assert.strictEqual(stD.pendentes.length, 0, 'd) sem pendente novo');

/* e) menu AÇÕES abre no clique e mostra Excluir, balcao e banco */
assert.ok(caixaJs.indexOf('btn-acoes-caixa') >= 0, 'e) botao AÇÕES de verdade');
assert.ok(caixaJs.indexOf('AÇÕES') >= 0, 'e) rotulo AÇÕES');
assert.ok(caixaJs.indexOf("compactarAcoesCaixa(wrap)") >= 0);
assert.ok((caixaJs.match(/compactarAcoesCaixa\(wrap\)/g) || []).length >= 2, 'e) balcao e banco');
assert.ok(caixaJs.indexOf('ligarMenuAcoesCaixa') >= 0);
assert.ok(caixaJs.indexOf('posicionarMenuAcoesCaixa') >= 0, 'e) menu fica visivel na tela');
assert.ok(caixaJs.indexOf('#tabelaCaixa .btn-acoes-caixa, #tabelaBanco .btn-acoes-caixa') >= 0, 'e) clique no balcao e no banco');
assert.ok(caixaJs.indexOf("cx-acao-txt\">Excluir") >= 0, 'e) item Excluir');
assert.ok(appCss.indexOf('.btn-acoes-caixa') >= 0, 'e) area de clique clara');
assert.ok(appCss.indexOf('.table-wrap:has(.cx-opcoes-wrap.aberto)') >= 0, 'e) menu nao fica preso no overflow');
assert.ok(tela.menuAcoesCaixaAlvo('tabelaCaixa'));
assert.ok(tela.menuAcoesCaixaAlvo('tabelaBanco'));

console.log('estorno-tela: provas a-e ok');
