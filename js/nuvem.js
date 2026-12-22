'use strict';
/* Joninha — nuvem Firebase / sync (etapa 2.2) */

function configNuvemInjetada() {
    var c = window.JONINHA_FIREBASE_CONFIG;
    if (!c || typeof c !== 'object') return null;
    if (!c.apiKey || !c.projectId) return null;
    return {
        apiKey: String(c.apiKey || '').trim(),
        authDomain: String(c.authDomain || '').trim(),
        projectId: String(c.projectId || '').trim(),
        storageBucket: String(c.storageBucket || '').trim(),
        messagingSenderId: String(c.messagingSenderId || '').trim(),
        appId: String(c.appId || '').trim(),
        email: String(c.email || '').trim(),
        senha: String(c.senha || '')
    };
}

function carregarConfigNuvem() {
    var local = null;
    try {
        local = JSON.parse(localStorage.getItem(NUVEM_KEY) || 'null');
    } catch (e) {
        local = null;
    }
    var inj = configNuvemInjetada();
    if (!local && !inj) return null;
    if (!local) return inj;
    if (!inj) return local;
    return {
        apiKey: local.apiKey || inj.apiKey,
        authDomain: local.authDomain || inj.authDomain,
        projectId: local.projectId || inj.projectId,
        storageBucket: local.storageBucket || inj.storageBucket,
        messagingSenderId: local.messagingSenderId || inj.messagingSenderId,
        appId: local.appId || inj.appId,
        email: local.email || inj.email,
        senha: local.senha || inj.senha
    };
}

function salvarConfigNuvem(cfg) {
    if (!cfg) localStorage.removeItem(NUVEM_KEY);
    else localStorage.setItem(NUVEM_KEY, JSON.stringify(cfg));
}

function atualizarStatusNuvemUI() {
    var el = document.getElementById('nuvemStatusTexto') ||
        document.getElementById('statusNuvem') ||
        document.getElementById('nuvemStatus');
    if (!el) return;
    var cfg = carregarConfigNuvem();
    var user = _fbSessao && _fbSessao.auth && _fbSessao.auth.currentUser;
    if (!cfg || !cfg.apiKey || !cfg.projectId) {
        el.className = 'config-status aviso';
        el.innerHTML = '<strong>Nuvem:</strong> faltam chaves — rode <code>npm run build</code> com o arquivo .env.';
        return;
    }
    if (user && nuvemEmPausa()) {
        el.className = 'config-status aviso';
        el.innerHTML = '<strong>Nuvem:</strong> ' + esc(MSG_NUVEM_SEM_RESPOSTA) + '. Os dados ficam no aparelho; toque em Sincronizar para tentar de novo.';
    } else if (user) {
        el.className = 'config-status';
        var syncTxt = _syncUltimaOkEm
            ? ' · última sync ' + esc(fmtHoraSync(_syncUltimaOkEm))
            : '';
        el.innerHTML = '<strong>Nuvem:</strong> conectado como ' + esc(user.email || (user.isAnonymous ? 'acesso sem e-mail' : 'usuário')) +
            ' · ' + esc(cfg.projectId) +
            ' · sync automática' + syncTxt +
            (_syncEmAndamento ? ' · sincronizando' + (_syncProgresso ? ' (' + esc(_syncProgresso) + ')' : '…') : '') + '.';
    } else {
        el.className = 'config-status aviso';
        el.innerHTML = '<strong>Nuvem:</strong> entre com e-mail/senha do Firebase Authentication.';
    }
}

var _fbSessao = null;
var _fbMods = null;
var _syncEmAndamento = false;
var _syncDebounceTimer = null;
var _syncIntervalId = null;
var _syncUltimaOkEm = 0;
try {
    var _ultSyncRaw = localStorage.getItem('joninha_suspensoes_sync_ultima');
    if (_ultSyncRaw) _syncUltimaOkEm = Number(_ultSyncRaw) || 0;
} catch (eUlt0) { /* ok */ }
var _syncListenersLigados = false;

function fmtHoraSync(ts) {
    try {
        var d = new Date(ts);
        return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    } catch (e) {
        return '';
    }
}

function usuarioNuvemLogado() {
    return !!(!_fbSessao || !_fbSessao.auth ? false : _fbSessao.auth.currentUser);
}

function usuarioNuvemEhAnonimo() {
    var u = _fbSessao && _fbSessao.auth && _fbSessao.auth.currentUser;
    return !!(u && u.isAnonymous);
}

/* Admin e-mail OU anônimo (funcionário no celular) */
async function garantirSessaoNuvemQualquer() {
    var cfg = carregarConfigNuvem();
    if (!cfg || !cfg.apiKey || !cfg.projectId) return false;
    try {
        var sessao = await initFirebaseApp();
        if (sessao.auth.currentUser) return true;
        await sessao.authMod.signInAnonymously(sessao.auth);
        return !!(sessao.auth.currentUser);
    } catch (e) {
        console.warn('garantirSessaoNuvemQualquer:', e);
        return false;
    }
}

var _syncDeNovo = false;
var SYNC_TRAVA_KEY = 'joninha_suspensoes_sync_trava';
var SYNC_PENDENTE_KEY = 'joninha_suspensoes_sync_pendente';
var _syncAbaId = 'aba-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
var _syncFalhasSeguidas = 0;

function marcarSyncPendente() {
    try { localStorage.setItem(SYNC_PENDENTE_KEY, '1'); } catch (e) { /* ok */ }
}

function syncPendenteLocal() {
    try { return localStorage.getItem(SYNC_PENDENTE_KEY) === '1'; } catch (e) { return false; }
}

function limparSyncPendente() {
    try { localStorage.removeItem(SYNC_PENDENTE_KEY); } catch (e) { /* ok */ }
}

function lerTravaSync() {
    try { return JSON.parse(localStorage.getItem(SYNC_TRAVA_KEY) || 'null'); } catch (e) { return null; }
}

function pegarTravaSync() {
    var agora = Date.now();
    var trava = lerTravaSync();
    if (typeof travaSyncLivre === 'function' && !travaSyncLivre(trava, _syncAbaId, agora)) return false;
    try {
        localStorage.setItem(SYNC_TRAVA_KEY, JSON.stringify({
            abaId: _syncAbaId,
            expiraEm: agora + (typeof SYNC_TRAVA_MS !== 'undefined' ? SYNC_TRAVA_MS : 120000)
        }));
    } catch (e) { return true; }
    var conf = lerTravaSync();
    return !conf || String(conf.abaId) === String(_syncAbaId);
}

function soltarTravaSync() {
    var trava = lerTravaSync();
    if (trava && String(trava.abaId) === String(_syncAbaId)) {
        try { localStorage.removeItem(SYNC_TRAVA_KEY); } catch (e) { /* ok */ }
    }
}

function ultimoSyncOkMs() {
    if (_syncUltimaOkEm) return _syncUltimaOkEm;
    try { return Number(localStorage.getItem(SYNC_ULTIMA_KEY) || 0); } catch (e) { return 0; }
}

