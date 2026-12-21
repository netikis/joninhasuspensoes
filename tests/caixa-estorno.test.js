'use strict';
var assert = require('assert');
var est = require('../js/caixa-estorno.js');
var cx = require('../js/caixa-sync.js');

function estadoDoisRecebimentos() {
    return {
        atendimentos: [{
            id: 'os-2',
            placa: 'ABC1D23',
            clienteNome: 'Cliente',
            total: 200,
            valorRecebido: 200,
            saldoAberto: 0,
            statusPagamento: 'PAGO',
            canalRecebimento: 'oficial',
            recebimentos: [
                { id: 'rec-a', forma: 'Dinheiro', valor: 80 },
                { id: 'rec-b', forma: 'PIX', valor: 120 }
            ]
        }],
        orcamentos: [],
        caixa: [{
            id: 'lanc-a',
            tipo: 'entrada',
            atendimentoId: 'os-2',
            recebimentoId: 'rec-a',
            valor: 80,
            forma: 'Dinheiro',
            conta: 'balcao'
        }],
        caixaBanco: [{
            id: 'lanc-b',
            tipo: 'entrada',
            atendimentoId: 'os-2',
            recebimentoId: 'rec-b',
            valor: 120,
            forma: 'PIX',
            conta: 'banco'
        }],
        pendentes: [],
        historicoEstornos: [],
        caixaConfig: { osBloqueadasCaixa: { 'os-2': '2026-01-01' } }
    };
}

var meta = { motivo: 'cliente desistiu de uma parte', quem: 'operador', quando: '2026-12-21T12:00:00.000Z', novoEstornoId: 'est-a' };
var st = estadoDoisRecebimentos();
var r1 = est.estornarUmLancamento(st, 'lanc-a', meta);
assert.strictEqual(r1.ok, true);
var os = st.atendimentos[0];
var ativosCaixa = st.caixa.filter(est.lancamentoAtivoNoCaixa);
var ativosBanco = st.caixaBanco.filter(est.lancamentoAtivoNoCaixa);
assert.strictEqual(ativosCaixa.length, 0, 'a) o lancamento clicado sai do caixa ativo');
assert.strictEqual(ativosBanco.length, 1, 'a) o outro recebimento no banco permanece');
assert.strictEqual(ativosBanco[0].id, 'lanc-b');
assert.strictEqual(os.valorRecebido, 120, 'a) valor recebido volta para o que sobrou');
assert.strictEqual(os.saldoAberto, 80, 'a) saldo aberto volta certo');
assert.strictEqual(os.statusPagamento, 'PARCIAL', 'a) OS nao continua PAGO');
assert.strictEqual(st.pendentes.length, 1, 'a) conta a receber volta com o saldo');
assert.strictEqual(st.pendentes[0].valor, 80);
assert.ok(st.caixa.some(function (l) { return l.estornoDe === 'lanc-a'; }), 'a) estorno fica vinculado ao lancamento original');
assert.strictEqual(st.historicoEstornos[0].motivo, meta.motivo);
assert.strictEqual(st.historicoEstornos[0].quem, 'operador');
assert.ok(!st.caixaConfig.osBloqueadasCaixa['os-2'], 'b) OS nao fica bloqueada no caixa');

os.recebimentos.push({ id: 'rec-c', forma: 'Dinheiro', valor: 80 });
os.valorRecebido = 200;
os.saldoAberto = 0;
os.statusPagamento = 'PAGO';
st.caixa.push({
    id: 'lanc-c',
    tipo: 'entrada',
    atendimentoId: 'os-2',
    recebimentoId: 'rec-c',
    valor: 80,
    forma: 'Dinheiro',
    conta: 'balcao'
});
var linhas = st.caixa.concat(st.caixaBanco);
var plano1 = cx.planoCaixaOs(os, linhas, 'oficial', 200);
var plano2 = cx.planoCaixaOs(os, linhas, 'oficial', 200);
assert.strictEqual(plano1.criar.length, 0, 'b) receber de novo nao relanca o que ja entrou');
assert.strictEqual(plano2.criar.length, 0, 'b) sincronizar de novo nao duplica');

assert.strictEqual(
    est.alteracaoFinanceiraOs(os, 250, os.itens || []),
    true,
    'c) mudar o valor de OS recebida e bloqueado'
);
assert.strictEqual(
    est.alteracaoFinanceiraOs({ statusPagamento: 'PENDENTE', total: 200, itens: [] }, 250, []),
    false,
    'c) OS sem recebimento continua editavel'
);

var stDel = estadoDoisRecebimentos();
stDel.pendentes = [{ id: 'pd-1', atendimentoId: 'os-2', valor: 10, status: 'aberto' }];
var canc = est.cancelarDocumentoRecebido(stDel, 'os', 'os-2', {
    motivo: 'OS lancada errada',
    quem: 'operador',
    quando: '2026-12-21T13:00:00.000Z'
});
assert.strictEqual(canc.ok, true);
assert.strictEqual(canc.orfaosCaixa, 0, 'd) nao sobra lancamento ativo');
assert.strictEqual(canc.orfaosPendentes, 0, 'd) nao sobra conta a receber aberta');
assert.strictEqual(stDel.atendimentos[0].statusPagamento, 'CANCELADO');
assert.strictEqual(est.linhasAtivasDoDoc(stDel, 'atendimentoId', 'os-2').length, 0);
assert.ok(stDel.caixaBanco.some(function (l) { return l.estornoDe === 'lanc-b'; }));
assert.strictEqual(stDel.historicoEstornos.filter(function (h) { return h.tipo === 'cancelamento'; }).length, 1);

console.log('caixa-estorno: provas a-d ok');
