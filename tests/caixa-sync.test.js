'use strict';
var assert = require('assert');
var cx = require('../js/caixa-sync.js');

function osBase(extra) {
    return Object.assign({
        id: 'os-1',
        statusPagamento: 'PAGO',
        canalRecebimento: 'oficial',
        formaPagamento: 'Dinheiro',
        itens: [{ valor: 200 }]
    }, extra || {});
}

function soma(plano) {
    return (plano.criar || []).reduce(function (s, x) { return s + x.valor; }, 0);
}

function aplicar(linhas, plano, docId, campo) {
    (plano.criar || []).forEach(function (item) {
        var linha = { tipo: 'entrada', valor: item.valor, forma: item.forma, recebimentoId: item.recebimentoId, conta: item.conta };
        linha[campo] = docId;
        linhas.push(linha);
    });
}

var interna = osBase({
    canalRecebimento: 'interno',
    total: 2000,
    valorRecebido: 2000,
    recebimentos: [{ id: 'r1', forma: 'Dinheiro', valor: 2000 }]
});
var planoInterna = cx.planoCaixaOs(interna, [], 'oficial', 2000);
assert.strictEqual(planoInterna.ignorar, 'canal');
assert.strictEqual(planoInterna.criar.length, 0, 'a) OS interna nao entra no caixa oficial');

var planoOficialNoInterno = cx.planoCaixaOs(osBase({ total: 500, valorRecebido: 500 }), [], 'interno', 500);
assert.strictEqual(planoOficialNoInterno.ignorar, 'canal', 'a) OS oficial nao entra no caixa interno');
assert.ok(cx.osPertenceAoCanal(interna, 'interno'));
assert.ok(!cx.osPertenceAoCanal(interna, 'oficial'));

var cemPorCento = osBase({
    total: 0,
    valorRecebido: 0,
    descontoReais: 200
});
var planoZero = cx.planoCaixaOs(cemPorCento, [], 'oficial', 200);
assert.strictEqual(planoZero.criar.length, 0, 'b) desconto de 100% nao gera entrada');
assert.strictEqual(planoZero.alvo, 0);
assert.notStrictEqual(cx.alvoValorCaixa({ total: 0 }, 'total', 200), 200, 'zero informado nao cai no bruto');
assert.strictEqual(cx.alvoValorCaixa({}, 'total', 200), 200, 'campo ausente ainda pode usar os itens');

var comRec = osBase({
    total: 150,
    valorRecebido: 150,
    recebimentos: [
        { id: 'pix-1', forma: 'PIX', valor: 100 },
        { id: 'din-1', forma: 'Dinheiro', valor: 50 }
    ]
});
var linhas = [];
var p1 = cx.planoCaixaOs(comRec, linhas, 'oficial', 200);
aplicar(linhas, p1, comRec.id, 'atendimentoId');
var p2 = cx.planoCaixaOs(comRec, linhas, 'oficial', 200);
assert.strictEqual(p1.criar.length, 2);
assert.strictEqual(p2.criar.length, 0, 'c) sincronizar duas vezes nao duplica');

var legado = [{ tipo: 'entrada', atendimentoId: 'os-1', valor: 100, forma: 'Dinheiro' }];
var semId = osBase({
    total: 150,
    valorRecebido: 150,
    recebimentos: [{ forma: 'Dinheiro', valor: 150 }]
});
var pLegado = cx.planoCaixaOs(semId, legado, 'oficial', 200);
assert.strictEqual(pLegado.criar.length, 0, 'c) lancamento antigo sem id nao e recriado nem completado');
assert.strictEqual(legado.length, 1, 'c) lancamento antigo nao e apagado');
var comNovo = osBase({
    total: 150,
    valorRecebido: 150,
    recebimentos: [{ id: 'novo-1', forma: 'PIX', valor: 50 }]
});
var pNovo = cx.planoCaixaOs(comNovo, legado, 'oficial', 200);
assert.strictEqual(pNovo.criar.length, 1, 'c) recebimento novo, com id, entra mesmo com lancamento antigo');
assert.strictEqual(pNovo.criar[0].recebimentoId, 'novo-1');

var comDesc = osBase({
    id: 'os-desc',
    total: 150,
    valorRecebido: 150,
    descontoReais: 50,
    recebimentos: [
        { id: 'm1', forma: 'PIX', valor: 100 },
        { id: 'm2', forma: 'Dinheiro', valor: 50 }
    ]
});
var planoDesc = cx.planoCaixaOs(comDesc, [], 'oficial', 200);
assert.strictEqual(soma(planoDesc), 150, 'd) split com desconto soma o recebido');
assert.strictEqual(planoDesc.criar[0].conta, 'banco');
assert.strictEqual(planoDesc.criar[1].conta, 'balcao');
assert.strictEqual(planoDesc.criar.length, 2, 'd) pagamento misto lanca cada parte uma vez');

var estourado = osBase({
    id: 'os-ex',
    total: 150,
    valorRecebido: 150,
    recebimentos: [
        { id: 'e1', forma: 'PIX', valor: 200 },
        { id: 'e2', forma: 'Dinheiro', valor: 80 }
    ]
});
assert.strictEqual(soma(cx.planoCaixaOs(estourado, [], 'oficial', 200)), 150, 'd) excesso do split nao passa do recebido');

assert.strictEqual(cx.recebimentoOsExcedeSaldo(150, 0, 200), true, 'e) excesso acima do saldo e detectado');
assert.strictEqual(cx.recebimentoOsExcedeSaldo(150, 50, 100), false, 'e) valor que fecha o saldo passa');
assert.strictEqual(cx.recebimentoOsExcedeSaldo(0, 0, 10), true, 'e) total zero nao aceita recebimento');

console.log('caixa-sync: 5 provas ok');