function agendarSyncAutomatico(motivo) {
    if (motivo === 'salvar') marcarSyncPendente();
    if (syncTravado()) {
        if (motivo === 'salvar') _syncDeNovo = true;
        return;
    }
    var cfg = carregarConfigNuvem();
    if (!cfg || !cfg.apiKey || !cfg.projectId) return;
    /* Ao salvar, agenda mesmo com aba em segundo plano (envia o que acabou de mudar) */
    if (motivo !== 'salvar' && document.hidden) return;
    if (motivo !== 'salvar' && typeof deveSyncAutomatico === 'function') {
        var pausaAte = 0;
        try { pausaAte = Number(localStorage.getItem(NUVEM_PAUSA_KEY) || 0); } catch (eP) { /* ok */ }
        if (!deveSyncAutomatico({
            motivo: motivo || 'intervalo',
            visivel: !document.hidden,
            pendenteLocal: syncPendenteLocal(),
            ultimoOk: ultimoSyncOkMs(),
            pausaAte: pausaAte
        }, Date.now())) return;
    }
    clearTimeout(_syncDebounceTimer);
    _syncDebounceTimer = setTimeout(function () {
        if (syncTravado()) {
            if (motivo === 'salvar') _syncDeNovo = true;
            return;
        }
        if (motivo !== 'salvar' && document.hidden) return;
        dispararSyncConformeSessao({ silencioso: true, motivo: motivo || 'auto' }).catch(function () { /* offline */ });
    }, motivo === 'salvar' ? 2800 : 800);
}

async function dispararSyncConformeSessao(opts) {
    opts = opts || {};
    if (opts.silencioso && nuvemEmPausa()) return;
    if (!opts.travaJaPega && !pegarTravaSync()) return;
    try {
        var okAuth = usuarioNuvemLogado() || await garantirSessaoNuvemQualquer();
        if (!okAuth) return;
        if (sessaoFuncionarioId && usuarioNuvemEhAnonimo()) {
            return await sincronizarOficinaNuvem(opts);
        }
        if (sessaoFuncionarioId) {
            /* Funcionário com sessão Admin já logada: sync oficina (não mexe caixa no push cego) */
            return await sincronizarOficinaNuvem(opts);
        }
        return await sincronizarTodosNuvem(opts);
    } finally {
        if (!opts.travaJaPega) soltarTravaSync();
    }
}

function iniciarSyncAutomatico() {
    if (_syncIntervalId) return;
    /* A cada 60s, se a aba estiver aberta */
    _syncIntervalId = setInterval(function () {
        if (document.hidden) return;
        agendarSyncAutomatico(syncPendenteLocal() ? 'salvar' : 'intervalo');
    }, 60000);

    if (_syncListenersLigados) return;
    _syncListenersLigados = true;
    document.addEventListener('visibilitychange', function () {
        if (!document.hidden) agendarSyncAutomatico('visivel');
    });
    window.addEventListener('focus', function () {
        agendarSyncAutomatico('foco');
    });
    window.addEventListener('online', function () {
        agendarSyncAutomatico('online');
    });
}

function pararSyncAutomatico() {
    if (_syncIntervalId) {
        clearInterval(_syncIntervalId);
        _syncIntervalId = null;
    }
    clearTimeout(_syncDebounceTimer);
    _syncDebounceTimer = null;
}

async function initFirebaseApp() {
    var cfg = carregarConfigNuvem();
    if (!cfg || !cfg.apiKey || !cfg.projectId) {
        throw new Error('Nuvem sem chaves. Rode npm run build com o .env ou configure no Vercel.');
    }
    if (_fbSessao && _fbSessao.projectId === cfg.projectId && _fbSessao.auth) {
        return _fbSessao;
    }
    var firebaseConfig = {
        apiKey: cfg.apiKey,
        authDomain: cfg.authDomain || (cfg.projectId + '.firebaseapp.com'),
        projectId: cfg.projectId,
        storageBucket: cfg.storageBucket || undefined,
        messagingSenderId: cfg.messagingSenderId || '',
        appId: cfg.appId || ''
    };
    var appMod = await import('https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js');
    var authMod = await import('https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js');
    var fsMod = await import('https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js');
    _fbMods = { appMod: appMod, authMod: authMod, fsMod: fsMod };
    var appName = 'joninha-' + cfg.projectId;
    var app;
    try {
        app = appMod.getApp(appName);
    } catch (e) {
        app = appMod.initializeApp(firebaseConfig, appName);
    }
    var auth = authMod.getAuth(app);
    try {
        await authMod.setPersistence(auth, authMod.browserLocalPersistence);
    } catch (e) { /* ok */ }
    var dbFs = fsMod.getFirestore(app);
    _fbSessao = { projectId: cfg.projectId, app: app, auth: auth, dbFs: dbFs, fsMod: fsMod, authMod: authMod };
    return _fbSessao;
}

async function initnuvemApp() { return initFirebaseApp(); }

async function obterSessaoFirebase() {
    var sessao = await initFirebaseApp();
    if (!sessao.auth.currentUser) {
        throw new Error('Faça login com o e-mail e senha do Firebase para usar a nuvem.');
    }
    return sessao;
}

/**
 * Firestore público (igual assinar-joninha.html) — sem Auth.
 * Usado só para ler/gravar joninha_assinaturas, espelhando o celular.
 */
var _fbAssinPublico = null;
async function obterFirestoreAssinaturasPublico() {
    var cfg = carregarConfigNuvem();
    if (!cfg || !cfg.apiKey || !cfg.projectId) return null;
    if (_fbAssinPublico && _fbAssinPublico.projectId === cfg.projectId) return _fbAssinPublico;
    var appMod = await import('https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js');
    var fsMod = await import('https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js');
    var appName = 'joninha-assin-pub-' + cfg.projectId;
    var app;
    try { app = appMod.getApp(appName); }
    catch (e) {
        app = appMod.initializeApp({
            apiKey: cfg.apiKey,
            authDomain: cfg.authDomain || (cfg.projectId + '.firebaseapp.com'),
            projectId: cfg.projectId,
            storageBucket: cfg.storageBucket || undefined,
            messagingSenderId: cfg.messagingSenderId || '',
            appId: cfg.appId || ''
        }, appName);
    }
    _fbAssinPublico = {
        projectId: cfg.projectId,
        app: app,
        dbFs: fsMod.getFirestore(app),
        fsMod: fsMod
    };
    return _fbAssinPublico;
}

/** Remove base64 pesado (fotos/logo) do pack — evita estourar limite 1MB do Firestore */
function packAssinaturaLeveParaNuvem(pack) {
    if (!pack || typeof pack !== 'object') return pack;
    var out = {
        token: pack.token || null,
        atendimentoId: pack.atendimentoId || null,
        criadoEm: pack.criadoEm || null,
        atualizadoEm: pack.atualizadoEm || new Date().toISOString(),
        assinadoEm: pack.assinadoEm || null,
        assinaturaCliente: pack.assinaturaCliente || null
    };
    if (pack.documento && typeof pack.documento === 'object') {
        var doc = Object.assign({}, pack.documento);
        doc.empresaLogo = 'logo-joninha.jpg';
        if (Array.isArray(doc.fotos)) {
            /* Só o id no documento principal (base64 estoura 1 MB). A foto vai em {token}_foto_{id} */
            doc.fotos = doc.fotos.map(function (f, i) {
                return { id: (f && f.id) || ('f' + i) };
            }).filter(function (f) { return f.id; });
            if (!doc.fotos.length) delete doc.fotos;
        }
        out.documento = doc;
    }
    if (pack.vendaId) out.vendaId = pack.vendaId;
    if (pack.documentoId) out.documentoId = pack.documentoId;
    if (pack.expiraEm) out.expiraEm = pack.expiraEm;
    if (!out.assinaturaCliente) delete out.assinaturaCliente;
    if (!out.assinadoEm) delete out.assinadoEm;
    return out;
}

