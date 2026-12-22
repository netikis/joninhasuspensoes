'use strict';
/* Funcionário faz OS. Recebimento, caixa e papel ficam com o admin. Sem DOM. */

var PAINEIS_OS_FUNCIONARIO = ['painelVeiculo', 'painelHistorico'];
var CAMPOS_RECEBIMENTO_OS = [
    'valorRecebido', 'saldoAberto', 'statusPagamento', 'recebimentos',
    'formaPagamento', 'canalRecebimento', 'recebidoEm', 'dataPagamento', 'pagoEm',
    'ehBoleto', 'boletoDias', 'dataVencimento', 'enviadoAoCaixa'
];

function funcionarioSoPainelOs(painelId) {
    return PAINEIS_OS_FUNCIONARIO.indexOf(painelId) >= 0;
}

function osTemRecebimento(os) {
    if (!os) return false;
    if (Number(os.valorRecebido) > 0.009) return true;
    if (os.recebimentos && os.recebimentos.length) return true;
    var st = String(os.statusPagamento || '').toUpperCase();
    return st === 'PAGO' || st === 'PARCIAL';
}

function osNasceSemRecebimento(os) {
    var out = Object.assign({}, os || {});
    out.valorRecebido = 0;
    out.recebimentos = [];
    out.formaPagamento = '';
    out.saldoAberto = Number(out.total) || 0;
    out.statusPagamento = 'PENDENTE';
    out.enviadoAoCaixa = false;
    delete out.canalRecebimento;
    delete out.recebidoEm;
    delete out.dataPagamento;
    delete out.pagoEm;
    delete out.ehBoleto;
    delete out.boletoDias;
    delete out.dataVencimento;
    return out;
}

function funcionarioPreservaRecebimento(payload, existente) {
    var out = Object.assign({}, payload || {});
    if (!existente) return osNasceSemRecebimento(out);
    CAMPOS_RECEBIMENTO_OS.forEach(function (campo) {
        if (existente[campo] !== undefined) out[campo] = existente[campo];
        else delete out[campo];
    });
    return out;
}

function copiarRecebimentoDaNuvem(docOut, existenteNuvem) {
    var out = Object.assign({}, docOut || {});
    if (!existenteNuvem) return osNasceSemRecebimento(out);
    CAMPOS_RECEBIMENTO_OS.forEach(function (campo) {
        if (existenteNuvem[campo] !== undefined) out[campo] = existenteNuvem[campo];
        else delete out[campo];
    });
    return out;
}

function funcionarioPodeReceber() {
    return false;
}

function funcionarioPodeEstornar() {
    return false;
}

function funcionarioPodeExcluirOs(os) {
    return !osTemRecebimento(os);
}

function funcionarioAlteraPapel() {
    return false;
}

function papelPermiteEntrada(registro) {
    if (!registro || registro.ativo === false) return false;
    return registro.papel === 'admin' || registro.papel === 'funcionario';
}

function recebimentoEntraUmaVez(caixa, lancamento) {
    var lista = caixa || [];
    var id = lancamento && (lancamento.recebimentoId || lancamento.id);
    var ja = lista.some(function (l) {
        return l && id && (String(l.recebimentoId || '') === String(id) || String(l.id || '') === String(id));
    });
    if (ja) return { caixa: lista, gravou: false };
    return { caixa: lista.concat([lancamento]), gravou: true };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        PAINEIS_OS_FUNCIONARIO: PAINEIS_OS_FUNCIONARIO,
        CAMPOS_RECEBIMENTO_OS: CAMPOS_RECEBIMENTO_OS,
        funcionarioSoPainelOs: funcionarioSoPainelOs,
        osTemRecebimento: osTemRecebimento,
        osNasceSemRecebimento: osNasceSemRecebimento,
        funcionarioPreservaRecebimento: funcionarioPreservaRecebimento,
        copiarRecebimentoDaNuvem: copiarRecebimentoDaNuvem,
        funcionarioPodeReceber: funcionarioPodeReceber,
        funcionarioPodeEstornar: funcionarioPodeEstornar,
        funcionarioPodeExcluirOs: funcionarioPodeExcluirOs,
        funcionarioAlteraPapel: funcionarioAlteraPapel,
        papelPermiteEntrada: papelPermiteEntrada,
        recebimentoEntraUmaVez: recebimentoEntraUmaVez
    };
}
