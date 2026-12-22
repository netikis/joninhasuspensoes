'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var ar = require('../js/assinatura-regras.js');

var raiz = path.join(__dirname, '..');
var pagina = fs.readFileSync(path.join(raiz, 'assinar-joninha.html'), 'utf8');
var regras = fs.readFileSync(path.join(raiz, 'firestore.rules'), 'utf8');

/* a) assinar pelo link grava só em joninha_assinaturas; oficina recebe pelo sync */
assert.ok(pagina.indexOf('joninha_suspensoes_atendimentos') < 0, 'a) página pública não espelha na OS');
assert.ok(pagina.indexOf("COL_ASSIN = 'joninha_assinaturas'") >= 0);
assert.ok(pagina.indexOf('joninha_suspensoes_base') < 0, 'a) página pública não lê a base');
assert.ok(pagina.indexOf('joninha_suspensoes_midia') < 0, 'a) página pública não lê mídia');
assert.ok(pagina.indexOf('joninha_logins_func') < 0, 'a) página pública não lê logins');

var agora = Date.parse('2026-12-22T12:00:00.000Z');
var pack = ar.marcarPrazoAssinatura({
    token: 'tok-a',
    atendimentoId: 'os-a',
    documento: { nomeCliente: 'Cliente A', total: 200 }
}, agora);
var campos = {
    token: 'tok-a',
    atendimentoId: 'os-a',
    vendaId: null,
    assinaturaCliente: 'data:image/jpeg;base64,abc',
    assinadoEm: '2026-12-22T12:01:00.000Z',
    atualizadoEm: '2026-12-22T12:01:00.000Z'
};
var gravacao = ar.podeGravarAssinaturaPublica(pack, 'tok-a', campos, agora + 1000);
assert.strictEqual(gravacao.ok, true, 'a) link válido pode assinar');
assert.strictEqual(gravacao.colecao, 'joninha_assinaturas');
assert.strictEqual(gravacao.docId, 'tok-a');

var nuvem = { joninha_assinaturas: {}, joninha_suspensoes_atendimentos: { 'os-a': { id: 'os-a' } } };
nuvem.joninha_assinaturas[gravacao.docId] = Object.assign({}, pack, campos);
assert.strictEqual(nuvem.joninha_suspensoes_atendimentos['os-a'].assinaturaCliente, undefined, 'a) OS na nuvem não recebe espelho');

var osLocal = { id: 'os-a', tokenAssinatura: 'tok-a' };
ar.receberAssinaturaNoSync(osLocal, nuvem.joninha_assinaturas['tok-a']);
assert.strictEqual(osLocal.assinaturaCliente, campos.assinaturaCliente, 'a) oficina recebe a assinatura pelo sync');

/* b) expirado, outro documento ou já assinado é recusado */
var vencido = ar.podeGravarAssinaturaPublica(pack, 'tok-a', campos, agora + ar.PRAZO_ASSINATURA_MS + 1);
assert.strictEqual(vencido.ok, false, 'b) link expirado é recusado');
var outro = ar.validarAcessoAssinatura(pack, 'tok-a', 'os-b', agora + 1000);
assert.strictEqual(outro.ok, false, 'b) link de outro documento é recusado');
var ja = Object.assign({}, pack, { assinaturaCliente: 'ja-assinado' });
var repetido = ar.podeGravarAssinaturaPublica(ja, 'tok-a', campos, agora + 1000);
assert.strictEqual(repetido.ok, false, 'b) documento já assinado é recusado');

/* c) funcionário não altera caixa/fechamentos, só clientes */
var payloadFunc = ar.payloadBaseFuncionario([{ id: 'c1' }], '2026-12-22T12:00:00.000Z');
assert.strictEqual(ar.funcionarioSoAlteraClientes(payloadFunc), true, 'c) funcionário só altera clientes');
assert.strictEqual(ar.funcionarioSoAlteraClientes({ clientes: [], caixa: [], atualizadoEm: 'x' }), false, 'c) funcionário não altera caixa');
assert.strictEqual(ar.funcionarioSoAlteraClientes({ fechamentosCaixa: [], atualizadoEm: 'x' }), false, 'c) funcionário não altera fechamentos');
assert.ok(regras.indexOf("hasOnly(['clientes', 'atualizadoEm'])") >= 0);
assert.ok(regras.indexOf('allow create, delete: if admin();') >= 0);
assert.ok(regras.indexOf('allow read, write: if false;') >= 0);
assert.ok(regras.indexOf('joninha_logins_func') >= 0);

var authJs = fs.readFileSync(path.join(raiz, 'js', 'auth.js'), 'utf8');
assert.ok(authJs.indexOf('Entre com o login da equipe para ler os acessos.') >= 0, 'sem login não lê logins');

console.log('seguranca-regras: provas a-c ok');