async function obterSessaonuvem() { return obterSessaoFirebase(); }

async function loginComFirebase(email, senha) {
    var sessao = await initFirebaseApp();
    await sessao.authMod.signInWithEmailAndPassword(sessao.auth, email, senha);
    return sessao.auth.currentUser;
}

async function loginComnuvem(email, senha) { return loginComFirebase(email, senha); }

async function logoutFirebase() {
    try {
        var sessao = await initFirebaseApp();
        if (sessao.auth.currentUser) {
            await sessao.authMod.signOut(sessao.auth);
        }
    } catch (e) { /* ok */ }
}

async function logoutnuvem() { return logoutFirebase(); }

/* Com a cota diária do Firebase estourada a gravação não dá erro: fica esperando para sempre */
var MSG_NUVEM_SEM_RESPOSTA = 'a nuvem não confirmou a gravação — o limite diário gratuito do Firebase pode ter acabado (volta depois das 04:00)';
var NUVEM_PAUSA_KEY = 'joninha_suspensoes_nuvem_pausa_ate';

function erroEhCotaNuvem(err) {
    var t = String((err && (err.code || err.message)) || '').toLowerCase();
    return t.indexOf('resource-exhausted') >= 0 || t.indexOf('quota') >= 0 || t.indexOf('429') >= 0;
}

function marcarPausaNuvem(ms) {
    try { localStorage.setItem(NUVEM_PAUSA_KEY, String(Date.now() + (ms || 15 * 60000))); } catch (eP) { /* ok */ }
}

function limparPausaNuvem() {
    try { localStorage.removeItem(NUVEM_PAUSA_KEY); } catch (eP) { /* ok */ }
}

function gravarNaNuvem(promessa, ms) {
    var timer;
    return Promise.race([
        Promise.resolve(promessa).then(function (v) {
            if (timer) clearTimeout(timer);
            limparPausaNuvem();
            _syncFalhasSeguidas = 0;
            return v;
        }),
        new Promise(function (_, rej) {
            timer = setTimeout(function () {
                var e = new Error(MSG_NUVEM_SEM_RESPOSTA);
                e.code = 'sem-resposta';
                rej(e);
            }, ms || 45000);
        })
    ]).catch(function (err) {
        if (erroEhCotaNuvem(err) || (err && err.code === 'sem-resposta')) {
            _syncFalhasSeguidas++;
            marcarPausaNuvem(typeof pausaCrescenteMs === 'function' ? pausaCrescenteMs(_syncFalhasSeguidas) : 15 * 60000);
        }
        throw err;
    });
}

function nuvemEmPausa() {
    try { return Number(localStorage.getItem(NUVEM_PAUSA_KEY) || 0) > Date.now(); } catch (e) { return false; }
}

function digitalValor(v) {
    var s = jsonOrdenado(v);
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36) + '.' + s.length;
}

async function enviarAtendimentoNuvem(atendimento) {
    var sessao = await obterSessaonuvem();
    var fsMod = sessao.fsMod;
    var dbFs = sessao.dbFs;
    var docOut = JSON.parse(JSON.stringify(atendimento));
    var fotos = docOut.fotos || [];
    for (var i = 0; i < fotos.length; i++) {
        var f = fotos[i];
        if (f.nuvem && f.id) {
            delete f.data;
            continue;
        }
        if (!f.data || !String(f.data).startsWith('data:')) continue;
        var fotoId = f.id || ('f' + i);
        f.id = fotoId;
        try {
            f.data = await garantirFotoComprimida(f.data);
            if (!f.data || String(f.data).length > FOTO_MAX_CHARS * 1.35) {
                return { ok: false, motivo: 'foto ainda grande demais após compressão' };
            }
            await gravarNaNuvem(fsMod.setDoc(fsMod.doc(dbFs, 'joninha_suspensoes_midia', atendimento.id + '_' + fotoId), {
                atendimentoId: atendimento.id,
                fotoId: fotoId,
                data: f.data,
                comprimida: true,
                atualizadoEm: new Date().toISOString()
            }), 45000);
            delete f.data;
            f.nuvem = true;
        } catch (midErr) {
            return { ok: false, semResposta: midErr.code === 'sem-resposta', motivo: 'falha ao enviar foto: ' + (midErr.message || midErr.code || '') };
        }
    }
    docOut.fotos = fotos;
    if (!docOut.assinaturaCliente && atendimento.assinaturaCliente) {
        docOut.assinaturaCliente = atendimento.assinaturaCliente;
        docOut.assinadoEm = atendimento.assinadoEm || docOut.assinadoEm;
    }
    try {
        var snapEx = await fsMod.getDoc(fsMod.doc(dbFs, 'joninha_suspensoes_atendimentos', atendimento.id));
        if (snapEx.exists()) {
            var ex = snapEx.data() || {};
            if (ex.assinaturaCliente && !docOut.assinaturaCliente) {
                docOut.assinaturaCliente = ex.assinaturaCliente;
                docOut.assinadoEm = ex.assinadoEm || docOut.assinadoEm || null;
            }
            if (ex.tokenAssinatura && !docOut.tokenAssinatura) docOut.tokenAssinatura = ex.tokenAssinatura;
            if (typeof sessaoEhFuncionario === 'function' && sessaoEhFuncionario() && typeof copiarRecebimentoDaNuvem === 'function') {
                docOut = copiarRecebimentoDaNuvem(docOut, ex);
            }
        } else if (typeof sessaoEhFuncionario === 'function' && sessaoEhFuncionario() && typeof osNasceSemRecebimento === 'function') {
            docOut = osNasceSemRecebimento(docOut);
        }
    } catch (eEx) { /* segue */ }
    if (!docOut.assinaturaCliente && docOut.tokenAssinatura && typeof puxarAssinaturaNuvem === 'function') {
        try {
            var packAss = await puxarAssinaturaNuvem(docOut.tokenAssinatura);
            if (packAss && packAss.assinaturaCliente) {
                docOut.assinaturaCliente = packAss.assinaturaCliente;
                docOut.assinadoEm = packAss.assinadoEm || docOut.assinadoEm || null;
            }
        } catch (ePack) { /* segue */ }
    }
    if (!docOut.assinaturaCliente && docOut.id && typeof puxarAssinaturaNuvemPorAtendimentoId === 'function') {
        try {
            var packIdAss = await puxarAssinaturaNuvemPorAtendimentoId(docOut.id);
            if (packIdAss && packIdAss.assinaturaCliente) {
                docOut.assinaturaCliente = packIdAss.assinaturaCliente;
                docOut.assinadoEm = packIdAss.assinadoEm || docOut.assinadoEm || null;
                if (packIdAss.token && !docOut.tokenAssinatura) docOut.tokenAssinatura = packIdAss.token;
            }
        } catch (eIdAss) { /* segue */ }
    }
    docOut.atualizadoEm = new Date().toISOString();
    docOut.syncNuvemEm = docOut.atualizadoEm;
    docOut.digitalNuvem = digitalAtendimento(docOut);
    try {
        await gravarNaNuvem(fsMod.setDoc(fsMod.doc(dbFs, 'joninha_suspensoes_atendimentos', atendimento.id), docOut));
    } catch (osErr) {
        return { ok: false, semResposta: osErr.code === 'sem-resposta', motivo: osErr.message || osErr.code || 'falha' };
    }
    return { ok: true, atendimento: docOut };
}

