'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var pr = require('../js/permissoes-regras.js');
var lr = require('../js/login-regras.js');
var ar = require('../js/assinatura-regras.js');
var cx = require('../js/caixa-sync.js');

var raiz = path.join(__dirname, '..');
function ler(rel) {
    return fs.readFileSync(path.join(raiz, rel), 'utf8');
}

function aplicarPlano(caixa, plano, osId) {
    (plano.criar || []).forEach(function (item) {
        caixa.push({
            tipo: 'entrada',
            valor: item.valor,
            forma: item.forma,
            recebimentoId: item.recebimentoId,
            atendimentoId: osId,
            conta: item.conta
        });
    });
}

/* a) funcionário cria e edita OS completa com foto e link; nasce sem recebimento */
var osNova = pr.funcionarioPreservaRecebimento({
    id: 'os-func-1',
    clienteNome: 'Cliente Oficina',
    carro: 'Gol',
    placa: 'ABC1D23',
    itens: [
        { origem: 'peca', desc: 'Amortecedor', valor: 180 },
        { origem: 'mao', desc: 'Troca', valor: 70, funcionarioId: 'f1' }
    ],
    descontoReais: 10,
    total: 240,
    fotos: [{ id: 'foto-1', data: 'data:image/jpeg;base64,abc' }],
    statusPagamento: 'PAGO',
    valorRecebido: 240,
    recebimentos: [{ id: 'r-forjado', forma: 'PIX', valor: 240 }],
    formaPagamento: 'PIX'
}, null);
assert.strictEqual(osNova.valorRecebido, 0, 'a) OS nova nasce sem valor recebido');
assert.strictEqual(osNova.statusPagamento, 'PENDENTE', 'a) OS nova nasce pendente');
assert.strictEqual((osNova.recebimentos || []).length, 0, 'a) OS nova nasce sem recebimentos');
assert.strictEqual(osNova.formaPagamento, '', 'a) OS nova nasce sem forma recebida');
assert.strictEqual(osNova.fotos[0].id, 'foto-1', 'a) foto permanece na OS');
assert.strictEqual(osNova.itens.length, 2, 'a) itens e mão de obra permanecem');
assert.strictEqual(osNova.descontoReais, 10, 'a) desconto permanece');

var osEdit = pr.funcionarioPreservaRecebimento({
    id: 'os-func-1',
    clienteNome: 'Cliente Oficina Editado',
    carro: 'Gol 1.6',
    placa: 'ABC1D23',
    itens: osNova.itens,
    descontoReais: 10,
    total: 240,
    fotos: osNova.fotos.concat([{ id: 'foto-2', data: 'data:image/jpeg;base64,def' }]),
    valorRecebido: 240,
    statusPagamento: 'PAGO',
    recebimentos: [{ id: 'r-forjado', forma: 'Dinheiro', valor: 240 }]
}, osNova);
assert.strictEqual(osEdit.clienteNome, 'Cliente Oficina Editado', 'a) funcionário edita cliente');
assert.strictEqual(osEdit.fotos.length, 2, 'a) funcionário edita fotos');
assert.strictEqual(osEdit.valorRecebido, 0, 'a) edição do funcionário não grava recebimento');
assert.strictEqual(osEdit.statusPagamento, 'PENDENTE');

var agora = Date.parse('2026-12-22T15:00:00.000Z');
var packLink = ar.marcarPrazoAssinatura({
    token: 'tok-func-1',
    atendimentoId: 'os-func-1',
    documento: { nomeCliente: osEdit.clienteNome, total: osEdit.total, fotos: osEdit.fotos }
}, agora);
var acesso = ar.validarAcessoAssinatura(packLink, 'tok-func-1', 'os-func-1', agora + 1000);
assert.strictEqual(acesso.ok, true, 'a) funcionário gera link de assinatura válido');
assert.ok(ler('js/app.js').indexOf('abrirLinkAssinatura') >= 0);
assert.ok(ler('js/os.js').indexOf('funcionarioPreservaRecebimento') >= 0);

