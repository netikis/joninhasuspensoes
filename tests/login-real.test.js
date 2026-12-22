'use strict';
var assert = require('assert');
var lr = require('../js/login-regras.js');
var ar = require('../js/assinatura-regras.js');

var registros = {
    'uid-admin': { uid: 'uid-admin', papel: 'admin', ativo: true },
    'uid-func': { uid: 'uid-func', papel: 'funcionario', funcionarioId: 'f1', ativo: true }
};

/* a) login válido entra com o papel certo; papel forjado no navegador é ignorado */
var adminOk = lr.papelDaSessao({
    authUser: { uid: 'uid-admin', email: 'admin@joninha.test', isAnonymous: false },
    registros: registros,
    sessaoNavegador: { papel: 'funcionario', local: 'func:f1' },
    regrasAbertas: true
});
assert.strictEqual(adminOk.papel, 'admin', 'a) admin válido entra como admin');

var funcOk = lr.papelDaSessao({
    authUser: { uid: 'uid-func', email: 'func@joninha.test', isAnonymous: false },
    registros: registros,
    sessaoNavegador: { papel: 'admin', local: '1' },
    regrasAbertas: true
});
assert.strictEqual(funcOk.papel, 'funcionario', 'a) funcionário válido entra como funcionário');
assert.strictEqual(funcOk.funcionarioId, 'f1');

var forjado = lr.papelDaSessao({
    authUser: null,
    registros: registros,
    sessaoNavegador: { papel: 'admin', local: '1' },
    regrasAbertas: true
});
assert.strictEqual(forjado.papel, null, 'a) sessão forjada sem auth não vira admin');
assert.strictEqual(lr.sessaoForjadaViraAdmin({ papel: 'admin', local: '1' }, null, registros), false);

var anon = lr.papelDaSessao({
    authUser: { uid: 'anon-1', isAnonymous: true },
    registros: { 'anon-1': { uid: 'anon-1', papel: 'admin' } },
    sessaoNavegador: { local: '1', papel: 'admin' },
    regrasAbertas: true
});
assert.strictEqual(anon.papel, null, 'a) anônimo não vira admin');

var desconhecido = lr.papelDaSessao({
    authUser: { uid: 'uid-novo-desconhecido', email: 'desconhecido@joninha.test', isAnonymous: false },
    registros: registros,
    funcionarios: [],
    sessaoNavegador: { papel: 'admin', local: '1' },
    regrasAbertas: true
});
assert.strictEqual(desconhecido.papel, null, 'a) e-mail Firebase desconhecido sem registro é recusado');
assert.notStrictEqual(desconhecido.papel, 'admin');
assert.strictEqual(desconhecido.motivo, 'sem-registro');

var adminInativo = lr.papelDaSessao({
    authUser: { uid: 'uid-admin-off', email: 'off@joninha.test', isAnonymous: false },
    registros: { 'uid-admin-off': { uid: 'uid-admin-off', papel: 'admin', ativo: false } },
    regrasAbertas: true
});
assert.strictEqual(adminInativo.papel, null, 'admin inativo não entra');

assert.strictEqual(lr.podeAbrirPainel(funcOk.papel, 'painelVeiculo'), true);
assert.strictEqual(lr.podeAbrirPainel(funcOk.papel, 'painelCaixa'), false, 'c) funcionário só nos painéis de funcionário');
assert.strictEqual(lr.podeAbrirPainel(adminOk.papel, 'painelCaixa'), true, 'b) uid com registro admin ativo entra como admin');

/* b) funcionário sem permissão não alcança tela de admin */
assert.strictEqual(lr.podeAbrirPainel('funcionario', 'painelVeiculo'), true);
assert.strictEqual(lr.podeAbrirPainel('funcionario', 'painelHistorico'), true);
assert.strictEqual(lr.podeAbrirPainel('funcionario', 'painelCaixa'), false, 'b) funcionário não abre caixa');
assert.strictEqual(lr.podeAbrirPainel('funcionario', 'painelConfigLoginFunc'), false, 'b) funcionário não abre cadastro de acesso');
assert.strictEqual(lr.podeAbrirPainel('funcionario', 'painelFuncionarios'), false, 'b) funcionário não abre cadastro de funcionário');
assert.strictEqual(lr.podeAbrirPainel('admin', 'painelCaixa'), true);