async function hidratarFotosDaNuvem(atendimento) {
    if (typeof preencherFotosDoCache === 'function') {
        try { preencherFotosDoCache({ atendimentos: [atendimento] }); } catch (eCache) { /* ok */ }
    }
    var sessao = await obterSessaonuvem();
    var fsMod = sessao.fsMod;
    var dbFs = sessao.dbFs;
    var fotos = atendimento.fotos || [];
    for (var i = 0; i < fotos.length; i++) {
        var f = fotos[i];
        if (typeof fotoPrecisaBaixar === 'function' ? !fotoPrecisaBaixar(f) : (f.data || f.url || !f.id)) continue;
        try {
            var snap = await fsMod.getDoc(fsMod.doc(dbFs, 'joninha_suspensoes_midia', atendimento.id + '_' + f.id));
            if (snap.exists()) {
                var d = snap.data() || {};
                if (d.data) f.data = d.data;
                if (d.url) f.url = d.url;
            }
        } catch (e) { /* segue */ }
    }
    return atendimento;
}

var OS_MARCA_KEY = 'joninha_suspensoes_os_marca_nuvem';
var OS_FULL_KEY = 'joninha_suspensoes_os_full_em';

/* Leitura completa só no botão, na 1ª vez e a cada 30 min; no automático baixa só as OS alteradas */
async function baixarAtendimentosNuvem(localLista, opts) {
    opts = opts || {};
    var sessao = await obterSessaonuvem();
    var fsMod = sessao.fsMod;
    var dbFs = sessao.dbFs;
    var marca = '', fullEm = 0;
    try {
        marca = localStorage.getItem(OS_MARCA_KEY) || '';
        fullEm = Number(localStorage.getItem(OS_FULL_KEY) || 0);
    } catch (eM) { /* ok */ }
    var completo = typeof precisaDownloadCompletoOs === 'function'
        ? precisaDownloadCompletoOs(marca, fullEm, opts, Date.now())
        : (!!opts.completo || !marca || (Date.now() - fullEm > 24 * 60 * 60000));
    var col = fsMod.collection(dbFs, 'joninha_suspensoes_atendimentos');
    var snap;
    if (completo) {
        snap = await fsMod.getDocs(col);
    } else {
        snap = await fsMod.getDocs(fsMod.query(col, fsMod.where('atualizadoEm', '>', marca)));
    }
    var lista = [];
    var maior = marca;
    snap.forEach(function (docSnap) {
        var a = docSnap.data() || {};
        if (!a.id) a.id = docSnap.id;
        if (a.atualizadoEm && String(a.atualizadoEm) > maior) maior = String(a.atualizadoEm);
        lista.push(a);
    });
    lista.maiorMarca = maior;
    lista.downloadCompleto = completo;
    return lista;
}

function gravarMarcaOsDepoisDeMesclar(lista) {
    try {
        if (lista && lista.maiorMarca) localStorage.setItem(OS_MARCA_KEY, lista.maiorMarca);
        if (lista && lista.downloadCompleto) localStorage.setItem(OS_FULL_KEY, String(Date.now()));
    } catch (eS) { /* ok */ }
}

var CAMPOS_FORA_DA_DIGITAL = { syncNuvemEm: 1, atualizadoEm: 1, digitalNuvem: 1, fotos: 1 };

function jsonOrdenado(v) {
    if (v === undefined) return 'null';
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(jsonOrdenado).join(',') + ']';
    return '{' + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; }).map(function (k) {
        return JSON.stringify(k) + ':' + jsonOrdenado(v[k]);
    }).join(',') + '}';
}

function digitalAtendimento(a) {
    var base = {};
    Object.keys(a || {}).forEach(function (k) {
        if (!CAMPOS_FORA_DA_DIGITAL[k]) base[k] = a[k];
    });
    base.fotos = (a.fotos || []).map(function (f) { return f && f.id; });
    return digitalValor(base);
}

function atendimentoPrecisaEnviar(a) {
    if (!a || !a.id) return false;
    if ((a.fotos || []).some(function (f) { return f && f.data && !f.nuvem; })) return true;
    return a.digitalNuvem !== digitalAtendimento(a);
}

async function enviarAtendimentosAlterados(db) {
    var ok = 0, falha = 0, motivo = '', semResposta = false;
    var lista = db.atendimentos || [];
    var idx = [];
    lista.forEach(function (a, i) { if (atendimentoPrecisaEnviar(a)) idx.push(i); });
    for (var k = 0; k < idx.length; k++) {
        var i = idx[k];
        var at = lista[i];
        _syncProgresso = 'enviando OS ' + (k + 1) + ' de ' + idx.length;
        atualizarStatusNuvemUI();
        _syncInicioEm = Date.now();
        for (var fi = 0; fi < (at.fotos || []).length; fi++) {
            var fx = at.fotos[fi];
            if (fx && fx.data && !fx.nuvem) fx.data = await garantirFotoComprimida(fx.data);
        }
        var r;
        try {
            r = await enviarAtendimentoNuvem(at);
        } catch (eEnv) {
            r = { ok: false, motivo: eEnv && (eEnv.message || eEnv.code) };
        }
        if (!r.ok) {
            falha++;
            if (!motivo) motivo = r.motivo || 'erro';
            if (r.semResposta) {
                semResposta = true;
                falha += idx.length - k - 1;
                break;
            }
            continue;
        }
        ok++;
        var locais = at.fotos || [];
        var nuvFotos = (r.atendimento && r.atendimento.fotos) || [];
        at.syncNuvemEm = r.atendimento.syncNuvemEm;
        at.atualizadoEm = r.atendimento.atualizadoEm;
        at.digitalNuvem = r.atendimento.digitalNuvem;
        if (nuvFotos.length) {
            at.fotos = nuvFotos.map(function (fn, j) {
                var fl = locais.find(function (x) { return x && fn && x.id === fn.id; }) || locais[j] || {};
                return {
                    id: (fn && fn.id) || fl.id || uid(),
                    data: fl.data || null,
                    url: fl.url || (fn && fn.url) || null,
                    nuvem: !!(fn && fn.nuvem)
                };
            });
        }
    }
    _syncProgresso = '';
    return { ok: ok, falha: falha, total: idx.length, motivo: motivo, semResposta: semResposta };
}

/* O que foi salvo no aparelho enquanto a sync rodava não pode ser apagado pelo salvar(db) final */
function juntarMudancasDuranteSync(db) {
    try {
        var atual = carregar();
        db.excluidos = mesclarExcluidos(db.excluidos, atual.excluidos);
        var ex = garantirExcluidos(db);
        ['clientes', 'produtos', 'orcamentos', 'caixa', 'caixaBanco', 'pendentes'].forEach(function (k) {
            if (atual[k]) db[k] = mesclarListaPorId(db[k], atual[k], ex[k]);
        });
        db.atendimentos = mesclarAtendimentosComExcluidos(db.atendimentos, atual.atendimentos, ex.atendimentos);
        if (atual.caixaConfig) db.caixaConfig = mesclarCaixaConfig(db.caixaConfig, atual.caixaConfig);
        if (atual.fechamentosCaixa) db.fechamentosCaixa = mesclarFechamentosCaixa(db.fechamentosCaixa, atual.fechamentosCaixa);
    } catch (e) { /* ok */ }
    return db;
}

var _syncInicioEm = 0;
var _syncProgresso = '';
function syncTravado() {
    if (!_syncEmAndamento) return false;
    if (_syncInicioEm && Date.now() - _syncInicioEm > 180000) {
        _syncEmAndamento = false;
        return false;
    }
    return true;
}