/* b) receber, estornar, excluir OS recebida ou abrir caixa é recusado e nada é gravado */
var loja = {
    os: JSON.parse(JSON.stringify(osEdit)),
    caixa: [],
    gravacoes: 0
};
function tentarReceberFuncionario() {
    if (!pr.funcionarioPodeReceber()) return { ok: false, motivo: 'recusado' };
    loja.os.statusPagamento = 'PAGO';
    loja.os.valorRecebido = 240;
    loja.caixa.push({ valor: 240 });
    loja.gravacoes++;
    return { ok: true };
}
function tentarEstornarFuncionario() {
    if (!pr.funcionarioPodeEstornar()) return { ok: false, motivo: 'recusado' };
    loja.os.valorRecebido = 0;
    loja.caixa = [];
    loja.gravacoes++;
    return { ok: true };
}
function tentarExcluirRecebida() {
    var recebida = Object.assign({}, loja.os, {
        statusPagamento: 'PAGO',
        valorRecebido: 240,
        recebimentos: [{ id: 'r1', forma: 'PIX', valor: 240 }]
    });
    if (!pr.funcionarioPodeExcluirOs(recebida)) return { ok: false, motivo: 'recusado' };
    loja.os = null;
    loja.gravacoes++;
    return { ok: true };
}
function tentarAbrirCaixa(painel) {
    if (!lr.podeAbrirPainel('funcionario', painel)) return { ok: false, motivo: 'recusado' };
    loja.gravacoes++;
    return { ok: true };
}

assert.strictEqual(tentarReceberFuncionario().ok, false, 'b) funcionário não recebe');
assert.strictEqual(tentarEstornarFuncionario().ok, false, 'b) funcionário não estorna');
assert.strictEqual(tentarExcluirRecebida().ok, false, 'b) funcionário não exclui OS recebida');
assert.strictEqual(tentarAbrirCaixa('painelCaixa').ok, false, 'b) funcionário não abre caixa');
assert.strictEqual(tentarAbrirCaixa('painelCaixaBanco').ok, false, 'b) funcionário não abre banco');
assert.strictEqual(tentarAbrirCaixa('painelPendentes').ok, false, 'b) funcionário não abre contas a receber');
assert.strictEqual(tentarAbrirCaixa('painelComissoes').ok, false, 'b) funcionário não abre comissões');
assert.strictEqual(tentarAbrirCaixa('painelRelatorioCaixa').ok, false, 'b) funcionário não abre relatório financeiro');
assert.strictEqual(tentarAbrirCaixa('painelFuncionarios').ok, false, 'b) funcionário não abre cadastro');
assert.strictEqual(tentarAbrirCaixa('painelConfigLoginFunc').ok, false, 'b) funcionário não abre acessos');
assert.strictEqual(tentarAbrirCaixa('painelConfigBackup').ok, false, 'b) funcionário não abre backup');
assert.strictEqual(tentarAbrirCaixa('painelConfigEmpresa').ok, false, 'b) funcionário não abre configurações');
assert.strictEqual(lr.podeAbrirPainel('funcionario', 'painelVeiculo'), true);
assert.strictEqual(lr.podeAbrirPainel('funcionario', 'painelHistorico'), true);
assert.strictEqual(loja.gravacoes, 0, 'b) tentativa recusada não grava');
assert.strictEqual(loja.os.valorRecebido, 0);
assert.strictEqual(loja.caixa.length, 0);

var appJs = ler('js/app.js');
var caixaJs = ler('js/caixa.js');
var osJs = ler('js/os.js');
var uiJs = ler('js/ui.js');
assert.ok(appJs.indexOf("recusarAcaoFuncionario('Funcionário não recebe pagamento.')") >= 0);
assert.ok(caixaJs.indexOf("recusarAcaoFuncionario('Funcionário não estorna recebimento.')") >= 0);
assert.ok(osJs.indexOf('Funcionário não exclui OS já recebida.') >= 0);
assert.ok(uiJs.indexOf('Funcionário só abre OS e histórico.') >= 0);
assert.ok(ler('css/app.css').indexOf('body.modo-funcionario .nav-btn[data-panel="painelOrcamento"]') >= 0);