/* c) cadastrar funcionário não grava senha em texto puro */
var senhaNova = 'SenhaNova#2026';
var registro = lr.registroAcessoSemSenha({
    uid: 'uid-novo',
    funcionarioId: 'f2',
    email: 'novo@joninha.test'
});
var funcionarioNovo = lr.limparSenhaDoCadastroNovo({
    id: 'f2',
    nome: 'Novo',
    loginEmail: 'novo@joninha.test',
    authUid: 'uid-novo',
    loginMigrado: true,
    loginSenha: senhaNova
});
var gravado = {
    localStorage: { funcionarios: [funcionarioNovo], papeis: { 'uid-novo': registro } },
    nuvem: registro
};
assert.strictEqual(lr.contemSenhaTexto(gravado, senhaNova), false, 'c) cadastro novo não guarda a senha');
assert.strictEqual(registro.loginSenha, undefined);
assert.strictEqual(funcionarioNovo.loginSenha, undefined);

/* d) funcionário ainda não migrado continua no caminho atual */
var antigo = { id: 'f3', nome: 'Antigo', ativo: true, loginUsuario: 'antigo', loginSenha: 'senha-antiga', loginSenhaHash: '' };
assert.strictEqual(lr.funcionarioMigrado(antigo), false);
assert.strictEqual(lr.podeEntrarCaminhoAtual(antigo, true), true, 'd) não migrado entra pelo caminho atual');
assert.strictEqual(lr.podeEntrarCaminhoAtual(antigo, false), false, 'd) caminho atual só enquanto regras abertas');
var mapa = lr.mapaMigracaoLogin([
    antigo,
    { id: 'f2', nome: 'Novo', ativo: true, authUid: 'uid-novo', loginMigrado: true, loginEmail: 'novo@joninha.test' }
]);
assert.strictEqual(mapa.faltam.length, 1);
assert.strictEqual(mapa.migrados.length, 1);
assert.strictEqual(mapa.faltam[0].id, 'f3');

/* e) token vencido ou de outro documento é recusado; válido só lê o próprio */
var agora = Date.parse('2026-12-22T12:00:00.000Z');
var packOk = ar.marcarPrazoAssinatura({
    token: 'tok-a',
    atendimentoId: 'os-a',
    documento: { nomeCliente: 'Cliente A', total: 200, itens: [{ desc: 'Peça', valor: 200 }] }
}, agora);
var valido = ar.validarAcessoAssinatura(packOk, 'tok-a', 'os-a', agora + 1000);
assert.strictEqual(valido.ok, true, 'e) token válido abre');
assert.strictEqual(valido.documentoId, 'os-a');
assert.strictEqual(valido.documento.nomeCliente, 'Cliente A');
assert.strictEqual(valido.somenteLeitura, true);

var vencido = ar.validarAcessoAssinatura(packOk, 'tok-a', 'os-a', agora + ar.PRAZO_ASSINATURA_MS + 1);
assert.strictEqual(vencido.ok, false, 'e) token vencido é recusado');

var outro = ar.validarAcessoAssinatura(packOk, 'tok-a', 'os-b', agora + 1000);
assert.strictEqual(outro.ok, false, 'e) token de outro documento é recusado');

var tokenTrocado = ar.validarAcessoAssinatura(packOk, 'tok-b', 'os-a', agora + 1000);
assert.strictEqual(tokenTrocado.ok, false, 'e) token diferente do documento é recusado');

assert.strictEqual(ar.escritaAssinaturaPermitida({ assinaturaCliente: 'img' }).ok, true);
assert.strictEqual(ar.escritaAssinaturaPermitida({ total: 1 }).ok, false, 'e) link não altera valor');
assert.strictEqual(ar.escritaAssinaturaPermitida({ itens: [] }).ok, false, 'e) link não altera item');
assert.strictEqual(ar.escritaAssinaturaPermitida({ statusPagamento: 'PAGO' }).ok, false, 'e) link não altera pagamento');

console.log('login-real: provas a-e ok');