function herdarAssinaturaOs(dest, outro) {
    if (!dest || !outro) return dest;
    if (!dest.assinaturaCliente && outro.assinaturaCliente) {
        dest.assinaturaCliente = outro.assinaturaCliente;
        dest.assinadoEm = outro.assinadoEm || dest.assinadoEm || null;
    }
    if (!dest.tokenAssinatura && outro.tokenAssinatura) dest.tokenAssinatura = outro.tokenAssinatura;
    return dest;
}

function mesclarAtendimentosLocalNuvem(localLista, nuvemLista) {
    var map = {};
    (localLista || []).forEach(function (a) {
        if (a && a.id) map[a.id] = a;
    });
    (nuvemLista || []).forEach(function (n) {
        if (!n || !n.id) return;
        var L = map[n.id];
        if (!L) {
            map[n.id] = n;
            return;
        }
        var tL = new Date(L.atualizadoEm || L.criadoEm || 0).getTime();
        var tN = new Date(n.atualizadoEm || n.criadoEm || 0).getTime();
        if (tN >= tL) {
            var fotosLoc = L.fotos || [];
            var fotosNuv = n.fotos || [];
            map[n.id] = Object.assign({}, L, n);
            herdarAssinaturaOs(map[n.id], L);
            herdarAssinaturaOs(map[n.id], n);
            if (fotosNuv.length) {
                map[n.id].fotos = fotosNuv.map(function (fn, idx) {
                    if (fn.data || fn.url) return fn;
                    var fl = fotosLoc.find(function (x) { return x.id === fn.id; }) || fotosLoc[idx];
                    if (fl && (fl.data || fl.url)) return Object.assign({}, fn, { data: fl.data || null, url: fl.url || null });
                    return fn;
                });
            } else if (fotosLoc.length) {
                map[n.id].fotos = fotosLoc;
            }
        } else {
            herdarAssinaturaOs(L, n);
            (n.fotos || []).forEach(function (fn) {
                if (!fn.id) return;
                var fl = (L.fotos || []).find(function (x) { return x.id === fn.id; });
                if (fl && !fl.data && !fl.url && (fn.data || fn.url)) {
                    fl.data = fn.data || null;
                    fl.url = fn.url || null;
                }
            });
        }
    });
    return Object.keys(map).map(function (k) { return map[k]; });
}

function mesclarAtendimentosComExcluidos(localLista, nuvemLista, mapaEx) {
    return aplicarExcluidosNaLista(mesclarAtendimentosLocalNuvem(localLista, nuvemLista), mapaEx);
}

function tempoRegistro(item, seSemData) {
    var t = new Date((item && (item.atualizadoEm || item.criadoEm)) || 0).getTime();
    if (t) return t;
    return seSemData != null ? seSemData : 0;
}

function mesclarListaPorId(localLista, nuvemLista, mapaEx) {
    var map = {};
    (localLista || []).forEach(function (x) {
        if (x && x.id) map[x.id] = x;
    });
    (nuvemLista || []).forEach(function (n) {
        if (!n || !n.id) return;
        var L = map[n.id];
        if (!L) {
            map[n.id] = n;
            return;
        }
        /* Local sem data = edição recente (evita nuvem antiga zerar preço/estoque).
           Empate: local vence. Só nuvem mais nova sobrescreve. */
        var tL = tempoRegistro(L, Date.now());
        var tN = tempoRegistro(n, 0);
        map[n.id] = tN > tL ? Object.assign({}, L, n) : Object.assign({}, n, L);
        herdarAssinaturaOs(map[n.id], L);
        herdarAssinaturaOs(map[n.id], n);
    });
    return aplicarExcluidosNaLista(Object.keys(map).map(function (k) { return map[k]; }), mapaEx);
}

function cloneParaNuvem(v) {
    try {
        return JSON.parse(JSON.stringify(v == null ? null : v));
    } catch (e) {
        return v;
    }
}

function caixaParaNuvem(lista) {
    return cloneParaNuvem(lista || []).map(function (x) {
        if (!x || !x.fechamento) return x;
        var f = x.fechamento;
        x.fechamento = {
            id: f.id,
            data: f.data,
            saldo: f.saldo,
            saldoBalcao: f.saldoBalcao,
            saldoBanco: f.saldoBanco,
            periodoDe: f.periodoDe,
            periodoAte: f.periodoAte
        };
        return x;
    });
}

function mesclarFechamentosCaixa(localLista, nuvemLista) {
    var map = {};
    function score(f) {
        if (!f) return 0;
        return (f.linhasOficina || []).length +
            (f.entradasCaixaOficina || []).length +
            (f.entradasCaixaOutras || []).length;
    }
    function add(lista) {
        (lista || []).forEach(function (f) {
            if (!f || !f.id) return;
            var id = String(f.id);
            var prev = map[id];
            if (!prev) {
                map[id] = f;
                return;
            }
            var sN = score(f);
            var sP = score(prev);
            if (sN !== sP) {
                map[id] = sN > sP ? Object.assign({}, prev, f) : Object.assign({}, f, prev);
                return;
            }
            var tN = String(f.atualizadoEm || f.criadoEm || '');
            var tP = String(prev.atualizadoEm || prev.criadoEm || '');
            map[id] = tN > tP ? Object.assign({}, prev, f) : Object.assign({}, f, prev);
        });
    }
    add(localLista);
    add(nuvemLista);
    return Object.keys(map).map(function (k) { return map[k]; });
}

function mesclarPastasMes(localMap, nuvemMap) {
    var out = {};
    [localMap || {}, nuvemMap || {}].forEach(function (src) {
        Object.keys(src).forEach(function (ym) {
            var a = out[ym];
            var b = src[ym];
            if (!b) return;
            if (!a) {
                out[ym] = b;
                return;
            }
            var sa = (Number(a.nAtend) || 0) + (Number(a.totEntradas) || 0) + (Number(a.mao) || 0);
            var sb = (Number(b.nAtend) || 0) + (Number(b.totEntradas) || 0) + (Number(b.mao) || 0);
            out[ym] = sb >= sa ? Object.assign({}, a, b) : Object.assign({}, b, a);
        });
    });
    return out;
}

var LOGO_NUVEM_KEY = 'joninha_suspensoes_logo_nuvem_dig';

/* Só grava/apaga quando a logo deste aparelho mudou desde o último envio */
async function enviarLogoEmpresaNuvem(logoDataUrl) {
    var temData = !!(logoDataUrl && String(logoDataUrl).startsWith('data:'));
    var dig = temData ? digitalValor(String(logoDataUrl)) : '';
    var antes = '';
    try { antes = localStorage.getItem(LOGO_NUVEM_KEY) || ''; } catch (eL) { /* ok */ }
    if (dig === antes) return temData;
    var sessao = await obterSessaonuvem();
    var fsMod = sessao.fsMod;
    var dbFs = sessao.dbFs;
    if (temData) {
        await gravarNaNuvem(fsMod.setDoc(fsMod.doc(dbFs, 'joninha_suspensoes_midia', 'logo_empresa'), {
            data: logoDataUrl,
            atualizadoEm: new Date().toISOString()
        }));
    } else {
        try {
            await gravarNaNuvem(fsMod.deleteDoc(fsMod.doc(dbFs, 'joninha_suspensoes_midia', 'logo_empresa')));
        } catch (e) { /* ok se não existir */ }
    }
    try { localStorage.setItem(LOGO_NUVEM_KEY, dig); } catch (eS) { /* ok */ }
    return temData;
}