var forjado = lr.papelDaSessao({
    authUser: { uid: 'uid-func', email: 'func@joninha.test', isAnonymous: false },
    registros: { 'uid-func': { uid: 'uid-func', papel: 'funcionario', funcionarioId: 'f1', ativo: true } },
    sessaoNavegador: { papel: 'admin', local: '1' },
    regrasAbertas: true
});
assert.strictEqual(forjado.papel, 'funcionario', 'b) sessão forjada no navegador não vira admin');
assert.strictEqual(lr.podeAbrirPainel(forjado.papel, 'painelCaixa'), false);

/* c) admin recebe a mesma OS e o valor entra no caixa uma vez só */
assert.strictEqual(lr.podeAbrirPainel('admin', 'painelCaixa'), true, 'c) admin abre caixa');
var osAdmin = Object.assign({}, osEdit, {
    statusPagamento: 'PAGO',
    canalRecebimento: 'oficial',
    formaPagamento: 'PIX',
    valorRecebido: 240,
    total: 240,
    recebimentos: [{ id: 'rec-admin-1', forma: 'PIX', valor: 240 }]
});
var caixaAdmin = [];
var plano1 = cx.planoCaixaOs(osAdmin, caixaAdmin, 'oficial', 240);
aplicarPlano(caixaAdmin, plano1, osAdmin.id);
var plano2 = cx.planoCaixaOs(osAdmin, caixaAdmin, 'oficial', 240);
aplicarPlano(caixaAdmin, plano2, osAdmin.id);
assert.strictEqual(plano1.criar.length, 1, 'c) admin lança o recebimento');
assert.strictEqual(plano2.criar.length, 0, 'c) segundo sync não duplica');
assert.strictEqual(caixaAdmin.length, 1, 'c) valor entra no caixa uma vez só');
assert.strictEqual(caixaAdmin[0].valor, 240);
var umaVez = pr.recebimentoEntraUmaVez(caixaAdmin, { recebimentoId: 'rec-admin-1', valor: 240 });
assert.strictEqual(umaVez.gravou, false);

/* d) funcionário desativado ou sem papel não entra */
var desativadoPapel = lr.papelDaSessao({
    authUser: { uid: 'uid-off', email: 'off@joninha.test', isAnonymous: false },
    registros: { 'uid-off': { uid: 'uid-off', papel: 'funcionario', funcionarioId: 'f-off', ativo: false } },
    regrasAbertas: true
});
assert.strictEqual(desativadoPapel.papel, null, 'd) papel desativado não entra');
assert.strictEqual(pr.papelPermiteEntrada({ papel: 'funcionario', ativo: false }), false);

var desativadoCadastro = lr.papelDaSessao({
    authUser: { uid: 'uid-func', email: 'func@joninha.test', isAnonymous: false },
    registros: { 'uid-func': { uid: 'uid-func', papel: 'funcionario', funcionarioId: 'f1', ativo: true } },
    funcionarios: [{ id: 'f1', ativo: false }],
    regrasAbertas: true
});
assert.strictEqual(desativadoCadastro.papel, null, 'd) funcionário desativado no cadastro não entra');
assert.strictEqual(desativadoCadastro.motivo, 'desativado');

var semPapel = lr.papelDaSessao({
    authUser: { uid: 'uid-sem', email: 'sem@joninha.test', isAnonymous: false },
    registros: {},
    regrasAbertas: true
});
assert.strictEqual(semPapel.papel, null, 'd) login sem papel não entra');
assert.strictEqual(lr.podeEntrarCaminhoAtual({ id: 'f1', ativo: false, loginUsuario: 'x', loginSenha: 'y' }, true), false);
assert.strictEqual(pr.funcionarioAlteraPapel(), false, 'd) funcionário não altera papel');
assert.ok(ler('js/auth.js').indexOf('Funcionário não altera papel.') >= 0);
assert.ok(ler('firestore.rules').indexOf('allow create, update, delete: if admin();') >= 0);

var regras = ler('firestore.rules');
assert.ok(regras.indexOf('camposRecebimentoOs') >= 0);
assert.ok(regras.indexOf('osSemRecebimentoCriada') >= 0);
assert.ok(regras.indexOf('allow create: if admin() || (funcionario() && osSemRecebimentoCriada())') >= 0);
assert.ok(regras.indexOf('Rascunho. Não publicar nesta etapa.') >= 0);

console.log('permissoes-funcionario: provas a-d ok');
