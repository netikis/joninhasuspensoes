'use strict';
/* Papel da sessão vem do registro ligado ao uid. Valor no navegador não decide. Sem DOM. */

var PAINEIS_FUNCIONARIO = ['painelVeiculo', 'painelHistorico'];

function papelValido(p) {
    return p === 'admin' || p === 'funcionario';
}

function registroDoUid(registros, uid) {
    if (!uid || !registros) return null;
    if (Array.isArray(registros)) {
        for (var i = 0; i < registros.length; i++) {
            if (registros[i] && String(registros[i].uid) === String(uid)) return registros[i];
        }
        return null;
    }
    var r = registros[uid] || registros[String(uid)];
    if (r && String(r.uid || uid) === String(uid)) return r;
    return null;
}

function papelDaSessao(entrada) {
    entrada = entrada || {};
    var user = entrada.authUser || null;
    var forjado = entrada.sessaoNavegador || null;
    void forjado;
    if (!user || !user.uid || user.isAnonymous) {
        return { papel: null, funcionarioId: null, motivo: 'sem-auth' };
    }
    var reg = registroDoUid(entrada.registros, user.uid);
    if (reg && String(reg.uid) === String(user.uid) && papelValido(reg.papel) && reg.ativo !== false) {
        if (reg.papel === 'funcionario' && entrada.funcionarios) {
            var fid = reg.funcionarioId || null;
            var cad = null;
            for (var fi = 0; fi < entrada.funcionarios.length; fi++) {
                if (entrada.funcionarios[fi] && String(entrada.funcionarios[fi].id) === String(fid)) {
                    cad = entrada.funcionarios[fi];
                    break;
                }
            }
            if (cad && cad.ativo === false) {
                return { papel: null, funcionarioId: null, motivo: 'desativado' };
            }
        }
        return {
            papel: reg.papel,
            funcionarioId: reg.papel === 'funcionario' ? (reg.funcionarioId || null) : null,
            motivo: 'registro-uid'
        };
    }
    /* Admin só entra com registro ativo. E-mail sem registro não vira admin. */
    return { papel: null, funcionarioId: null, motivo: 'sem-registro' };
}

function podeAbrirPainel(papel, painelId) {
    if (papel === 'admin') return true;
    if (papel === 'funcionario') return PAINEIS_FUNCIONARIO.indexOf(painelId) >= 0;
    return false;
}

function sessaoForjadaViraAdmin(sessaoNavegador, authUser, registros) {
    var r = papelDaSessao({
        authUser: authUser || null,
        registros: registros || {},
        sessaoNavegador: sessaoNavegador,
        regrasAbertas: true
    });
    return r.papel === 'admin' && !(authUser && authUser.uid && !authUser.isAnonymous);
}

function camposSenhaProibidos() {
    return ['senha', 'loginSenha', 'password', 'loginSenhaHash'];
}

function contemSenhaTexto(obj, senha) {
    if (obj == null) return false;
    var alvo = senha == null ? null : String(senha);
    if (typeof obj === 'string') return alvo != null && alvo !== '' && obj.indexOf(alvo) >= 0;
    if (typeof obj !== 'object') return false;
    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var v = obj[k];
        if ((k === 'senha' || k === 'loginSenha' || k === 'password') && v) return true;
        if (contemSenhaTexto(v, senha)) return true;
    }
    return false;
}

function registroAcessoSemSenha(dados) {
    dados = dados || {};
    return {
        uid: String(dados.uid || ''),
        funcionarioId: String(dados.funcionarioId || ''),
        papel: 'funcionario',
        email: String(dados.email || '').trim().toLowerCase(),
        ativo: dados.ativo !== false,
        migradoEm: dados.migradoEm || new Date().toISOString()
    };
}

function funcionarioMigrado(f) {
    return !!(f && f.authUid && f.loginMigrado === true);
}

function mapaMigracaoLogin(funcionarios) {
    var migrados = [];
    var faltam = [];
    (funcionarios || []).forEach(function (f) {
        if (!f || f.ativo === false) return;
        var item = { id: f.id, nome: f.nome || '', email: f.loginEmail || '' };
        if (funcionarioMigrado(f)) migrados.push(item);
        else faltam.push(item);
    });
    return { migrados: migrados, faltam: faltam };
}

function podeEntrarCaminhoAtual(funcionario, regrasAbertas) {
    if (regrasAbertas === false) return false;
    if (!funcionario || funcionario.ativo === false) return false;
    if (funcionarioMigrado(funcionario)) return false;
    return !!(funcionario.loginUsuario && (funcionario.loginSenha || funcionario.loginSenhaHash));
}

function limparSenhaDoCadastroNovo(funcionario) {
    var out = Object.assign({}, funcionario || {});
    delete out.loginSenha;
    delete out.senha;
    delete out.password;
    return out;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        PAINEIS_FUNCIONARIO: PAINEIS_FUNCIONARIO,
        papelDaSessao: papelDaSessao,
        podeAbrirPainel: podeAbrirPainel,
        sessaoForjadaViraAdmin: sessaoForjadaViraAdmin,
        contemSenhaTexto: contemSenhaTexto,
        registroAcessoSemSenha: registroAcessoSemSenha,
        funcionarioMigrado: funcionarioMigrado,
        mapaMigracaoLogin: mapaMigracaoLogin,
        podeEntrarCaminhoAtual: podeEntrarCaminhoAtual,
        limparSenhaDoCadastroNovo: limparSenhaDoCadastroNovo
    };
}