async function hidratarLogoEmpresa(emp) {
    var e = Object.assign(empresaPadrao(), emp || {});
    if (e.logo && String(e.logo).startsWith('data:')) return e;
    if (e.logo && /^https?:\/\//i.test(e.logo)) return e;
    if (!e.logoNaMidia && e.logo) return e;
    try {
        var sessao = await obterSessaonuvem();
        var snap = await sessao.fsMod.getDoc(
            sessao.fsMod.doc(sessao.dbFs, 'joninha_suspensoes_midia', 'logo_empresa')
        );
        if (snap.exists()) {
            var d = snap.data() || {};
            if (d.data) {
                e.logo = d.data;
                e.logoNaMidia = true;
            }
        }
    } catch (err) { /* segue sem logo */ }
    return e;
}

function empresaParaBaseNuvem(emp) {
    var out = Object.assign(empresaPadrao(), emp || {});
    if (out.logo && String(out.logo).startsWith('data:')) {
        out.logoNaMidia = true;
        out.logo = '';
    }
    return out;
}

var _envioEmpTimer = null;
function agendarEnvioEmpresaNuvem(emp) {
    clearTimeout(_envioEmpTimer);
    _envioEmpTimer = setTimeout(function () {
        enviarEmpresaNuvem(emp).then(function (ok) {
            if (ok) {
                atualizarStatusNuvemUI();
                toast('Configuração da empresa na nuvem OK.');
            }
        }).catch(function () { /* sem login / offline: fica só local */ });
    }, 350);
}

async function enviarEmpresaNuvem(emp) {
    if (!_fbSessao || !_fbSessao.auth || !_fbSessao.auth.currentUser) return false;
    var sessao = await obterSessaonuvem();
    var fsMod = sessao.fsMod;
    var dbFs = sessao.dbFs;
    var empLocal = Object.assign(empresaPadrao(), emp || getEmpresa());
    await enviarLogoEmpresaNuvem(empLocal.logo);
    var empNuv = empresaParaBaseNuvem(empLocal);
    /* merge:true — só atualiza empresa; NÃO regrava produtos/clientes antigos */
    await fsMod.setDoc(fsMod.doc(dbFs, 'joninha_suspensoes_base', 'principal'), {
        empresa: empNuv,
        atualizadoEm: new Date().toISOString()
    }, { merge: true });
    return true;
}

async function puxarConfigEmpresaNuvemSilencioso() {
    try {
        if (!_fbSessao || !_fbSessao.auth || !_fbSessao.auth.currentUser) return false;
        var baseNuv = await baixarBaseNuvemSilencioso();
        if (!baseNuv || !baseNuv.empresa) {
            /* Nada na nuvem ainda: sobe o que estiver no PC */
            var local = carregarMain().empresa;
            if (local && !empresaEstaPadrao(local)) {
                await enviarEmpresaNuvem(local);
                return true;
            }
            return false;
        }
        var db = carregarMain();
        var empAntes = db.empresa;
        var tL = new Date((empAntes && empAntes.atualizadoEm) || 0).getTime();
        var tN = new Date((baseNuv.empresa && baseNuv.empresa.atualizadoEm) || baseNuv.atualizadoEm || 0).getTime();
        var mesclada = mesclarEmpresa(db.empresa, baseNuv.empresa, baseNuv.atualizadoEm);
        mesclada = await hidratarLogoEmpresa(mesclada);
        db.empresa = mesclada;
        salvarMain(db);
        aplicarIdentidadeVisual();
        preencherFormEmpresa();
        if (tL > tN && !empresaEstaPadrao(empAntes)) {
            await enviarEmpresaNuvem(mesclada);
        }
        return true;
    } catch (e) {
        return false;
    }
}

var BASE_NUVEM_DIG_KEY = 'joninha_suspensoes_base_nuvem_dig';

function digitalBaseNuvem(base, campos) {
    var o = {};
    campos.forEach(function (k) { o[k] = base ? base[k] : undefined; });
    return digitalValor(cloneParaNuvem(o));
}

/* baseNuv = o que acabou de vir da nuvem: se o resultado é igual, não grava (economiza a cota diária) */
async function enviarBaseNuvem(db, baseNuv) {
    var sessao = await obterSessaonuvem();
    var fsMod = sessao.fsMod;
    var dbFs = sessao.dbFs;
    var empLocal = Object.assign(empresaPadrao(), db.empresa || empresaPadrao());
    await enviarLogoEmpresaNuvem(empLocal.logo);
    var base = {
        empresa: empresaParaBaseNuvem(empLocal),
        clientes: db.clientes || [],
        produtos: db.produtos || [],
        orcamentos: db.orcamentos || [],
        caixa: caixaParaNuvem(db.caixa),
        caixaBanco: caixaParaNuvem(db.caixaBanco),
        pendentes: db.pendentes || [],
        caixaConfig: db.caixaConfig || { inicialBalcao: 0, inicialBanco: 0 },
        fechamentosCaixa: cloneParaNuvem(db.fechamentosCaixa || []),
        fechamentosComissao: cloneParaNuvem(db.fechamentosComissao || []),
        ajustesComissao: cloneParaNuvem(db.ajustesComissao || []),
        historicoEstoque: cloneParaNuvem(db.historicoEstoque || []),
        pastasMes: cloneParaNuvem(db.pastasMes || {}),
        contagemAtendimentosMes: cloneParaNuvem(db.contagemAtendimentosMes || {}),
        excluidos: garantirExcluidos(db),
        funcionarios: listarFuncionariosInterno()
    };
    var campos = Object.keys(base);
    var dig = digitalBaseNuvem(base, campos);
    var ultimo = '';
    try { ultimo = localStorage.getItem(BASE_NUVEM_DIG_KEY) || ''; } catch (eD) { /* ok */ }
    var igualNuvem = baseNuv ? digitalBaseNuvem(baseNuv, campos) === dig : dig === ultimo;
    if (igualNuvem) {
        try { localStorage.setItem(BASE_NUVEM_DIG_KEY, dig); } catch (eD2) { /* ok */ }
        base.enviado = false;
        return base;
    }
    base.atualizadoEm = new Date().toISOString();
    await gravarNaNuvem(fsMod.setDoc(fsMod.doc(dbFs, 'joninha_suspensoes_base', 'principal'), base));
    try { localStorage.setItem(BASE_NUVEM_DIG_KEY, dig); } catch (eD3) { /* ok */ }
    var digFunc = digitalValor(cloneParaNuvem(base.funcionarios || []));
    var funcAntes = '';
    try { funcAntes = localStorage.getItem(BASE_NUVEM_DIG_KEY + '_func') || ''; } catch (eF) { /* ok */ }
    if (digFunc !== funcAntes) {
        try {
            var rLog = await enviarLoginsFuncNuvem();
            if (rLog && rLog.ok) localStorage.setItem(BASE_NUVEM_DIG_KEY + '_func', digFunc);
        } catch (eLog) { /* ok */ }
    }
    base.enviado = true;
    return base;
}

async function baixarBaseNuvemSilencioso(sessao) {
    try {
        var s = sessao || await obterSessaonuvem();
        var snap = await s.fsMod.getDoc(s.fsMod.doc(s.dbFs, 'joninha_suspensoes_base', 'principal'));
        if (!snap.exists()) return null;
        return snap.data() || null;
    } catch (e) {
        return null;
    }
}

async function baixarBaseNuvem() {
    var sessao = await obterSessaonuvem();
    var fsMod = sessao.fsMod;
    var dbFs = sessao.dbFs;
    var snap = await fsMod.getDoc(fsMod.doc(dbFs, 'joninha_suspensoes_base', 'principal'));
    if (!snap.exists()) return null;
    return snap.data() || null;
}

/* Sync seguro p/ funcionário (e Admin no celular): OS + fotos + clientes. Não empurra caixa. */
async function sincronizarOficinaNuvem(opts) {
    opts = opts || {};
    var silencioso = !!opts.silencioso;
    var mostrarToast = opts.mostrarToast != null ? !!opts.mostrarToast : !silencioso;
    if (!silencioso) limparPausaNuvem();
    if (syncTravado()) {
        if (!silencioso) toast('Sincronização já em andamento' + (_syncProgresso ? ' (' + _syncProgresso + ')' : '') + '… aguarde.');
        return;
    }
    var cfg = carregarConfigNuvem();
    if (!cfg || !cfg.apiKey || !cfg.projectId) {
        if (!silencioso) toast('Modo local — nuvem desativada.');
        return;
    }
    if (!usuarioNuvemLogado()) {
        var okA = await garantirSessaoNuvemQualquer();
        if (!okA) {
            if (!silencioso) toast('Ative Authentication → Anônimo no Firebase (Blindagem).');
            return;
        }
    }

    _syncEmAndamento = true;
    _syncInicioEm = Date.now();
    _syncProgresso = '';
    atualizarStatusNuvemUI();
    if (!silencioso) toast('Sincronizando oficina (OS + fotos)…');

    try {
        await obterSessaonuvem();
        if (window.fotosLocaisProntas) await window.fotosLocaisProntas;
        var canalAntes = canalVendas;
        canalVendas = 'normal';
        var db = carregar();
        var ok = 0, falha = 0;
        var baseNuvOf = null;

        try {
            var baseNuv = await baixarBaseNuvem();
            baseNuvOf = baseNuv;
            if (baseNuv) {
                db.excluidos = mesclarExcluidos(db.excluidos, baseNuv.excluidos);
                var ex = garantirExcluidos(db);
                db.clientes = mesclarListaPorId(db.clientes, baseNuv.clientes, ex.clientes);
                if (baseNuv.funcionarios) aplicarFuncionariosDaNuvem(baseNuv.funcionarios);
                if (baseNuv.fechamentosCaixa || baseNuv.pastasMes) {
                    var mainOf = (typeof carregarMain === 'function') ? carregarMain() : db;
                    if (baseNuv.fechamentosCaixa) {
                        mainOf.fechamentosCaixa = mesclarFechamentosCaixa(mainOf.fechamentosCaixa, baseNuv.fechamentosCaixa);
                    }
                    if (baseNuv.pastasMes) {
                        mainOf.pastasMes = mesclarPastasMes(mainOf.pastasMes, baseNuv.pastasMes);
                    }
                    if (typeof hidratarFechamentosDoCaixa === 'function') hidratarFechamentosDoCaixa(mainOf);
                    if (typeof salvarMain === 'function') salvarMain(mainOf);
                    db.fechamentosCaixa = mainOf.fechamentosCaixa;
                    db.pastasMes = mainOf.pastasMes;
                }
            }
        } catch (eBase) { /* offline parcial */ }

        var nuvemLista = await baixarAtendimentosNuvem(db.atendimentos, { completo: !silencioso, manual: !silencioso });
        var exAt = garantirExcluidos(db).atendimentos;
        db.atendimentos = mesclarAtendimentosComExcluidos(db.atendimentos, nuvemLista, exAt);
        gravarMarcaOsDepoisDeMesclar(nuvemLista);

        var envio = await enviarAtendimentosAlterados(db);
        ok = envio.ok;
        falha = envio.falha;

        /* Sobe só clientes (merge), sem reescrever caixa — e só se mudou */
        try {
            var cliNuv = baseNuvOf ? digitalValor(cloneParaNuvem(baseNuvOf.clientes || [])) : '';
            if (!envio.semResposta && digitalValor(cloneParaNuvem(db.clientes || [])) !== cliNuv) {
                var sessao = await obterSessaonuvem();
                await gravarNaNuvem(sessao.fsMod.setDoc(
                    sessao.fsMod.doc(sessao.dbFs, 'joninha_suspensoes_base', 'principal'),
                    typeof payloadBaseFuncionario === 'function'
                        ? payloadBaseFuncionario(db.clientes || [], new Date().toISOString())
                        : { clientes: db.clientes || [], atualizadoEm: new Date().toISOString() },
                    { merge: true }
                ));
            }
        } catch (eCli) { /* ok */ }

        salvar(juntarMudancasDuranteSync(db));
        canalVendas = canalAntes;
        _syncUltimaOkEm = Date.now();
        try { localStorage.setItem(SYNC_ULTIMA_KEY, String(_syncUltimaOkEm)); } catch (eUlt) { /* ok */ }

        limparSyncPendente();

        if (envio.semResposta) {
            toast('Nuvem NÃO está gravando: ' + MSG_NUVEM_SEM_RESPOSTA + '. Tudo continua salvo neste aparelho e sobe sozinho quando a nuvem voltar.', 9000);
        } else if (mostrarToast) {
            toast('Oficina nuvem: ' + ok + ' OS alterada(s) enviada(s)' + (falha ? ' · ' + falha + ' falha(s) (' + envio.motivo + ')' : '') + '.');
        } else if (falha) {
            toast('Nuvem: ' + falha + ' OS não foram enviadas (' + envio.motivo + '). Toque em Sincronizar.');
        }
        try { renderHistorico(); } catch (eH) { /* ok */ }
        try { renderTudo(); } catch (eR) { /* ok */ }
        try {
            if (typeof atualizarTelasFuncionarios === 'function') atualizarTelasFuncionarios();
        } catch (eFuncUi2) { /* ok */ }
    } finally {
        _syncEmAndamento = false;
        _syncProgresso = '';
        atualizarStatusNuvemUI();
        if (_syncDeNovo) {
            _syncDeNovo = false;
            agendarSyncAutomatico('salvar');
        }
    }
}

async function sincronizarTodosNuvem(opts) {
    opts = opts || {};
    var silencioso = !!opts.silencioso;
    var mostrarToast = opts.mostrarToast != null ? !!opts.mostrarToast : !silencioso;
    if (!silencioso) limparPausaNuvem();
    if (syncTravado()) {
        if (!silencioso) toast('Sincronização já em andamento' + (_syncProgresso ? ' (' + _syncProgresso + ')' : '') + '… aguarde.');
        return;
    }
    var cfg = carregarConfigNuvem();
    if (!cfg || !cfg.apiKey || !cfg.projectId) {
        if (!silencioso) toast('Modo local — nuvem desativada.');
        return;
    }
    if (!usuarioNuvemLogado() && !(await garantirSessaoNuvemQualquer())) {
        if (!silencioso) toast('Sem conexão com a nuvem. Verifique a internet e entre de novo com e-mail e senha.');
        return;
    }

    _syncEmAndamento = true;
    _syncInicioEm = Date.now();
    _syncProgresso = '';
    atualizarStatusNuvemUI();
    if (!silencioso) toast('Entrando na nuvem e sincronizando…');

    try {
        await obterSessaonuvem();
        if (window.fotosLocaisProntas) await window.fotosLocaisProntas;

        var canalAntes = canalVendas;
        canalVendas = 'normal';
        var db = carregar();
        var ok = 0, falha = 0;

        /* 1) Baixa e mescla base (empresa, clientes, estoque, caixa…) */
        var baseNuv = await baixarBaseNuvem();
        if (baseNuv) {
            db.excluidos = mesclarExcluidos(db.excluidos, baseNuv.excluidos);
            var ex = garantirExcluidos(db);
            db.empresa = mesclarEmpresa(db.empresa, baseNuv.empresa, baseNuv.atualizadoEm);
            db.empresa = await hidratarLogoEmpresa(db.empresa);
            db.clientes = mesclarListaPorId(db.clientes, baseNuv.clientes, ex.clientes);
            db.produtos = mesclarListaPorId(db.produtos, baseNuv.produtos, ex.produtos);
            db.orcamentos = mesclarListaPorId(db.orcamentos, baseNuv.orcamentos, ex.orcamentos);
            db.caixa = mesclarListaPorId(db.caixa, baseNuv.caixa, ex.caixa);
            db.caixaBanco = mesclarListaPorId(db.caixaBanco, baseNuv.caixaBanco, ex.caixaBanco);
            db.pendentes = mesclarListaPorId(db.pendentes, baseNuv.pendentes, ex.pendentes);
            db.caixaConfig = mesclarCaixaConfig(db.caixaConfig, baseNuv.caixaConfig);
            if (baseNuv.fechamentosCaixa) {
                db.fechamentosCaixa = mesclarFechamentosCaixa(db.fechamentosCaixa, baseNuv.fechamentosCaixa);
            }
            if (baseNuv.fechamentosComissao) db.fechamentosComissao = baseNuv.fechamentosComissao;
            if (baseNuv.ajustesComissao) db.ajustesComissao = baseNuv.ajustesComissao;
            if (baseNuv.historicoEstoque) db.historicoEstoque = baseNuv.historicoEstoque;
            if (baseNuv.pastasMes) {
                db.pastasMes = mesclarPastasMes(db.pastasMes, baseNuv.pastasMes);
            }
            if (baseNuv.contagemAtendimentosMes) {
                db.contagemAtendimentosMes = Object.assign({}, db.contagemAtendimentosMes || {}, baseNuv.contagemAtendimentosMes);
            }
            if (typeof hidratarFechamentosDoCaixa === 'function') hidratarFechamentosDoCaixa(db);
            if (baseNuv.funcionarios) {
                aplicarFuncionariosDaNuvem(baseNuv.funcionarios);
            }
            /* Remove da nuvem qualquer OS que o usuário já excluiu do caixa */
            var bloq = (db.caixaConfig && db.caixaConfig.osBloqueadasCaixa) || {};
            if (Object.keys(bloq).length) {
                db.caixa = (db.caixa || []).filter(function (x) {
                    if (!x || !x.atendimentoId) return true;
                    if (!bloq[x.atendimentoId] && !bloq[String(x.atendimentoId)]) return true;
                    marcarExcluido(db, 'caixa', x.id);
                    return false;
                });
                db.caixaBanco = (db.caixaBanco || []).filter(function (x) {
                    if (!x || !x.atendimentoId) return true;
                    if (!bloq[x.atendimentoId] && !bloq[String(x.atendimentoId)]) return true;
                    marcarExcluido(db, 'caixaBanco', x.id);
                    return false;
                });
            }
        } else {
            db.excluidos = garantirExcluidos(db);
            db.empresa = await hidratarLogoEmpresa(db.empresa);
        }

        /* 2) Baixa e mescla OS + fotos (respeitando exclusões) */
        _syncProgresso = 'baixando OS…';
        atualizarStatusNuvemUI();
        var nuvemLista = await baixarAtendimentosNuvem(db.atendimentos, { completo: !silencioso, manual: !silencioso });
        var exAt = garantirExcluidos(db).atendimentos;
        db.atendimentos = mesclarAtendimentosComExcluidos(db.atendimentos, nuvemLista, exAt);
        gravarMarcaOsDepoisDeMesclar(nuvemLista);

        /* 2b) Apaga na nuvem OS que foram excluídas */
        try {
            var sessaoDel = await obterSessaonuvem();
            var naNuvem = {};
            (nuvemLista || []).forEach(function (n) { if (n && n.id) naNuvem[n.id] = true; });
            var idsEx = Object.keys(exAt || {}).filter(function (id) { return naNuvem[id]; });
            for (var di = 0; di < idsEx.length; di++) {
                try {
                    await sessaoDel.fsMod.deleteDoc(
                        sessaoDel.fsMod.doc(sessaoDel.dbFs, 'joninha_suspensoes_atendimentos', idsEx[di])
                    );
                } catch (delErr) { /* ok */ }
            }
        } catch (eDel) { /* ok */ }

        /* 3) OS primeiro: falha no envio do caixa não pode segurar os carros */
        var envio = await enviarAtendimentosAlterados(db);
        ok = envio.ok;
        falha = envio.falha;
        _syncProgresso = 'enviando caixa e cadastros…';
        atualizarStatusNuvemUI();
        var erroBase = '';
        try {
            if (envio.semResposta) throw new Error(MSG_NUVEM_SEM_RESPOSTA);
            await enviarBaseNuvem(db, baseNuv);
        } catch (eBaseEnv) {
            erroBase = (eBaseEnv && (eBaseEnv.message || eBaseEnv.code)) || 'erro';
            console.warn('enviarBaseNuvem:', eBaseEnv);
        }

        salvar(juntarMudancasDuranteSync(db));
        try { blindarCaixaContraOsBloqueadas(db); salvar(db); } catch (eBl) { /* ok */ }
        canalVendas = canalAntes;
        _syncUltimaOkEm = Date.now();
        try { localStorage.setItem(SYNC_ULTIMA_KEY, String(_syncUltimaOkEm)); } catch (eUlt) { /* ok */ }

        limparSyncPendente();

        if (envio.semResposta) {
            toast('Nuvem NÃO está gravando: ' + MSG_NUVEM_SEM_RESPOSTA + '. Tudo continua salvo neste aparelho e sobe sozinho quando a nuvem voltar.', 9000);
        } else if (erroBase || falha) {
            toast('Nuvem: ' + ok + ' OS enviada(s)' +
                (falha ? ' · ' + falha + ' OS com falha (' + envio.motivo + ')' : '') +
                (erroBase ? ' · caixa/cadastros NÃO foram (' + erroBase + ')' : '') + '. Toque em Sincronizar de novo.');
        } else if (mostrarToast) {
            if (silencioso) {
                toast('Sincronizado na nuvem.');
            } else {
                toast('Nuvem OK: caixa e cadastros enviados · ' + ok + ' OS alterada(s) enviada(s).');
            }
        }
        preencherFormEmpresa();
        renderTudo();
        try {
            if (typeof atualizarTelasFuncionarios === 'function') atualizarTelasFuncionarios();
        } catch (eFuncUi) { /* ok */ }
    } finally {
        _syncEmAndamento = false;
        _syncProgresso = '';
        atualizarStatusNuvemUI();
        if (_syncDeNovo) {
            _syncDeNovo = false;
            agendarSyncAutomatico('salvar');
        }
    }
}


document.getElementById('btnSyncNuvem').addEventListener('click', function () {
    sincronizarTodosNuvem({ silencioso: false, mostrarToast: true }).catch(function (err) {
        toast('Erro na nuvem: ' + (err.message || err.code || 'verifique login e regras'));
    });
});
