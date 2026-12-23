'use strict';
/* Joninha — app (resto do sistema) — etapa 2.2 */

/* ui badge: ver js/ui.js */

function getEmpresa(db) {
    var base = empresaPadrao();
    var emp = (db && db.empresa) ? db.empresa : (carregar().empresa || {});
    return Object.assign(base, emp || {});
}

function logoSrc(emp) {
    var e = emp || getEmpresa();
    return (e.logo && String(e.logo).trim()) ? e.logo : LOGO_PADRAO;
}

function enderecoCompleto(emp) {
    var e = emp || getEmpresa();
    var partes = [];
    var linha1 = [e.rua, e.numero].filter(Boolean).join(', ');
    if (e.complemento) linha1 += (linha1 ? ' — ' : '') + e.complemento;
    if (linha1) partes.push(linha1);
    if (e.bairro) partes.push(e.bairro);
    var cid = [e.cidade, e.estado].filter(Boolean).join('/');
    if (cid) partes.push(cid);
    if (e.cep) partes.push('CEP ' + e.cep);
    return partes.join(' · ') || '';
}

function htmlDadosEmpresaCabecalho(emp) {
    var e = emp || getEmpresa();
    var linhas = [];
    var stLinha = 'display:block;overflow:visible;line-height:1.3;color:#222;';

    /* 1) Endereço completo em UMA linha (no desktop; no celular quebra via CSS) */
    var endParts = [];
    var ruaNum = [e.rua, e.numero].filter(Boolean).join(', ');
    if (e.complemento) ruaNum += (ruaNum ? ' — ' : '') + e.complemento;
    if (ruaNum) endParts.push(ruaNum);
    if (e.bairro) endParts.push(e.bairro);
    var cidUf = [e.cidade, e.estado].filter(Boolean).join('/');
    if (cidUf) endParts.push(cidUf);
    if (e.cep) endParts.push('CEP ' + e.cep);
    if (endParts.length) {
        linhas.push('<span class="linha linha-end" style="' + stLinha + 'font-size:9pt;">' + esc(endParts.join(' - ')) + '</span>');
    }

    /* 2) CNPJ + Inscrição Estadual na mesma linha */
    var docs = [];
    if (e.cnpj) docs.push('CNPJ: ' + e.cnpj);
    if (e.ie) docs.push('Inscrição Estadual: ' + e.ie);
    if (docs.length) {
        linhas.push('<span class="linha linha-docs" style="' + stLinha + 'font-size:9.5pt;">' + esc(docs.join(' / ')) + '</span>');
    }

    /* 3) Telefone */
    if (e.telefone) {
        linhas.push('<span class="linha linha-tel" style="' + stLinha + 'font-size:9.5pt;font-weight:600;">Tel: ' + esc(e.telefone) + '</span>');
    }

    /* 4) E-mail */
    if (e.email) {
        linhas.push('<span class="linha linha-email" style="' + stLinha + 'font-size:9.5pt;">' + esc(e.email) + '</span>');
    }

    return linhas.join('');
}

function htmlCabecalhoNotaEmpresa(emp, extrasHtml) {
    var dados = htmlDadosEmpresaCabecalho(emp);
    return '<div class="nota-topo">' +
        '<table class="nota-topo-linha" style="width:100%;border-collapse:collapse;table-layout:fixed;margin:0;padding:0;">' +
        '<tr>' +
        '<td class="nota-topo-logo" style="width:42%;vertical-align:middle;padding:0 10px 0 0;">' +
        '<img src="' + esc(logoSrc(emp)) + '" alt="' + esc((emp && emp.nome) || 'Joninha Suspensões') + '" ' +
        'style="display:block;width:100%;max-width:100%;max-height:140px;height:auto;object-fit:contain;object-position:left center;">' +
        '</td>' +
        '<td class="nota-topo-dados" style="width:58%;vertical-align:middle;padding:0;margin:0;text-align:left;' +
        'font-family:Arial,Helvetica,sans-serif;color:#333;font-size:9.5pt;line-height:1.3;">' +
        (dados || '') +
        '</td>' +
        '</tr></table>' +
        (extrasHtml || '') +
        '</div>';
}

function aplicarIdentidadeVisual() {
    var emp = getEmpresa();
    var src = logoSrc(emp);
    var alt = (emp.nome || 'Joninha Suspensões') + ' — Suspensões e Auto Peças';
    ['logoSidebar', 'logoHero', 'previewLogoEmpresa'].forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        el.src = src;
        el.alt = alt;
        el.onerror = function () { el.src = LOGO_PADRAO; };
    });
    document.title = (emp.nome || 'Joninha Suspensões');
}

function preencherFormEmpresa() {
    var emp = getEmpresa();
    document.getElementById('empNome').value = emp.nome || '';
    document.getElementById('empCnpj').value = emp.cnpj || '';
    document.getElementById('empIe').value = emp.ie || '';
    document.getElementById('empTelefone').value = emp.telefone || '';
    document.getElementById('empEmail').value = emp.email || '';
    document.getElementById('empCep').value = emp.cep || '';
    document.getElementById('empRua').value = emp.rua || '';
    document.getElementById('empNumero').value = emp.numero || '';
    document.getElementById('empBairro').value = emp.bairro || '';
    document.getElementById('empCidade').value = emp.cidade || '';
    document.getElementById('empEstado').value = emp.estado || '';
    document.getElementById('empComplemento').value = emp.complemento || '';
    document.getElementById('empLogoUrl').value = (emp.logo && /^https?:\/\//i.test(emp.logo)) ? emp.logo : '';
    document.getElementById('previewLogoEmpresa').src = logoSrc(emp);
}

function lerEmpresaDoForm(logoAtual) {
    var atual = getEmpresa();
    var logo = logoAtual != null ? logoAtual : (atual.logo || '');
    return {
        nome: document.getElementById('empNome').value.trim() || 'Joninha Suspensões',
        cnpj: document.getElementById('empCnpj').value.trim(),
        ie: document.getElementById('empIe').value.trim(),
        telefone: document.getElementById('empTelefone').value.trim(),
        email: document.getElementById('empEmail').value.trim(),
        cep: document.getElementById('empCep').value.trim(),
        rua: document.getElementById('empRua').value.trim(),
        numero: document.getElementById('empNumero').value.trim(),
        bairro: document.getElementById('empBairro').value.trim(),
        cidade: document.getElementById('empCidade').value.trim(),
        estado: (document.getElementById('empEstado').value || '').trim().toUpperCase(),
        complemento: document.getElementById('empComplemento').value.trim(),
        logo: logo,
        logoNaMidia: !!(logo && String(logo).startsWith('data:')),
        atualizadoEm: atual.atualizadoEm || ''
    };
}

function salvarEmpresaObj(emp, opts) {
    opts = opts || {};
    emp = Object.assign(empresaPadrao(), emp || {});
    emp.atualizadoEm = new Date().toISOString();
    emp.logoNaMidia = !!(emp.logo && String(emp.logo).startsWith('data:'));
    var db = carregarMain();
    db.empresa = emp;
    salvarMain(db);
    aplicarIdentidadeVisual();
    preencherFormEmpresa();
    if (!opts.semNuvem) agendarEnvioEmpresaNuvem(emp);
}

function uid() {
    return 'hm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/* ui toast: ver js/ui.js */

/* Impressão limpa via iframe (evita tela branca no Android / iOS) */
var _printCleanupTimer = null;
var _htmlNotaImpressaoAtual = '';
var _tituloNotaImpressao = 'Espelho de Atendimento';

function ehCelular() {
    try {
        if (window.matchMedia && window.matchMedia('(max-width: 900px)').matches) return true;
    } catch (e) { /* ignore */ }
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
}

function cssNotaCaberPagina() {
    return '*,*::before,*::after{box-sizing:border-box!important}' +
        '.nota-espelho{background:#fff;color:#111;margin:0;overflow:visible!important;transform:none!important;float:none!important}' +
        '.nota-grid,.nota-grid-compacta,.nota-sigs,.nota-fotos{display:block!important;max-width:100%!important;overflow:visible!important;grid-template-columns:none!important;gap:0!important;float:none!important;position:static!important;transform:none!important}' +
        '.nota-campo,.nota-campo.full{display:block!important;max-width:100%!important;min-width:0!important;overflow:visible!important;float:none!important;position:static!important;flex:none!important}' +
        '.nota-grid-compacta .nota-campo{display:block!important}' +
        '.nota-grid-compacta .nota-label,.nota-grid-compacta .nota-valor{display:inline!important;flex:none!important}' +
        '.nota-sig{display:inline-block!important;width:48%!important;max-width:48%!important;vertical-align:top!important}' +
        '.nota-topo-linha{width:100%!important;display:table!important;table-layout:fixed!important;border-collapse:collapse!important}' +
        '.nota-topo-linha tr{display:table-row!important}' +
        '.nota-topo-logo,.nota-topo-dados{display:table-cell!important;overflow:visible!important}' +
        'img,table,canvas,svg{max-width:100%!important;height:auto}' +
        '.nota-sig img{max-height:22mm!important;height:auto!important;display:block!important;margin:0 auto!important}' +
        '.nota-itens{width:100%!important;max-width:100%!important}';
}

function cssDocumentoImpressao() {
    return 'html,body{margin:0;padding:0;background:#fff;color:#000;box-sizing:border-box;width:210mm;max-width:210mm;overflow:visible}' +
        '*,*::before,*::after{box-sizing:border-box}' +
        'body{font-family:Arial,Helvetica,sans-serif;font-size:10pt;line-height:1.25}' +
        '.nota-espelho{background:#fff;color:#111;width:210mm;max-width:210mm;margin:0;padding:10mm;overflow:visible;box-sizing:border-box}' +
        '.nota-topo{text-align:center;border-bottom:3px solid #e61e25;padding-bottom:8pt;margin-bottom:10pt}' +
        '.nota-topo-linha{width:100%;border-collapse:collapse;table-layout:fixed}' +
        '.nota-topo-logo{width:38%;vertical-align:middle;padding:0 6pt 0 0}' +
        '.nota-topo-logo img{display:block;width:100%;max-width:100%;max-height:28mm;height:auto;object-fit:contain;object-position:left center}' +
        '.nota-topo-dados{width:62%;vertical-align:middle;text-align:left;font-size:9pt;line-height:1.3;color:#000}' +
        '.nota-topo-dados .linha{display:block;white-space:normal;overflow-wrap:anywhere;word-break:break-word;color:#000}' +
        '.nota-topo-dados .linha-end{font-size:8.5pt}' +
        '.nota-topo-dados .linha-tel{font-weight:600}' +
        '.nota-titulo-espelho{margin-top:8pt;margin-bottom:0;font-size:12pt;font-weight:800;color:#e61e25;letter-spacing:.04em;text-align:center}' +
        '.nota-registro{margin-top:4pt;text-align:center;font-size:9pt}' +
        '.nota-bloco{margin-bottom:6pt;border:1px solid #ccc;border-radius:4px;overflow:visible;page-break-inside:avoid}' +
        '.nota-bloco .tit{padding:4pt 6pt;font-size:9pt;font-weight:800;text-transform:uppercase;color:#000;background:#fff;border-bottom:1.5pt solid #000}' +
        '.nota-grid{display:block;padding:6pt}' +
        '.nota-campo{display:block;margin:0 0 3pt;min-width:0;max-width:100%;overflow:visible}' +
        '.nota-campo.full{display:block}' +
        '.nota-grid-compacta{padding:4pt 6pt}' +
        '.nota-grid-compacta .nota-campo{display:block}' +
        '.nota-grid-compacta .nota-label{display:inline;font-size:7.5pt;font-weight:800;text-transform:uppercase;margin:0}' +
        '.nota-grid-compacta .nota-label::after{content:": "}' +
        '.nota-grid-compacta .nota-valor{display:inline;font-size:9pt;margin:0;overflow-wrap:anywhere;word-break:break-word}' +
        '.nota-chassi{font-family:Consolas,Courier New,monospace;word-break:break-all}' +
        '.nota-itens{width:100%;max-width:100%;border-collapse:collapse;font-size:9pt;table-layout:auto}' +
        '.nota-itens th,.nota-itens td{border-bottom:1px solid #ddd;padding:3pt;text-align:left;overflow-wrap:anywhere;word-break:break-word}' +
        '.nota-itens th{font-weight:800}' +
        '.nota-valores-pad{padding:6pt}' +
        '.nota-subtotais{margin-top:4pt;font-size:9pt}' +
        '.nota-total{text-align:right;font-size:11pt;font-weight:800;margin-top:4pt}' +
        '.nota-sigs{display:block;margin-top:12pt}' +
        '.nota-sig{display:inline-block;width:48%;vertical-align:top;text-align:center;font-size:9pt}' +
        '.nota-sig-espaco{min-height:22mm;border-bottom:1px solid #000;overflow:visible}' +
        '.nota-sig-base{padding-top:4pt;font-weight:700}' +
        '.nota-sig img{max-height:22mm;max-width:100%;background:#fff;display:block;margin:0 auto}' +
        '.nota-fotos{display:block;padding:6pt}' +
        '.nota-fotos img{width:42%;max-width:80mm;height:auto;max-height:32mm;object-fit:cover;margin:0 4pt 4pt 0}' +
        'img,table,canvas{max-width:100%}' +
        cssNotaCaberPagina() +
        '@page{size:A4 portrait;margin:0}' +
        '@media print{html,body{width:210mm!important;max-width:210mm!important;margin:0!important;padding:0!important}' +
        '.nota-espelho{width:210mm!important;max-width:210mm!important;padding:10mm!important;box-sizing:border-box!important}}';
}

function montarHtmlDocumentoImpressao(htmlCorpo) {
    return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">' +
        '<meta name="viewport" content="width=device-width, initial-scale=1">' +
        '<title>Joninha Suspensões</title>' +
        '<style>' + cssDocumentoImpressao() + '</style></head><body>' +
        (htmlCorpo || '') +
        '</body></html>';
}

/* No app instalado do celular a janela de impressão abre sem barra do navegador: sem isto não tem como sair */
function inserirBarraFecharImpressao(w) {
    try {
        var d = w.document;
        if (!d || !d.body || d.getElementById('barraFecharImpressao')) return;
        var st = d.createElement('style');
        st.textContent =
            '#barraFecharImpressao{position:sticky;top:0;left:0;right:0;z-index:99999;display:flex;gap:8px;padding:10px;' +
            'background:#152642;box-shadow:0 2px 8px rgba(0,0,0,.3);font-family:Segoe UI,Roboto,sans-serif}' +
            '#barraFecharImpressao button{flex:1;padding:14px 10px;border:0;border-radius:10px;font-size:16px;font-weight:700;color:#fff}' +
            '@media print{#barraFecharImpressao{display:none!important}}';
        d.head.appendChild(st);
        var bar = d.createElement('div');
        bar.id = 'barraFecharImpressao';
        bar.innerHTML = '<button type="button" id="bfiFechar" style="background:#c0392b">✕ Fechar e voltar</button>' +
            '<button type="button" id="bfiImprimir" style="background:#27ae60">🖨️ Imprimir / Salvar PDF</button>';
        d.body.insertBefore(bar, d.body.firstChild);
        d.getElementById('bfiImprimir').addEventListener('click', function () {
            try { w.focus(); w.print(); } catch (e) { /* ok */ }
        });
        d.getElementById('bfiFechar').addEventListener('click', function () {
            try { if (w.opener && !w.opener.closed) w.opener.focus(); } catch (e1) { /* ok */ }
            try { w.close(); } catch (e2) { /* ok */ }
            setTimeout(function () {
                if (w.closed) return;
                try { if (w.history.length > 1) { w.history.back(); return; } } catch (e3) { /* ok */ }
                try { w.location.href = location.href.split('#')[0]; } catch (e4) { /* ok */ }
            }, 300);
        });
    } catch (e) { /* ok */ }
}

function limparAposImpressao() {
    document.body.classList.remove('imprimindo');
    document.body.classList.remove('dialogo-impressao');
    var el = document.getElementById('printNota');
    if (el) el.innerHTML = '';
    if (_printCleanupTimer) {
        clearTimeout(_printCleanupTimer);
        _printCleanupTimer = null;
    }
}

var _printDialogoTimer = null;
function iniciarDialogoImpressao() {
    document.body.classList.add('dialogo-impressao');
    if (_printDialogoTimer) clearTimeout(_printDialogoTimer);
    _printDialogoTimer = setTimeout(encerrarDialogoImpressao, 120000);
}
function encerrarDialogoImpressao() {
    document.body.classList.remove('dialogo-impressao');
    if (_printDialogoTimer) {
        clearTimeout(_printDialogoTimer);
        _printDialogoTimer = null;
    }
}

function executarImpressaoHtml(html) {
    _htmlNotaImpressaoAtual = html || '';
    var docHtml = montarHtmlDocumentoImpressao(html);

    function ligarFimImpressao(win) {
        iniciarDialogoImpressao();
        var feito = false;
        function fim() {
            if (feito) return;
            feito = true;
            try { if (win) win.removeEventListener('afterprint', fim); } catch (e1) { /* ok */ }
            try { window.removeEventListener('afterprint', fim); } catch (e2) { /* ok */ }
            encerrarDialogoImpressao();
        }
        try { if (win) win.addEventListener('afterprint', fim); } catch (e3) { /* ok */ }
        window.addEventListener('afterprint', fim);
        setTimeout(fim, 120000);
        return fim;
    }

    /* Celular: nova aba/janela evita tela branca no Android/iOS */
    if (ehCelular()) {
        var w = window.open('', '_blank');
        if (!w) {
            toast('Permita pop-ups para gerar o PDF.');
            return;
        }
        w.document.open();
        w.document.write(docHtml);
        w.document.close();
        inserirBarraFecharImpressao(w);
        aguardarImagensDoc(w.document, function () {
            try {
                ligarFimImpressao(w);
                w.focus();
                w.print();
            } catch (e) {
                encerrarDialogoImpressao();
                toast('Toque em Compartilhar / Imprimir na barra do navegador.');
            }
        });
        return;
    }

    var iframe = document.getElementById('printFrame');
    if (!iframe) {
        iframe = document.createElement('iframe');
        iframe.id = 'printFrame';
        iframe.title = 'Impressão';
        document.body.appendChild(iframe);
    }
    /* Precisa ter tamanho real — iframe 0×0 gera PDF em branco no Chrome */
    iframe.style.cssText = 'position:fixed;left:0;top:0;width:210mm;min-width:210mm;height:297mm;min-height:297mm;border:0;z-index:1;opacity:0.01;pointer-events:none;background:#fff;';

    var idoc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
    if (!idoc) {
        var w2 = window.open('', '_blank');
        if (!w2) {
            toast('Permita pop-ups para gerar o PDF.');
            return;
        }
        w2.document.open();
        w2.document.write(docHtml);
        w2.document.close();
        inserirBarraFecharImpressao(w2);
        aguardarImagensDoc(w2.document, function () {
            try {
                ligarFimImpressao(w2);
                w2.focus();
                w2.print();
            } catch (e) {
                encerrarDialogoImpressao();
            }
        });
        return;
    }

    idoc.open();
    idoc.write(docHtml);
    idoc.close();

    aguardarImagensDoc(idoc, function () {
        try {
            ligarFimImpressao(iframe.contentWindow);
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
        } catch (e) {
            encerrarDialogoImpressao();
            toast('Não foi possível abrir a impressão. Tente novamente.');
        }
    });
}

function aguardarImagensDoc(doc, cb) {
    var imgs = doc.images ? Array.prototype.slice.call(doc.images) : [];
    if (!imgs.length) {
        setTimeout(cb, 120);
        return;
    }
    var faltam = imgs.length;
    var feito = false;
    function tick() {
        faltam--;
        if (faltam <= 0 && !feito) {
            feito = true;
            setTimeout(cb, 180);
        }
    }
    imgs.forEach(function (img) {
        if (img.complete) tick();
        else {
            img.onload = tick;
            img.onerror = tick;
        }
    });
    setTimeout(function () {
        if (!feito) {
            feito = true;
            cb();
        }
    }, 4000);
}

function abrirViewerPdf(html, titulo) {
    _htmlNotaImpressaoAtual = html || '';
    _tituloNotaImpressao = titulo || 'Espelho de Atendimento';
    var corpo = document.getElementById('viewerPdfCorpo');
    if (corpo) {
        corpo.innerHTML = html || '';
        corpo.querySelectorAll('.nota-fotos img').forEach(function (img) {
            img.style.cursor = 'zoom-in';
            img.addEventListener('click', function () {
                var z = document.getElementById('fotoZoomImg');
                var m = document.getElementById('modalFotoZoom');
                if (!z || !m) return;
                z.src = img.src;
                m.classList.add('aberto');
            });
        });
    }
    var viewer = document.getElementById('viewerPdfNota');
    if (viewer) {
        viewer.classList.add('aberto');
        viewer.setAttribute('aria-hidden', 'false');
    }
    document.body.style.overflow = 'hidden';
}

function fecharViewerPdf() {
    var viewer = document.getElementById('viewerPdfNota');
    if (viewer) {
        viewer.classList.remove('aberto');
        viewer.setAttribute('aria-hidden', 'true');
    }
    var corpo = document.getElementById('viewerPdfCorpo');
    if (corpo) corpo.innerHTML = '';
    document.body.style.overflow = '';
}

async function encaminharNotaAtual() {
    var html = obterHtmlNotaAtual();
    if (!html) {
        toast('Abra a nota antes de encaminhar.');
        return;
    }
    _htmlNotaImpressaoAtual = html;
    var nomeArq = await perguntarNomeArquivoPdfAsync();
    if (!nomeArq) return;
    var titulo = nomeArq.replace(/\.pdf$/i, '');
    toast('Gerando PDF…');

    try {
        var blob = await gerarPdfBlobDaNota(html, nomeArq);
        if (!blob || blob.size < 800) throw new Error('PDF vazio');
        var arquivo = new File([blob], nomeArq, { type: 'application/pdf' });

        if (navigator.share && navigator.canShare) {
            try {
                if (navigator.canShare({ files: [arquivo] })) {
                    await navigator.share({ title: titulo, text: titulo, files: [arquivo] });
                    toast('PDF encaminhado: ' + nomeArq);
                    return;
                }
            } catch (errShare) {
                if (errShare && errShare.name === 'AbortError') return;
            }
        }

        /* iOS: não abrir blob em aba (fica branca). Tenta share sem canShare. */
        if (ehCelular() && navigator.share) {
            try {
                await navigator.share({ title: titulo, text: titulo, files: [arquivo] });
                toast('PDF encaminhado: ' + nomeArq);
                return;
            } catch (e2) {
                if (e2 && e2.name === 'AbortError') return;
            }
        }

        if (!ehCelular()) {
            baixarBlobComoArquivo(blob, nomeArq);
            toast('PDF salvo como ' + nomeArq);
            return;
        }
        toast('Use Salvar PDF e depois anexe no WhatsApp.');
    } catch (err) {
        console.error(err);
        toast('Falha ao gerar PDF. Tente de novo.');
    }
}

async function salvarNotaPdfArquivo() {
    var html = obterHtmlNotaAtual();
    if (!html) {
        toast('Abra a nota antes de salvar.');
        return;
    }
    _htmlNotaImpressaoAtual = html;
    var nomeArq = await perguntarNomeArquivoPdfAsync();
    if (!nomeArq) return;
    toast('Gerando PDF…');
    try {
        var blob = await gerarPdfBlobDaNota(html, nomeArq);
        if (!blob || blob.size < 800) throw new Error('PDF vazio');
        var arquivo = new File([blob], nomeArq, { type: 'application/pdf' });

        /* No celular, share = Salvar em Arquivos / Apps (evita tela branca) */
        if (ehCelular() && navigator.share) {
            try {
                await navigator.share({ title: nomeArq, files: [arquivo] });
                toast('PDF pronto: ' + nomeArq);
                return;
            } catch (errShare) {
                if (errShare && errShare.name === 'AbortError') return;
            }
        }

        baixarBlobComoArquivo(blob, nomeArq);
        toast('PDF salvo: ' + nomeArq);
    } catch (err) {
        console.error(err);
        toast('Não foi possível salvar o PDF.');
    }
}

function obterHtmlNotaAtual() {
    if (_htmlClientePronto && _htmlNotaImpressaoAtual) return _htmlNotaImpressaoAtual;
    var noViewer = document.querySelector('#viewerPdfCorpo .nota-espelho');
    if (noViewer) return noViewer.outerHTML;
    var noModal = document.querySelector('#modalNotaCorpo .nota-espelho');
    if (noModal) return noModal.outerHTML;
    return _htmlNotaImpressaoAtual || '';
}

function nomeCurtoVeiculo(carro) {
    var p = String(carro || '').trim().split(/\s+/).filter(Boolean);
    if (!p.length) return '';
    if (p.length === 1) return p[0].toUpperCase();
    return (p[0] + ' ' + p[1]).toUpperCase();
}

function nomeCurtoCliente(nome) {
    var p = String(nome || '').trim().split(/\s+/).filter(Boolean);
    if (!p.length) return 'CLIENTE';
    return p[0].toUpperCase();
}

function nomeArquivoOrcamentoPdfPadrao(atendimento) {
    var db = carregar();
    var a = atendimento || atendimentoNotaAtual;
    var veiculo = a ? nomeCurtoVeiculo(a.carro) : '';
    var cliente = a ? nomeCurtoCliente(nomeAtendimento(db, a)) : 'CLIENTE';
    var partes = ['ORÇAMENTO'];
    if (veiculo) partes.push(veiculo);
    if (cliente) partes.push(cliente);
    return partes.join(' ');
}

function limparNomeArquivo(nome, ext) {
    var e = String(ext || 'pdf').replace(/^\./, '').toLowerCase() || 'pdf';
    var n = String(nome || '').trim();
    if (!n) n = 'ORÇAMENTO';
    n = n.replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim();
    n = n.replace(/\.(pdf|jpe?g|png)$/i, '');
    return n + '.' + e;
}

function limparNomeArquivoPdf(nome) {
    return limparNomeArquivo(nome, 'pdf');
}

var _nomePdfResolver = null;
var _nomeArquivoExt = 'pdf';
function perguntarNomeArquivoAsync(ext, tituloModal) {
    var e = String(ext || 'pdf').replace(/^\./, '').toLowerCase() || 'pdf';
    _nomeArquivoExt = e;
    return new Promise(function (resolve) {
        var input = document.getElementById('inputNomePdf');
        var modal = document.getElementById('modalNomePdf');
        var h3 = modal ? modal.querySelector('h3') : null;
        var hint = modal ? modal.querySelector('.hint') : null;
        if (h3) h3.textContent = tituloModal || ('Nome do ' + e.toUpperCase());
        if (hint) hint.textContent = 'Pode alterar antes de salvar ou enviar.';
        if (!input || !modal) {
            resolve(limparNomeArquivo(nomeArquivoOrcamentoPdfPadrao(), e));
            return;
        }
        _nomePdfResolver = resolve;
        input.value = nomeArquivoOrcamentoPdfPadrao().replace(/\.(pdf|jpe?g|png)$/i, '');
        modal.classList.add('aberto');
        setTimeout(function () {
            try {
                input.focus();
                input.select();
            } catch (err) { /* ignore */ }
        }, 80);
    });
}

function perguntarNomeArquivoPdfAsync() {
    return perguntarNomeArquivoAsync('pdf', 'Nome do PDF');
}

function fecharModalNomePdf(valor) {
    var modal = document.getElementById('modalNomePdf');
    if (modal) modal.classList.remove('aberto');
    var resolver = _nomePdfResolver;
    _nomePdfResolver = null;
    if (resolver) {
        if (valor == null) resolver(null);
        else resolver(limparNomeArquivo(valor, _nomeArquivoExt || 'pdf'));
    }
}

function nomeArquivoOrcamentoPdf(atendimento) {
    return limparNomeArquivoPdf(nomeArquivoOrcamentoPdfPadrao(atendimento));
}

function carregarHtml2Pdf() {
    return new Promise(function (resolve, reject) {
        if (typeof html2pdf !== 'undefined') {
            resolve();
            return;
        }
        var s = document.createElement('script');
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
        s.onload = function () { resolve(); };
        s.onerror = function () { reject(new Error('html2pdf')); };
        document.head.appendChild(s);
    });
}

function baixarBlobComoArquivo(blob, nomeArq) {
    /* Evita abrir aba em branco no iPhone */
    if (ehCelular()) {
        toast('No celular use Encaminhar PDF / compartilhar.');
        return;
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = nomeArq || 'ORCAMENTO.pdf';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
        URL.revokeObjectURL(url);
        a.remove();
    }, 1500);
}

function aguardarImagensElemento(el) {
    return new Promise(function (resolve) {
        if (!el) {
            resolve();
            return;
        }
        var imgs = el.querySelectorAll ? el.querySelectorAll('img') : [];
        imgs = Array.prototype.slice.call(imgs);
        if (!imgs.length) {
            setTimeout(resolve, 60);
            return;
        }
        var faltam = imgs.length;
        var done = false;
        function tick() {
            faltam--;
            if (faltam <= 0 && !done) {
                done = true;
                setTimeout(resolve, 100);
            }
        }
        imgs.forEach(function (img) {
            if (img.complete) tick();
            else {
                img.onload = tick;
                img.onerror = tick;
            }
        });
        setTimeout(function () {
            if (!done) {
                done = true;
                resolve();
            }
        }, 3500);
    });
}

function aplicarEstilosNotaPagina(root) {
    if (!root || !root.querySelectorAll) return;
    var nota = root.classList && root.classList.contains('nota-espelho') ? root : root.querySelector('.nota-espelho');
    if (nota) {
        nota.style.setProperty('width', '100%', 'important');
        nota.style.setProperty('max-width', '100%', 'important');
        nota.style.setProperty('margin', '0', 'important');
        nota.style.setProperty('padding', '10mm', 'important');
        nota.style.setProperty('overflow', 'visible', 'important');
        nota.style.setProperty('box-sizing', 'border-box', 'important');
        nota.style.setProperty('transform', 'none', 'important');
        nota.style.setProperty('background', '#fff', 'important');
    }
    root.querySelectorAll('.nota-grid,.nota-grid-compacta,.nota-sigs,.nota-fotos').forEach(function (el) {
        el.style.setProperty('display', 'block', 'important');
        el.style.setProperty('max-width', '100%', 'important');
        el.style.setProperty('overflow', 'visible', 'important');
        el.style.setProperty('grid-template-columns', 'none', 'important');
        el.style.setProperty('transform', 'none', 'important');
    });
    root.querySelectorAll('.nota-campo').forEach(function (el) {
        el.style.setProperty('display', 'block', 'important');
        el.style.setProperty('max-width', '100%', 'important');
        el.style.setProperty('overflow', 'visible', 'important');
        el.style.setProperty('float', 'none', 'important');
    });
    root.querySelectorAll('.nota-topo-dados .linha').forEach(function (ln) {
        ln.style.whiteSpace = 'normal';
        ln.style.overflowWrap = 'anywhere';
        ln.style.wordBreak = 'break-word';
    });
    var tabela = root.querySelector('.nota-topo-linha');
    if (tabela) {
        tabela.style.cssText = 'width:100%;border-collapse:collapse;table-layout:fixed;display:table;';
        var logoTd = root.querySelector('.nota-topo-logo');
        var dadosTd = root.querySelector('.nota-topo-dados');
        if (logoTd) logoTd.style.cssText = 'width:42%;vertical-align:middle;padding:0 10px 0 0;display:table-cell;overflow:visible;';
        if (dadosTd) dadosTd.style.cssText = 'width:58%;vertical-align:middle;padding:0;display:table-cell;text-align:left;font-size:9.5pt;line-height:1.3;color:#222;overflow:visible;';
        var img = root.querySelector('.nota-topo-logo img');
        if (img) img.style.cssText = 'display:block;width:100%;max-height:110px;height:auto;object-fit:contain;object-position:left center;';
    }
}

async function montarElementoRenderNota(html) {
    await carregarHtml2Pdf();
    var htmlFonte = html || obterHtmlNotaAtual();
    var velho = document.getElementById('hmPdfRenderTemp');
    if (velho && velho.parentNode) velho.parentNode.removeChild(velho);

    var wrap = document.createElement('div');
    wrap.id = 'hmPdfRenderTemp';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.cssText = 'position:fixed;left:0;top:0;width:794px;min-width:794px;max-width:794px;height:auto;border:0;background:#fff;z-index:-1;opacity:0.01;pointer-events:none;overflow:visible;padding:0;margin:0;box-sizing:border-box;';
    var estilo = document.createElement('style');
    estilo.textContent =
        '#hmPdfRenderTemp,#hmPdfRenderTemp *{box-sizing:border-box!important}' +
        '#hmPdfRenderTemp{width:794px!important;max-width:794px!important;overflow:visible!important}' +
        '#hmPdfRenderTemp .nota-espelho{width:100%!important;max-width:100%!important;padding:10mm!important;margin:0!important;overflow:visible!important;background:#fff!important}' +
        '#hmPdfRenderTemp .nota-grid,#hmPdfRenderTemp .nota-grid-compacta,#hmPdfRenderTemp .nota-sigs,#hmPdfRenderTemp .nota-fotos{display:block!important;max-width:100%!important;overflow:visible!important;grid-template-columns:none!important}' +
        '#hmPdfRenderTemp .nota-campo,#hmPdfRenderTemp .nota-campo.full{display:block!important;max-width:100%!important;overflow:visible!important}';
    wrap.appendChild(estilo);
    wrap.insertAdjacentHTML('beforeend', htmlFonte);
    document.body.appendChild(wrap);

    var alvo = wrap.querySelector('.nota-espelho') || wrap;
    aplicarEstilosNotaPagina(wrap);
    await aguardarImagensElemento(alvo);
    wrap.style.height = Math.max(alvo.scrollHeight, wrap.scrollHeight, 1123) + 'px';
    var rolagemAntes = window.scrollY || 0;
    window.scrollTo(0, 0);
    return { wrap: wrap, alvo: alvo, rolagemAntes: rolagemAntes };
}

function optHtml2CanvasNota() {
    return {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
        imageTimeout: 8000,
        /* Sem isto, no celular com a tela rolada o PDF sai em branco ou cortado */
        scrollX: 0,
        scrollY: 0,
        x: 0,
        y: 0,
        windowWidth: 794,
        onclone: function (doc) {
            var extra = doc.createElement('style');
            extra.textContent = '.html2pdf__container,.html2pdf__container *{box-sizing:border-box!important;overflow:visible!important}' +
                '.html2pdf__overlay{opacity:1!important;overflow:visible!important}' +
                '.html2pdf__container .nota-espelho{width:100%!important;max-width:100%!important;padding:10mm!important;margin:0!important;overflow:visible!important;transform:none!important}' +
                cssNotaCaberPagina();
            (doc.head || doc.documentElement).appendChild(extra);
            var cont = doc.querySelector('.html2pdf__container') || doc.body;
            aplicarEstilosNotaPagina(cont);
        }
    };
}

async function gerarPdfBlobDaNota(html, nomeArq) {
    var prep = await montarElementoRenderNota(html);
    try {
        return await html2pdf().set({
            margin: 0,
            filename: nomeArq || 'ORCAMENTO.pdf',
            image: { type: 'jpeg', quality: 0.95 },
            html2canvas: optHtml2CanvasNota(),
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
            pagebreak: { mode: ['css', 'legacy'] },
            enableLinks: false
        }).from(prep.alvo).outputPdf('blob');
    } finally {
        if (prep.wrap && prep.wrap.parentNode) prep.wrap.parentNode.removeChild(prep.wrap);
        if (prep.rolagemAntes) window.scrollTo(0, prep.rolagemAntes);
    }
}

async function gerarJpegBlobDaNota(html) {
    var prep = await montarElementoRenderNota(html);
    try {
        var worker = html2pdf().set({
            html2canvas: optHtml2CanvasNota(),
            image: { type: 'jpeg', quality: 0.92 }
        }).from(prep.alvo).toCanvas();
        await worker;
        var canvas = worker.prop && worker.prop.canvas;
        return await new Promise(function (resolve, reject) {
            if (!canvas || !canvas.toBlob) {
                reject(new Error('canvas'));
                return;
            }
            canvas.toBlob(function (b) {
                if (b && b.size > 200) resolve(b);
                else reject(new Error('jpeg vazio'));
            }, 'image/jpeg', 0.92);
        });
    } finally {
        if (prep.wrap && prep.wrap.parentNode) prep.wrap.parentNode.removeChild(prep.wrap);
        if (prep.rolagemAntes) window.scrollTo(0, prep.rolagemAntes);
    }
}

async function compartilharArquivoCliente(blob, nomeArq, mime, telefone, textoWa) {
    var arquivo = new File([blob], nomeArq, { type: mime || blob.type || 'application/octet-stream' });
    if (navigator.share) {
        try {
            if (!navigator.canShare || navigator.canShare({ files: [arquivo] })) {
                await navigator.share({
                    title: nomeArq.replace(/\.(pdf|jpe?g|png)$/i, ''),
                    text: textoWa || nomeArq,
                    files: [arquivo]
                });
                return 'shared';
            }
        } catch (errShare) {
            if (errShare && errShare.name === 'AbortError') return 'abort';
        }
    }
    if (!ehCelular()) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = nomeArq;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
            URL.revokeObjectURL(url);
            a.remove();
        }, 1500);
        if (telefone || textoWa) {
            var msg = (textoWa || '') + '\n\n(Anexe o arquivo *' + nomeArq + '* que acabou de baixar.)';
            abrirWhatsApp(telefone || '', msg.trim());
        }
        return 'download';
    }
    toast('Seu celular não compartilhou o arquivo. Use Salvar e anexe no WhatsApp.');
    return 'fail';
}

function moeda(n) {
    var v = Number(n) || 0;
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function parseMoeda(str) {
    if (typeof str === 'number') return str;
    var s = String(str || '').trim().replace(/[^\d,.-]/g, '');
    if (!s) return 0;
    if (s.indexOf(',') > -1) s = s.replace(/\./g, '').replace(',', '.');
    var n = parseFloat(s);
    return isNaN(n) ? 0 : n;
}

function hojeISO() {
    if (typeof dataLocalSaoPaulo === 'function') return dataLocalSaoPaulo(new Date());
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
}

function fmtData(iso) {
    if (!iso) return '—';
    var d = String(iso);
    if (typeof dataLocalSaoPaulo === 'function') d = dataLocalSaoPaulo(iso) || d;
    var p = d.slice(0, 10).split('-');
    if (p.length !== 3) return iso;
    return p[2] + '/' + p[1] + '/' + p[0];
}

function docCliente(c) {
    return c.cpf || c.cnpj || '—';
}

function apelidoCliente(c) {
    return String((c && (c.apelido || c.fantasia)) || '').trim();
}

function rotuloNomeCliente(c) {
    if (!c) return '—';
    var n = String(c.nome || '').trim() || '—';
    var a = apelidoCliente(c);
    if (a && a.toLowerCase() !== n.toLowerCase()) return n + ' (' + a + ')';
    return n;
}

function rotuloClienteComTel(c) {
    var n = rotuloNomeCliente(c);
    var t = String((c && (c.telefone || c.tel || c.whatsapp)) || '').trim();
    return t ? (n + ' · ' + t) : n;
}

function nomeDigitadoSemTelefone(texto) {
    var t = String(texto || '').trim();
    var i = t.indexOf(' · ');
    if (i > 0) t = t.slice(0, i).trim();
    return t;
}

function telefoneDoDocumentoCliente(doc) {
    if (!doc) return '';
    var cad = doc.clienteCadastro || {};
    return soDigitosTel(
        cad.telefone || cad.tel || cad.whatsapp ||
        doc.telefone || doc.telefoneWa || doc.tel || doc.whatsapp || ''
    );
}

function nomeCliente(db, id) {
    var c = db.clientes.find(function (x) { return x.id === id; });
    return c ? c.nome : '—';
}

function nomeAtendimento(db, a) {
    if (a.clienteAvulso || (!a.clienteId && a.clienteNome)) {
        return a.clienteNome || 'Avulso';
    }
    return nomeCliente(db, a.clienteId);
}

function soDigitosTel(s) {
    return String(s || '').replace(/\D/g, '');
}

function telefoneClienteDigitos(c) {
    if (!c) return '';
    return soDigitosTel(c.telefone || c.tel || c.whatsapp || '');
}

function textoPareceTelefone(texto) {
    var d = soDigitosTel(texto);
    var letras = String(texto || '').replace(/[^a-zA-ZÀ-ÿ]/g, '');
    return d.length >= 8 && letras.length === 0;
}

function telefonesEquivalentes(a, b) {
    a = soDigitosTel(a);
    b = soDigitosTel(b);
    if (!a || !b) return false;
    if (a === b) return true;
    function semPais(d) {
        if (d.length >= 12 && d.indexOf('55') === 0) return d.slice(2);
        return d;
    }
    a = semPais(a);
    b = semPais(b);
    if (a === b) return true;
    if (a.length >= 8 && b.length >= 8) {
        var menor = a.length <= b.length ? a : b;
        var maior = a.length <= b.length ? b : a;
        return maior.slice(-menor.length) === menor;
    }
    return false;
}

function clientesPorTelefone(db, texto, minDigitos) {
    var q = soDigitosTel(texto);
    var min = minDigitos != null ? minDigitos : 3;
    if (q.length < min) return [];
    return (db.clientes || []).filter(function (c) {
        var t = telefoneClienteDigitos(c);
        if (!t) return false;
        if (telefonesEquivalentes(t, q)) return true;
        return t.indexOf(q) >= 0;
    });
}

function clienteUnicoPorTelefone(db, texto) {
    if (!textoPareceTelefone(texto)) return null;
    var q = soDigitosTel(texto);
    var hits = clientesPorTelefone(db, texto, 8).filter(function (c) {
        return telefonesEquivalentes(telefoneClienteDigitos(c), q);
    });
    if (hits.length === 1) return hits[0];
    if (!hits.length) {
        var sug = (db.clientes || []).filter(function (c) {
            var t = telefoneClienteDigitos(c);
            if (!t || t.length < 8) return false;
            return t.slice(-8) === q.slice(-8);
        });
        if (sug.length === 1) return sug[0];
        var porTrecho = clientesPorTelefone(db, texto, 8);
        if (porTrecho.length === 1) return porTrecho[0];
    }
    return null;
}

function clientePorId(db, id) {
    if (!id) return null;
    return (db.clientes || []).find(function (x) { return x && String(x.id) === String(id); }) || null;
}

function textoBateComCliente(c, texto) {
    if (!c) return false;
    var t = String(texto || '').trim();
    if (!t) return false;
    var lower = t.toLowerCase();
    if (String(c.nome || '').trim().toLowerCase() === lower) return true;
    if (rotuloNomeCliente(c).toLowerCase() === lower) return true;
    if (rotuloClienteComTel(c).toLowerCase() === lower) return true;
    var ape = apelidoCliente(c);
    if (ape && nomeClienteChave(ape) === nomeClienteChave(t)) return true;
    var nomePart = nomeDigitadoSemTelefone(t);
    var telPart = soDigitosTel(t.indexOf(' · ') >= 0 ? t.slice(t.indexOf(' · ') + 3) : '');
    if (nomeClienteChave(nomePart) === nomeClienteChave(c.nome)) {
        if (!telPart) return true;
        return telefonesEquivalentes(telPart, telefoneClienteDigitos(c));
    }
    return false;
}

function _primeiroSeUnico(lista) {
    return (lista && lista.length === 1) ? lista[0] : null;
}

function clientesComMesmoNome(db, texto) {
    var chave = nomeClienteChave(nomeDigitadoSemTelefone(texto));
    if (!chave) return [];
    return (db.clientes || []).filter(function (c) {
        if (!c) return false;
        if (nomeClienteChave(c.nome) === chave) return true;
        var ape = nomeClienteChave(apelidoCliente(c));
        return !!(ape && ape === chave);
    });
}

function resolverClienteAtendimento(db, texto) {
    var nome = String(texto || '').trim();
    if (!nome) return { ok: false };
    var lower = nome.toLowerCase();
    var lista = db.clientes || [];
    var porRotuloTel = lista.find(function (c) {
        return rotuloClienteComTel(c).toLowerCase() === lower;
    });
    if (porRotuloTel) {
        return { ok: true, clienteId: porRotuloTel.id, clienteNome: porRotuloTel.nome, clienteAvulso: false };
    }
    var porTel = clienteUnicoPorTelefone(db, nome);
    if (porTel) {
        return { ok: true, clienteId: porTel.id, clienteNome: porTel.nome, clienteAvulso: false };
    }
    var nomeLimpo = nomeDigitadoSemTelefone(nome);
    var telNoTexto = soDigitosTel(nome.indexOf(' · ') >= 0 ? nome.slice(nome.indexOf(' · ') + 3) : '');
    var homonimos = clientesComMesmoNome(db, nomeLimpo);
    if (homonimos.length && telNoTexto) {
        var porNomeTel = homonimos.filter(function (c) {
            return telefonesEquivalentes(telefoneClienteDigitos(c), telNoTexto);
        });
        if (porNomeTel.length === 1) {
            return { ok: true, clienteId: porNomeTel[0].id, clienteNome: porNomeTel[0].nome, clienteAvulso: false };
        }
    }
    if (homonimos.length === 1) {
        return { ok: true, clienteId: homonimos[0].id, clienteNome: homonimos[0].nome, clienteAvulso: false };
    }
    if (homonimos.length > 1) {
        return {
            ok: true,
            clienteId: null,
            clienteNome: nomeLimpo,
            clienteAvulso: true,
            ambiguo: true,
            candidatos: homonimos
        };
    }
    var porApelido = _primeiroSeUnico(lista.filter(function (c) {
        var a = nomeClienteChave(apelidoCliente(c));
        return a && a === nomeClienteChave(nomeLimpo);
    }));
    if (porApelido) {
        return { ok: true, clienteId: porApelido.id, clienteNome: porApelido.nome, clienteAvulso: false };
    }
    var porRotulo = _primeiroSeUnico(lista.filter(function (c) {
        return rotuloNomeCliente(c).toLowerCase() === lower;
    }));
    if (porRotulo) {
        return { ok: true, clienteId: porRotulo.id, clienteNome: porRotulo.nome, clienteAvulso: false };
    }
    return { ok: true, clienteId: null, clienteNome: nomeLimpo, clienteAvulso: true };
}

function resolverClienteDoFormularioOs(db) {
    db = db || carregar();
    var hid = document.getElementById('atClienteId');
    var busca = document.getElementById('atClienteBusca');
    var texto = busca ? busca.value : '';
    var id = hid ? String(hid.value || '').trim() : '';
    if (id) {
        var c = clientePorId(db, id);
        if (c && textoBateComCliente(c, texto)) {
            return { ok: true, clienteId: c.id, clienteNome: c.nome, clienteAvulso: false };
        }
    }
    var r = resolverClienteAtendimento(db, texto);
    if (r && r.ambiguo) {
        var wa = (document.getElementById('atWaTel') && document.getElementById('atWaTel').value) || '';
        if (soDigitosTel(wa).length >= 8) {
            var porWa = (r.candidatos || []).filter(function (x) {
                return telefonesEquivalentes(telefoneClienteDigitos(x), wa);
            });
            if (porWa.length === 1) {
                return { ok: true, clienteId: porWa[0].id, clienteNome: porWa[0].nome, clienteAvulso: false };
            }
        }
    }
    return r;
}

function snapshotClienteCadastro(db, resolvido) {
    if (!resolvido || !resolvido.ok) return null;
    if (resolvido.clienteAvulso) {
        return {
            nome: resolvido.clienteNome || '',
            apelido: '',
            avulso: true,
            cpf: '',
            cnpj: '',
            telefone: '',
            email: '',
            cidade: '',
            cep: '',
            endereco: '',
            numero: ''
        };
    }
    var c = db.clientes.find(function (x) { return x.id === resolvido.clienteId; });
    if (!c) {
        return { nome: resolvido.clienteNome || '', apelido: '', avulso: false };
    }
    return {
        nome: c.nome || '',
        apelido: apelidoCliente(c),
        avulso: false,
        cpf: c.cpf || '',
        cnpj: c.cnpj || '',
        telefone: c.telefone || c.tel || '',
        email: c.email || '',
        cidade: c.cidade || '',
        cep: c.cep || '',
        endereco: c.endereco || '',
        numero: c.numero || ''
    };
}

function dadosClienteDoAtendimento(db, a) {
    if (a && a.clienteCadastro) return a.clienteCadastro;
    if (a && a.clienteId) {
        return snapshotClienteCadastro(db, {
            ok: true,
            clienteId: a.clienteId,
            clienteNome: a.clienteNome,
            clienteAvulso: false
        });
    }
    return {
        nome: (a && a.clienteNome) || nomeAtendimento(db, a),
        avulso: !!(a && a.clienteAvulso),
        cpf: '', cnpj: '', telefone: '', email: '', cidade: '', cep: '', endereco: '', numero: ''
    };
}

function htmlCardClienteOs(cad) {
    if (!cad) return '';
    var linhas = [];
    if (cad.cpf) linhas.push('<div class="linha"><strong>CPF:</strong> ' + esc(cad.cpf) + '</div>');
    if (cad.cnpj) linhas.push('<div class="linha"><strong>CNPJ:</strong> ' + esc(cad.cnpj) + '</div>');
    if (cad.telefone) linhas.push('<div class="linha"><strong>Telefone:</strong> ' + esc(cad.telefone) + '</div>');
    if (cad.email) linhas.push('<div class="linha"><strong>E-mail:</strong> ' + esc(cad.email) + '</div>');
    var end = [cad.endereco, cad.numero].filter(Boolean).join(', ');
    if (end) linhas.push('<div class="linha"><strong>Endereço:</strong> ' + esc(end) + '</div>');
    if (cad.cep) linhas.push('<div class="linha"><strong>CEP:</strong> ' + esc(cad.cep) + '</div>');
    if (cad.cidade) linhas.push('<div class="linha"><strong>Cidade:</strong> ' + esc(cad.cidade) + '</div>');
    return '<div style="font-weight:700;margin-bottom:6px;color:#8fe0b8">Cadastro: ' + esc(cad.nome || '—') + '</div>' +
        (linhas.length ? linhas.join('') : '<div class="linha muted">Sem CPF/telefone no cadastro — complete em Clientes.</div>') +
        '<div class="linha muted" style="margin-top:8px">Clique neste cartão para ver histórico, carros e notas.</div>';
}

function atualizarStatusClienteAt() {
    var db = carregar();
    var texto = document.getElementById('atClienteBusca').value.trim();
    var status = document.getElementById('atClienteStatus');
    var hid = document.getElementById('atClienteId');
    var card = document.getElementById('atClienteCard');
    var waTel = document.getElementById('atWaTel');
    if (!texto) {
        hid.value = '';
        status.innerHTML = 'Digite o nome ou o telefone cadastrado para buscar; se não existir, fica como cliente avulso.';
        card.style.display = 'none';
        card.innerHTML = '';
        return;
    }
    var r = resolverClienteDoFormularioOs(db);
    if (r.ok && !r.clienteAvulso) {
        hid.value = r.clienteId;
        status.innerHTML = '<span style="color:#8fe0b8;font-weight:700">Cliente cadastrado</span> — ' +
            esc(rotuloClienteComTel(clientePorId(db, r.clienteId) || { nome: r.clienteNome })) +
            '. Dados do cadastro abaixo.';
        var snap = snapshotClienteCadastro(db, r);
        card.innerHTML = htmlCardClienteOs(snap);
        card.style.display = '';
        if (waTel && snap && snap.telefone) waTel.value = snap.telefone;
    } else if (r.ambiguo && r.candidatos && r.candidatos.length) {
        hid.value = '';
        status.innerHTML = '<span style="color:#ffd36a;font-weight:700">Há ' + r.candidatos.length +
            ' cadastros com este nome</span> — escolha na lista pelo telefone, senão o orçamento não entra no cadastro certo.';
        card.style.display = 'none';
        card.innerHTML = '';
    } else {
        hid.value = '';
        status.innerHTML = '<span style="color:#9fd3ff;font-weight:700">Cliente avulso</span> — informe o WhatsApp abaixo para enviar. Ou escolha o cadastro na lista embaixo.';
        card.style.display = 'none';
        card.innerHTML = '';
    }
}

function esconderSugestoesClienteAt() {
    var box = document.getElementById('sugestoesClienteAt');
    if (!box) return;
    box.innerHTML = '';
    box.hidden = true;
}

function selecionarClienteAtendimento(c) {
    if (!c) return;
    var busca = document.getElementById('atClienteBusca');
    var hid = document.getElementById('atClienteId');
    if (hid) hid.value = String(c.id || '');
    if (busca) busca.value = rotuloClienteComTel(c);
    esconderSugestoesClienteAt();
    atualizarStatusClienteAt();
}

function selecionarPrimeiraSugestaoClienteAt() {
    var box = document.getElementById('sugestoesClienteAt');
    var btns = box && !box.hidden ? box.querySelectorAll('[data-cli-id]') : [];
    if (!btns.length) return false;
    var db = carregar();
    var busca = document.getElementById('atClienteBusca');
    var chave = nomeClienteChave(nomeDigitadoSemTelefone(busca ? busca.value : ''));
    if (btns.length > 1 && chave) {
        var iguais = 0;
        btns.forEach(function (b) {
            var x = clientePorId(db, b.getAttribute('data-cli-id'));
            if (x && nomeClienteChave(x.nome) === chave) iguais++;
        });
        if (iguais > 1) {
            toast('Há mais de um cadastro com este nome. Escolha pelo telefone na lista.');
            return false;
        }
    }
    var c = clientePorId(db, btns[0].getAttribute('data-cli-id'));
    if (!c) return false;
    selecionarClienteAtendimento(c);
    return true;
}

function cadastrarClienteRapidoOs() {
    var nomeEl = document.getElementById('osCliRapidoNome');
    var telEl = document.getElementById('osCliRapidoTel');
    var busca = document.getElementById('atClienteBusca');
    var nome = textoMaiusculoSalvar((nomeEl && nomeEl.value) || (busca && busca.value) || '');
    var tel = String((telEl && telEl.value) || '').trim();
    if (!nome) {
        toast('Informe o nome do cliente.');
        if (nomeEl) nomeEl.focus();
        return;
    }
    var dig = typeof soDigitosTel === 'function' ? soDigitosTel(tel) : String(tel).replace(/\D/g, '');
    if (dig.length > 0 && dig.length < 8) {
        toast('Telefone incompleto. Corrija ou deixe em branco para adicionar depois.');
        if (telEl) telEl.focus();
        return;
    }
    var db = carregar();
    if (!dig.length) {
        var chaveNome = nomeClienteChave(nome);
        var mesmoNome = (db.clientes || []).filter(function (c) {
            return c && nomeClienteChave(c.nome) === chaveNome;
        });
        if (mesmoNome.length && !confirm('Já existe cliente com o nome "' + nome + '".\n\n' +
            'OK = cadastrar outro com este nome (sem telefone)\nCancelar = voltar e escolher na busca')) {
            return;
        }
    }
    var payload = {
        id: uid(),
        nome: nome,
        apelido: '',
        cpf: '',
        cnpj: '',
        telefone: tel,
        email: '',
        cidade: '',
        cep: '',
        endereco: '',
        numero: '',
        atualizadoEm: new Date().toISOString(),
        criadoEm: new Date().toISOString()
    };
    var chaveNova = chaveClienteNomeTel(payload);
    var outro = chaveNova
        ? db.clientes.find(function (c) { return c && chaveClienteNomeTel(c) === chaveNova; })
        : null;
    if (outro) {
        payload = _mesclarDadosCliente(Object.assign({}, outro), payload);
        payload.id = outro.id;
        payload.criadoEm = outro.criadoEm || payload.criadoEm;
        var ix = db.clientes.findIndex(function (c) { return String(c.id) === String(outro.id); });
        if (ix >= 0) db.clientes[ix] = payload;
        else db.clientes.push(payload);
        toast('Já existia o mesmo nome e telefone — ficou um único cadastro.');
    } else {
        db.clientes.push(payload);
        toast(dig.length ? 'Cliente cadastrado.' : 'Cliente cadastrado sem telefone — adicione depois em Clientes.');
    }
    limparExcluido(db, 'clientes', payload.id);
    unirClientesDuplicadosNoDb(db);
    salvar(db);
    if (nomeEl) nomeEl.value = '';
    if (telEl) telEl.value = '';
    selecionarClienteAtendimento(payload);
    var wa = document.getElementById('atWaTel');
    if (wa) wa.value = payload.telefone || tel;
    if (typeof preencherSelectsCliente === 'function') preencherSelectsCliente(db);
    if (typeof renderClientes === 'function') renderClientes();
}

(function ligarCadastroRapidoOs() {
    var btn = document.getElementById('btnCliRapidoOs');
    if (btn) btn.addEventListener('click', cadastrarClienteRapidoOs);
    ['osCliRapidoNome', 'osCliRapidoTel'].forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('keydown', function (e) {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            cadastrarClienteRapidoOs();
        });
    });
})();

function _clienteCombinaBuscaOs(c, texto) {
    var q = String(texto || '').trim().toLowerCase();
    if (!q) return false;
    var nome = String(c.nome || '').toLowerCase();
    var apelido = nomeClienteChave(apelidoCliente(c));
    var qNorm = nomeClienteChave(texto);
    if (nome.indexOf(q) === 0 || (q.length >= 3 && nome.indexOf(q) >= 0)) return true;
    if (apelido && (apelido.indexOf(qNorm) === 0 || (qNorm.length >= 2 && apelido.indexOf(qNorm) >= 0))) return true;
    var qDig = soDigitosTel(texto);
    if (qDig.length < 3) return false;
    var t = telefoneClienteDigitos(c);
    if (!t) return false;
    if (t.indexOf(qDig) >= 0) return true;
    if (qDig.length >= 8 && telefonesEquivalentes(t, qDig)) return true;
    if (qDig.length >= 8 && t.length >= 8 && t.slice(-8) === qDig.slice(-8)) return true;
    return false;
}

function _scoreClienteBuscaOs(c, texto) {
    var qDig = soDigitosTel(texto);
    var t = telefoneClienteDigitos(c);
    var nome = nomeClienteChave(c.nome);
    var apelido = nomeClienteChave(apelidoCliente(c));
    var q = nomeClienteChave(texto);
    if (qDig.length >= 8 && t && telefonesEquivalentes(t, qDig)) return 0;
    if (qDig.length >= 8 && t && t.slice(-8) === qDig.slice(-8)) return 1;
    if (nome.indexOf(q) === 0 || (apelido && apelido === q)) return 2;
    if (apelido && apelido.indexOf(q) === 0) return 3;
    return 4;
}

function preencherListaClientesAt(db, filtroTexto) {
    var box = document.getElementById('sugestoesClienteAt');
    var busca = document.getElementById('atClienteBusca');
    if (busca) busca.removeAttribute('list');
    if (!box) return;
    var texto = String(
        filtroTexto != null
            ? filtroTexto
            : (busca ? busca.value : '')
    ).trim();
    var q = texto.toLowerCase();
    var qDig = soDigitosTel(texto);
    if (q.length < 1) {
        esconderSugestoesClienteAt();
        return;
    }
    var hits = (db.clientes || []).filter(function (c) {
        return _clienteCombinaBuscaOs(c, texto);
    }).sort(function (a, b) {
        var sa = _scoreClienteBuscaOs(a, texto);
        var sb = _scoreClienteBuscaOs(b, texto);
        if (sa !== sb) return sa - sb;
        return String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR');
    }).slice(0, 12);
    if (!hits.length) {
        if (qDig.length >= 8) {
            box.innerHTML = '<div style="padding:10px 12px;color:#64748b;font-weight:600;font-size:0.82rem">Nenhum cadastro com este telefone. Pode seguir como cliente avulso.</div>';
            box.hidden = false;
            return;
        }
        esconderSugestoesClienteAt();
        return;
    }
    box.innerHTML = hits.map(function (c, i) {
        var tel = c.telefone || c.tel || c.whatsapp || 'sem telefone';
        var extra = [tel, c.cidade].filter(Boolean).join(' · ');
        return '<button type="button" data-cli-id="' + esc(c.id) + '"' + (i === 0 ? ' class="ativo"' : '') + '>' +
            '<strong>' + esc(rotuloNomeCliente(c)) + '</strong>' +
            '<span>' + esc(extra) + '</span></button>';
    }).join('');
    box.hidden = false;
}

function atualizarSugestoesClienteAt() {
    var busca = document.getElementById('atClienteBusca');
    var hid = document.getElementById('atClienteId');
    var db = carregar();
    var id = hid ? String(hid.value || '').trim() : '';
    if (id) {
        var cSel = clientePorId(db, id);
        if (!cSel || !textoBateComCliente(cSel, busca ? busca.value : '')) {
            hid.value = '';
        }
    }
    preencherListaClientesAt(db, busca ? busca.value : '');
    atualizarStatusClienteAt();
}

(function ligarBuscaClienteOs() {
    var busca = document.getElementById('atClienteBusca');
    var box = document.getElementById('sugestoesClienteAt');
    if (!busca || busca.getAttribute('data-cli-busca')) return;
    busca.setAttribute('data-cli-busca', '1');
    busca.addEventListener('input', atualizarSugestoesClienteAt);
    busca.addEventListener('keyup', atualizarSugestoesClienteAt);
    busca.addEventListener('change', atualizarStatusClienteAt);
    busca.addEventListener('focus', function () {
        preencherListaClientesAt(carregar(), this.value);
    });
    busca.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            esconderSugestoesClienteAt();
            return;
        }
        if (e.key === 'Enter' || e.key === 'NumpadEnter' || e.keyCode === 13) {
            if (selecionarPrimeiraSugestaoClienteAt()) e.preventDefault();
        }
    });
    if (box && !box.getAttribute('data-cli-sug')) {
        box.setAttribute('data-cli-sug', '1');
        function pegarClienteDaSugestao(e) {
            var btn = e.target.closest('[data-cli-id]');
            if (!btn || !box.contains(btn)) return null;
            return clientePorId(carregar(), btn.getAttribute('data-cli-id'));
        }
        function confirmarSugestaoCliente(e) {
            var c = pegarClienteDaSugestao(e);
            if (!c) return;
            e.preventDefault();
            e.stopPropagation();
            selecionarClienteAtendimento(c);
        }
        box.addEventListener('pointerdown', confirmarSugestaoCliente, true);
        box.addEventListener('mousedown', confirmarSugestaoCliente, true);
        box.addEventListener('click', confirmarSugestaoCliente, true);
    }
    document.addEventListener('mousedown', function (e) {
        if (!box || box.hidden) return;
        if (box.contains(e.target) || e.target === busca) return;
        esconderSugestoesClienteAt();
    });
})();

/* ui nav: ver js/ui.js */

/* ---------- KPIs / selects ---------- */
function chavesExclusaoPendente(p) {
    var keys = [];
    if (p && p.id) keys.push(String(p.id));
    if (p && p.atendimentoId) keys.push('os:' + String(p.atendimentoId));
    if (p && p.vendaId) keys.push('vd:' + String(p.vendaId));
    return keys;
}

function marcarPendenteExcluido(db, p) {
    if (!db || typeof marcarExcluido !== 'function') return;
    chavesExclusaoPendente(p).forEach(function (k) {
        marcarExcluido(db, 'pendentes', k);
    });
}
window.marcarPendenteExcluido = marcarPendenteExcluido;

function pendenteDocOculto(db, tipo, id) {
    if (!id) return false;
    var ex = (typeof garantirExcluidos === 'function') ? (garantirExcluidos(db).pendentes || {}) : {};
    var prefix = tipo === 'atendimentoId' ? 'os:' : 'vd:';
    return !!ex[prefix + String(id)];
}

function saldoAbertoAtendimento(a) {
    if (!a) return 0;
    if (String(a.statusPagamento || '').toUpperCase() === 'PAGO') return 0;
    var aberto = a.saldoAberto != null
        ? Number(a.saldoAberto)
        : Math.max(0, (Number(a.total) || 0) - (Number(a.valorRecebido) || 0));
    if (!(aberto > 0.009)) return 0;
    return +aberto.toFixed(2);
}

function saldoAbertoVendaDoc(o) {
    if (!o) return 0;
    if (String(o.statusPagamento || '').toUpperCase() === 'PAGO') return 0;
    var aberto = o.saldoAberto != null
        ? Number(o.saldoAberto)
        : Math.max(0, (Number(o.valor) || 0) - (Number(o.valorRecebido) || 0));
    if (!(aberto > 0.009)) return 0;
    return +aberto.toFixed(2);
}

function sincronizarPendentesDoAberto(db, canalAlvo) {
    if (!db) return false;
    if (!Array.isArray(db.pendentes)) db.pendentes = [];
    var canalPend = canalAlvo || ((typeof canalVendas !== 'undefined' && canalVendas === 'interno') ? 'interno' : 'oficial');
    var mudou = false;
    var hoje = (typeof hojeISO === 'function') ? hojeISO() : new Date().toISOString().slice(0, 10);
    var removerIds = {};

    function marcarFora(p) {
        if (!p || !p.id) return;
        removerIds[String(p.id)] = true;
        if (typeof marcarExcluido === 'function' && canalVendas !== 'interno') {
            marcarExcluido(db, 'pendentes', p.id);
        }
        mudou = true;
    }

    function aplicarRemocoes() {
        var n = db.pendentes.length;
        db.pendentes = db.pendentes.filter(function (p) {
            return p && !removerIds[String(p.id)];
        });
        if (db.pendentes.length !== n) mudou = true;
    }

    function numDaDesc(desc) {
        var m = String(desc || '').match(/venda\s*n[ºo°]?\s*(\d+)/i);
        return m ? m[1] : '';
    }

    function placaDaDesc(desc) {
        var m = String(desc || '').match(/^os\s+([a-z0-9]+)/i);
        if (!m) return '';
        var pl = String(m[1] || '').toUpperCase();
        return (pl === 'SEM') ? '' : pl;
    }

    (db.orcamentos || []).forEach(function (o) {
        if (!o || !o.id) return;
        var num = String(o.numero || '');
        if (!num) return;
        db.pendentes.forEach(function (p) {
            if (!p || p.status === 'pago' || p.vendaId || p.atendimentoId) return;
            if (numDaDesc(p.descricao) === num) {
                p.vendaId = o.id;
                mudou = true;
            }
        });
    });
    (db.atendimentos || []).forEach(function (a) {
        if (!a || !a.id) return;
        var placa = String(a.placa || '').toUpperCase().replace(/\s+/g, '');
        var mesmas = (db.atendimentos || []).filter(function (x) {
            return x && String(x.placa || '').toUpperCase().replace(/\s+/g, '') === placa;
        });
        if (!placa || placa.length < 4 || mesmas.length !== 1) return;
        db.pendentes.forEach(function (p) {
            if (!p || p.status === 'pago' || p.atendimentoId || p.vendaId) return;
            if (placaDaDesc(p.descricao) === placa) {
                p.atendimentoId = a.id;
                mudou = true;
            }
        });
    });

    function gruposPorCampo(campo) {
        var map = {};
        db.pendentes.forEach(function (p) {
            if (!p || p.status === 'pago' || removerIds[String(p.id)]) return;
            var k = String(p[campo] || '');
            if (!k) return;
            if (!map[k]) map[k] = [];
            map[k].push(p);
        });
        Object.keys(map).forEach(function (k) {
            var arr = map[k];
            if (arr.length < 2) return;
            arr.sort(function (a, b) {
                return String(a.criadoEm || '').localeCompare(String(b.criadoEm || ''));
            });
            for (var i = 1; i < arr.length; i++) marcarFora(arr[i]);
        });
    }
    gruposPorCampo('vendaId');
    gruposPorCampo('atendimentoId');
    aplicarRemocoes();

    function acharPendente(campo, id, testeExtra) {
        var sid = String(id || '');
        for (var i = 0; i < db.pendentes.length; i++) {
            var p = db.pendentes[i];
            if (!p || p.status === 'pago') continue;
            if (sid && String(p[campo] || '') === sid) return p;
            if (testeExtra && testeExtra(p)) return p;
        }
        return null;
    }

    function aplicarCampos(p, rec) {
        ['valor', 'vencimento', 'cliente', 'descricao', 'clienteId', 'vendaId', 'atendimentoId', 'formaPrevista', 'ehBoleto'].forEach(function (k) {
            if (rec[k] == null || rec[k] === '') return;
            if (k === 'valor') {
                if (Math.abs((Number(p.valor) || 0) - Number(rec.valor)) > 0.009) {
                    p.valor = rec.valor;
                    mudou = true;
                }
                return;
            }
            if (p[k] !== rec[k]) {
                p[k] = rec[k];
                mudou = true;
            }
        });
        if (p.status === 'pago') { p.status = 'aberto'; mudou = true; }
    }

    (db.atendimentos || []).forEach(function (a) {
        if (!a || !a.id) return;
        if (typeof documentoCancelado === 'function' && documentoCancelado(a)) {
            db.pendentes.forEach(function (x) {
                if (x && String(x.atendimentoId || '') === String(a.id)) marcarFora(x);
            });
            return;
        }
        if (typeof osPertenceAoCanal === 'function' && !osPertenceAoCanal(a, canalPend)) return;
        var aberto = typeof saldoAbertoAtendimento === 'function' ? saldoAbertoAtendimento(a) : Math.max(0, (Number(a.total) || 0) - (Number(a.valorRecebido) || 0));
        var vale = aberto > 0.009 && String(a.statusPagamento || '').toUpperCase() !== 'PAGO' && String(a.status || '') !== 'Agendado';
        var placa = String(a.placa || '').toUpperCase().replace(/\s+/g, '');
        var p = acharPendente('atendimentoId', a.id);
        if (!vale) {
            db.pendentes.forEach(function (x) {
                if (x && String(x.atendimentoId || '') === String(a.id)) marcarFora(x);
            });
            return;
        }
        if (pendenteDocOculto(db, 'atendimentoId', a.id)) {
            db.pendentes.forEach(function (x) {
                if (x && String(x.atendimentoId || '') === String(a.id)) marcarFora(x);
            });
            return;
        }
        var nome = a.clienteNome || (typeof nomeAtendimento === 'function' ? nomeAtendimento(db, a) : '') || '—';
        var rec = {
            cliente: nome,
            clienteId: a.clienteId || null,
            descricao: 'OS ' + (placa || 'sem placa') + (nome && nome !== '—' ? ' · ' + nome : '') + ' — saldo em aberto',
            valor: +aberto.toFixed(2),
            vencimento: a.dataVencimento || hoje,
            atendimentoId: a.id,
            formaPrevista: a.formaPagamento || '',
            ehBoleto: String(a.formaPagamento || '').toLowerCase().indexOf('boleto') >= 0
        };
        if (p) aplicarCampos(p, rec);
        else {
            rec.id = (typeof uid === 'function') ? uid() : ('pd_' + Date.now());
            rec.status = 'aberto';
            var dOs = (typeof dataServicoOsISO === 'function') ? dataServicoOsISO(a) : '';
            rec.criadoEm = dOs
                ? ((typeof isoComDataLocal === 'function') ? isoComDataLocal(dOs) : dOs)
                : new Date().toISOString();
            db.pendentes.push(rec);
            mudou = true;
        }
    });

    (db.orcamentos || []).forEach(function (o) {
        if (!o || !o.id) return;
        if (typeof documentoCancelado === 'function' && documentoCancelado(o)) {
            db.pendentes.forEach(function (x) {
                if (x && String(x.vendaId || '') === String(o.id)) marcarFora(x);
            });
            return;
        }
        var aberto = typeof saldoAbertoVendaDoc === 'function' ? saldoAbertoVendaDoc(o) : Math.max(0, (Number(o.valor) || 0) - (Number(o.valorRecebido) || 0));
        var vale = String(o.statusPagamento || '').toUpperCase() !== 'PAGO' && aberto > 0.009;
        var num = String(o.numero || '');
        var p = acharPendente('vendaId', o.id, function (x) {
            return num && numDaDesc(x.descricao) === num;
        });
        if (!vale) {
            db.pendentes.forEach(function (x) {
                if (x && String(x.vendaId || '') === String(o.id)) marcarFora(x);
            });
            return;
        }
        if (pendenteDocOculto(db, 'vendaId', o.id)) {
            db.pendentes.forEach(function (x) {
                if (x && String(x.vendaId || '') === String(o.id)) marcarFora(x);
            });
            return;
        }
        var tipo = String(o.tipo || 'VENDA').toUpperCase();
        var rotulo = (tipo === 'ORCAMENTO' ? 'Orçamento' : 'Venda') + ' Nº ' + (o.numero || '');
        var rec = {
            cliente: o.clienteNome || '—',
            clienteId: o.clienteId || null,
            descricao: rotulo + ' — saldo em aberto',
            valor: +aberto.toFixed(2),
            vencimento: o.dataVencimento || o.dataEmissao || hoje,
            vendaId: o.id,
            formaPrevista: o.formaPagamento || '',
            ehBoleto: String(o.formaPagamento || '').toLowerCase().indexOf('boleto') >= 0
        };
        if (p) aplicarCampos(p, rec);
        else {
            rec.id = (typeof uid === 'function') ? uid() : ('pd_' + Date.now());
            rec.status = 'aberto';
            rec.criadoEm = new Date().toISOString();
            db.pendentes.push(rec);
            mudou = true;
        }
    });

    aplicarRemocoes();
    gruposPorCampo('vendaId');
    gruposPorCampo('atendimentoId');
    aplicarRemocoes();

    /* Pendência órfã (sem id da OS) de placa já paga — some da lista e do alerta. */
    db.pendentes.forEach(function (p) {
        if (!p || p.status === 'pago' || removerIds[String(p.id)]) return;
        if (p.atendimentoId) {
            var osLig = (db.atendimentos || []).find(function (x) { return x && String(x.id) === String(p.atendimentoId); });
            if (osLig && (String(osLig.statusPagamento || '').toUpperCase() === 'PAGO' ||
                (typeof saldoAbertoAtendimento === 'function' && !(saldoAbertoAtendimento(osLig) > 0.009)))) {
                marcarFora(p);
            }
            return;
        }
        if (p.vendaId) {
            var vdLig = (db.orcamentos || []).find(function (x) { return x && String(x.id) === String(p.vendaId); });
            if (vdLig && (String(vdLig.statusPagamento || '').toUpperCase() === 'PAGO' ||
                (typeof saldoAbertoVendaDoc === 'function' && !(saldoAbertoVendaDoc(vdLig) > 0.009)))) {
                marcarFora(p);
            }
            return;
        }
        var plOrf = placaDaDesc(p.descricao);
        if (!plOrf) return;
        var mesmasPl = (db.atendimentos || []).filter(function (x) {
            return x && String(x.placa || '').toUpperCase().replace(/\s+/g, '') === plOrf;
        });
        if (!mesmasPl.length) return;
        var aindaAberta = mesmasPl.some(function (x) {
            return String(x.statusPagamento || '').toUpperCase() !== 'PAGO' &&
                (typeof saldoAbertoAtendimento === 'function' ? saldoAbertoAtendimento(x) > 0.009 : true);
        });
        if (!aindaAberta) marcarFora(p);
    });
    aplicarRemocoes();
    return mudou;
}

function atualizarKPIs(db) {
    /* KPIs do painel sempre do balcão oficial (não misturar com interno) */
    if (typeof sincronizarOficinaNoCaixaEmpresa === 'function') {
        try { sincronizarOficinaNoCaixaEmpresa(); } catch (eSyncCx) { /* ok */ }
    }
    db = carregarMain();
    if (typeof sincronizarPendentesDoAberto === 'function' && sincronizarPendentesDoAberto(db, 'oficial')) {
        if (typeof salvarMain === 'function') salvarMain(db);
        else salvar(db);
    }
    var setTxt = function (id, val) {
        var el = document.getElementById(id);
        if (el) el.textContent = val;
    };
    setTxt('kpiClientes', db.clientes.length);
    var contMes = (typeof qtdPainelAtendimentosMes === 'function')
        ? qtdPainelAtendimentosMes(db)
        : ((db.atendimentos || []).length);
    setTxt('kpiAtend', contMes);
    var subAt = document.getElementById('kpiAtendSub');
    if (subAt && typeof rotuloMesYm === 'function' && typeof ymAtual === 'function') {
        subAt.textContent = rotuloMesYm(ymAtual()) + ' · OS e venda pagas · toque para ver / zerar';
    }
    if (typeof sincronizarArquivoContagemMes === 'function') sincronizarArquivoContagemMes(db);
    if (typeof renderBannerNovoMesAtend === 'function') renderBannerNovoMesAtend(db);
    setTxt('kpiProd', db.produtos.length);
    var cfg = db.caixaConfig || { inicialBalcao: 0, inicialBanco: 0 };
    var hojeKpi = (typeof hojeISO === 'function') ? hojeISO() : new Date().toISOString().slice(0, 10);
    var iniMesKpi = hojeKpi.slice(0, 7) + '-01';
    var mesKpi = (typeof totaisCaixaUnico === 'function')
        ? totaisCaixaUnico(db, { modo: 'periodo', inicio: iniMesKpi, fim: hojeKpi, incluirAbertura: false })
        : ((typeof totaisMesCorrentePainel === 'function') ? totaisMesCorrentePainel(db) : null);
    var entradas = mesKpi ? mesKpi.entradas : 0;
    var saidas = mesKpi ? mesKpi.saidas : 0;
    var painelKpi = (typeof totaisPainelCaixa === 'function') ? totaisPainelCaixa(db) : null;
    var contasKpi = (typeof totalContasReceber === 'function') ? totalContasReceber(db) : { total: 0, qtd: 0 };
    var totPend = contasKpi.total;
    var pendentes = { length: contasKpi.qtd };
    setTxt('kpiInicioEntradas', moeda(entradas));
    setTxt('kpiInicioSaidas', moeda(saidas));
    var diaIniKpi = iniMesKpi.slice(8, 10) + '/' + iniMesKpi.slice(5, 7);
    setTxt('kpiInicioEntradasRotulo', 'Entradas do mês');
    setTxt('kpiInicioSaidasRotulo', 'Saídas do mês');
    setTxt('kpiInicioEntradasSub', diaIniKpi + ' até hoje');
    setTxt('kpiInicioSaidasSub', diaIniKpi + ' até hoje · clique para ver');
    var mesNomeKpi = (typeof rotuloMesYm === 'function') ? rotuloMesYm(hojeKpi.slice(0, 7)) : hojeKpi.slice(0, 7);
    var txtDesde = 'Entradas do mês — ' + diaIniKpi + ' até hoje. Saídas do mês — ' + diaIniKpi + ' até hoje. Saldo em caixa: saldo real.';
    if (mesKpi && mesKpi.sangrias > 0) {
        txtDesde += ' Sangria deste mês: ' + moeda(mesKpi.sangrias) + '.';
    }
    setTxt('kpiInicioDesde', txtDesde);
    setTxt('kpiInicioPendentes', moeda(totPend));
    setTxt('kpiInicioQtdPend', pendentes.length);
    if (painelKpi) {
        setTxt('kpiCaixa', moeda(painelKpi.balcao.saldo + painelKpi.banco.saldo));
    } else {
        setTxt('kpiCaixa', moeda((Number(cfg.inicialBalcao) || 0) + (Number(cfg.inicialBanco) || 0) + entradas - saidas));
    }
    if (typeof calcularRelatorioOficina === 'function') {
        var ofPainel = calcularRelatorioOficina({ inicio: iniMesKpi, fim: hojeKpi, label: hojeKpi.slice(0, 7) });
        var ganhoNosso = (Number(ofPainel.ganho) || 0) + (Number(ofPainel.mao) || 0);
        var custoPecas = Number(ofPainel.custoPecas);
        if (!(custoPecas > 0)) {
            custoPecas = Math.max(0, (Number(ofPainel.pecas) || 0) - (Number(ofPainel.ganho) || 0));
        }
        setTxt('kpiInicioGanho', moeda(ganhoNosso));
        setTxt('kpiInicioCusto', moeda(custoPecas));
    }
    if (typeof pintarResumoDescontoMes === 'function') {
        pintarResumoDescontoMes(db, { inicio: iniMesKpi, fim: hojeKpi }, {
            bruto: 'kpiInicioBrutoMes',
            desconto: 'kpiInicioDescontoMes',
            liquido: 'kpiInicioLiquidoMes'
        });
    }
    var abertos = listarCarrosEmAberto(db);
    setTxt('kpiCarrosAberto', abertos.length);
    if (typeof renderCarrosEmAberto === 'function') renderCarrosEmAberto(db);
    if (typeof renderAlertaVencidos30 === 'function') renderAlertaVencidos30(db);
}

function ymAtual() {
    return ((typeof hojeISO === 'function') ? hojeISO() : new Date().toISOString().slice(0, 10)).slice(0, 7);
}

function mesAnteriorYm(ym) {
    var p = String(ym || ymAtual()).split('-');
    var y = Number(p[0]) || 0;
    var m = Number(p[1]) || 1;
    m -= 1;
    if (m < 1) { m = 12; y -= 1; }
    return y + '-' + (m < 10 ? '0' : '') + m;
}

function rotuloMesYm(ym) {
    var p = String(ym || '').split('-');
    var nomes = ['', 'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
        'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    var m = Number(p[1]) || 0;
    return (nomes[m] || p[1] || '') + (p[0] ? ' de ' + p[0] : '');
}

function dataDocAtendimento(a) {
    var pago = a && String(a.statusPagamento || '').toUpperCase() === 'PAGO';
    return String((a && ((pago && a.saida) || a.entrada || a.recebidoEm || a.criadoEm)) || '').slice(0, 10);
}

/** Linha pequena com entrada e pagamento quando diferem da data mostrada (saída). */
function htmlNotaDatasOs(a, dataMostrada) {
    if (!a) return '';
    var dMostra = dataISODia(dataMostrada);
    var partes = [];
    var dEnt = dataISODia(a.entrada);
    var pago = String(a.statusPagamento || '').toUpperCase() === 'PAGO';
    if (pago && dEnt && dEnt !== dMostra) partes.push('entrou ' + fmtData(dEnt));
    var dPag = pago ? dataISODia(a.recebidoEm) : '';
    if (dPag && dPag !== dMostra) partes.push('pago em ' + fmtData(dPag));
    if (!partes.length) return '';
    return '<div style="font-size:0.68rem;color:#8fe0b8;font-weight:700">' + esc(partes.join(' · ')) + '</div>';
}

/** Texto "pago em dd/mm/aaaa" de um lançamento do caixa quando difere da data do lançamento. */
function textoPagoEmLanc(l) {
    if (!l) return '';
    var dPag = dataISODia(l.pagoEm) || ((typeof competenciaLancamento === 'function') ? competenciaLancamento(l) : '');
    var dLanc = (typeof competenciaLancamento === 'function') ? competenciaLancamento(l) : dataISODia(l.criadoEm);
    if (!dPag || dPag === dLanc) return '';
    return 'pago em ' + fmtData(dPag);
}
window.textoPagoEmLanc = textoPagoEmLanc;

function dataDocVendaContagem(o) {
    return String((o && (o.dataEmissao || o.recebidoEm || o.criadoEm)) || '').slice(0, 10);
}

function osEstaPaga(a) {
    return !!(a && String(a.statusPagamento || '').toUpperCase() === 'PAGO');
}

function vendaOficinaEstaPaga(o) {
    if (!o) return false;
    if (String(o.tipo || 'VENDA').toUpperCase() !== 'VENDA') return false;
    return String(o.statusPagamento || '').toUpperCase() === 'PAGO';
}

function contarAtendimentosNoMes(db, ym) {
    db = db || ((typeof carregarMain === 'function') ? carregarMain() : carregar());
    ym = ym || ymAtual();
    var nOs = 0;
    (db.atendimentos || []).forEach(function (a) {
        if (!osEstaPaga(a)) return;
        if (dataDocAtendimento(a).slice(0, 7) === ym) nOs += 1;
    });
    var nVd = 0;
    (db.orcamentos || []).forEach(function (o) {
        if (!vendaOficinaEstaPaga(o)) return;
        if (dataDocVendaContagem(o).slice(0, 7) === ym) nVd += 1;
    });
    return { os: nOs, vendas: nVd, total: nOs + nVd };
}

function arquivoContagemMes(db) {
    if (!db.contagemAtendimentosMes || typeof db.contagemAtendimentosMes !== 'object' || Array.isArray(db.contagemAtendimentosMes)) {
        db.contagemAtendimentosMes = {};
    }
    return db.contagemAtendimentosMes;
}

function gravarContagemMes(db, ym, qtd) {
    var arq = arquivoContagemMes(db);
    var prev = arq[ym] || {};
    arq[ym] = {
        qtd: Number(qtd) || 0,
        atualizadoEm: new Date().toISOString(),
        fechadoEm: prev.fechadoEm || ''
    };
}

function sincronizarArquivoContagemMes(db) {
    db = db || ((typeof carregarMain === 'function') ? carregarMain() : carregar());
    var ym = ymAtual();
    var live = contarAtendimentosNoMes(db, ym);
    var arq = arquivoContagemMes(db);
    var prev = arq[ym];
    if (!prev || Number(prev.qtd) !== live.total) {
        gravarContagemMes(db, ym, live.total);
        if (typeof salvarMain === 'function') salvarMain(db);
        else salvar(db);
    }
}

function qtdPainelAtendimentosMes(db) {
    db = db || ((typeof carregarMain === 'function') ? carregarMain() : carregar());
    var ym = ymAtual();
    var cfg = db.contadorPainelAtend || {};
    if (cfg.mes === ym && cfg.zeradoEm) {
        var corte = String(cfg.zeradoEm).slice(0, 10);
        var extra = 0;
        (db.atendimentos || []).forEach(function (a) {
            if (!osEstaPaga(a)) return;
            var d = dataDocAtendimento(a);
            if (d.slice(0, 7) === ym && d >= corte) extra += 1;
        });
        (db.orcamentos || []).forEach(function (o) {
            if (!vendaOficinaEstaPaga(o)) return;
            var d = dataDocVendaContagem(o);
            if (d.slice(0, 7) === ym && d >= corte) extra += 1;
        });
        return extra;
    }
    return contarAtendimentosNoMes(db, ym).total;
}

function zerarContadorAtendimentosPainel() {
    var db = (typeof carregarMain === 'function') ? carregarMain() : carregar();
    var ym = ymAtual();
    var live = contarAtendimentosNoMes(db, ym);
    gravarContagemMes(db, ym, live.total);
    var arq = arquivoContagemMes(db);
    if (arq[ym]) arq[ym].fechadoEm = new Date().toISOString();
    db.contadorPainelAtend = { mes: ym, zeradoEm: hojeISO(), qtdNoReset: live.total };
    try { localStorage.setItem('joninha_mes_atend_visto', ym); } catch (eV) { /* ok */ }
    if (typeof salvarMain === 'function') salvarMain(db);
    else salvar(db);
    atualizarKPIs(db);
    if (typeof renderListaAtendimentosMes === 'function') renderListaAtendimentosMes();
    toast(live.total + ' atendimentos de ' + rotuloMesYm(ym) + ' ficaram no relatório. O painel começa do zero.');
}

function renderBannerNovoMesAtend(db) {
    var el = document.getElementById('alertaNovoMesAtend');
    if (!el) return;
    db = db || ((typeof carregarMain === 'function') ? carregarMain() : carregar());
    var ym = ymAtual();
    var visto = '';
    try { visto = localStorage.getItem('joninha_mes_atend_visto') || ''; } catch (eV) { visto = ''; }
    if (!visto) {
        try { localStorage.setItem('joninha_mes_atend_visto', ym); } catch (eS) { /* ok */ }
        el.style.display = 'none';
        return;
    }
    if (visto === ym) {
        el.style.display = 'none';
        return;
    }
    var prev = mesAnteriorYm(ym);
    var qtdPrev = contarAtendimentosNoMes(db, prev).total;
    if (arquivoContagemMes(db)[prev] && Number(arquivoContagemMes(db)[prev].qtd) > qtdPrev) {
        qtdPrev = Number(arquivoContagemMes(db)[prev].qtd);
    }
    gravarContagemMes(db, prev, qtdPrev);
    el.style.display = '';
    el.innerHTML = '<div>Começou <strong>' + esc(rotuloMesYm(ym)) + '</strong>. ' +
        esc(rotuloMesYm(prev)) + ' teve <strong>' + qtdPrev + '</strong> atendimentos — esse número ficou no relatório mensal.</div>' +
        '<div class="alerta-vencidos-acao">' +
        '<button type="button" class="btn btn-ok" id="btnZerarAtendMes">Zerar contador do painel</button>' +
        '<button type="button" class="btn btn-secondary" id="btnDispensarNovoMes">Depois</button></div>';
    var b1 = document.getElementById('btnZerarAtendMes');
    if (b1) b1.onclick = function () { zerarContadorAtendimentosPainel(); };
    var b2 = document.getElementById('btnDispensarNovoMes');
    if (b2) b2.onclick = function () {
        try { localStorage.setItem('joninha_mes_atend_visto', ym); } catch (eD) { /* ok */ }
        el.style.display = 'none';
    };
}

function listarMesesContagemAtend(db) {
    db = db || ((typeof carregarMain === 'function') ? carregarMain() : carregar());
    var set = {};
    (db.atendimentos || []).forEach(function (a) {
        if (!osEstaPaga(a)) return;
        var ym = dataDocAtendimento(a).slice(0, 7);
        if (/^\d{4}-\d{2}$/.test(ym)) set[ym] = true;
    });
    (db.orcamentos || []).forEach(function (o) {
        if (!vendaOficinaEstaPaga(o)) return;
        var ym = dataDocVendaContagem(o).slice(0, 7);
        if (/^\d{4}-\d{2}$/.test(ym)) set[ym] = true;
    });
    Object.keys(arquivoContagemMes(db)).forEach(function (ym) { set[ym] = true; });
    set[ymAtual()] = true;
    return Object.keys(set).sort().reverse();
}

function renderListaAtendimentosMes() {
    var db = (typeof carregarMain === 'function') ? carregarMain() : carregar();
    var ym = ymAtual();
    var live = contarAtendimentosNoMes(db, ym);
    var painel = qtdPainelAtendimentosMes(db);
    var agora = document.getElementById('atendMesAgora');
    if (agora) {
        agora.innerHTML = '<div>' + esc(rotuloMesYm(ym)) + '</div>' +
            '<div style="font-size:1.6rem;margin-top:4px">' + painel + ' no painel</div>' +
            '<div class="hint" style="margin:6px 0 0;font-weight:600">Total pago do mês: <strong>' + live.total +
            '</strong> (' + live.os + ' OS + ' + live.vendas + ' vendas) — OS e venda da oficina entram juntas</div>';
    }
    var lista = document.getElementById('atendMesLista');
    if (!lista) return;
    var meses = listarMesesContagemAtend(db);
    if (!meses.length) {
        lista.innerHTML = '<div class="empty">Ainda não há atendimentos.</div>';
        return;
    }
    lista.innerHTML = '<table><thead><tr><th>Mês</th><th>Atendimentos</th><th>OS</th><th>Vendas</th></tr></thead><tbody>' +
        meses.map(function (m) {
            var c = contarAtendimentosNoMes(db, m);
            var arq = arquivoContagemMes(db)[m];
            var qtd = Math.max(c.total, arq ? Number(arq.qtd) || 0 : 0);
            return '<tr><td>' + esc(rotuloMesYm(m)) + '</td><td><strong>' + qtd + '</strong></td><td>' +
                c.os + '</td><td>' + c.vendas + '</td></tr>';
        }).join('') + '</tbody></table>';
}

function abrirModalAtendimentosMes() {
    renderListaAtendimentosMes();
    var overlay = document.getElementById('modalAtendimentosMes');
    if (overlay) overlay.classList.add('aberto');
}
window.abrirModalAtendimentosMes = abrirModalAtendimentosMes;
window.contarAtendimentosNoMes = contarAtendimentosNoMes;
window.rotuloMesYm = rotuloMesYm;

(function ligarModalAtendimentosMes() {
    var fechar = document.getElementById('btnAtendMesFechar');
    if (fechar) fechar.addEventListener('click', function () {
        var o = document.getElementById('modalAtendimentosMes');
        if (o) o.classList.remove('aberto');
    });
    var zerar = document.getElementById('btnZerarAtendMesModal');
    if (zerar) zerar.addEventListener('click', function () {
        if (!confirm('Zerar o contador do painel neste mês? O total do mês continua no relatório mensal.')) return;
        zerarContadorAtendimentosPainel();
    });
    var hist = document.getElementById('btnAtendMesHistorico');
    if (hist) hist.addEventListener('click', function () {
        var o = document.getElementById('modalAtendimentosMes');
        if (o) o.classList.remove('aberto');
        if (typeof abrirPainel === 'function') abrirPainel('painelHistorico');
    });
    var rel = document.getElementById('btnVerAtendMesRel');
    if (rel) rel.addEventListener('click', abrirModalAtendimentosMes);
})();

function atendimentoEmAberto(a) {
    if (!a) return false;
    if (a.enviadoAoCaixa) return false;
    if (String(a.statusPagamento || '').toUpperCase() === 'PAGO') return false;
    var st = a.status || 'Em andamento';
    if (st === 'Entregue' || st === 'Agendado' || st === 'Pronto') return false;
    return true;
}

function listarCarrosEmAberto(db) {
    db = db || ((typeof carregarMain === 'function') ? carregarMain() : carregar());
    return (db.atendimentos || []).filter(atendimentoEmAberto).sort(function (a, b) {
        return String(b.entrada || b.criadoEm || '').localeCompare(String(a.entrada || a.criadoEm || ''));
    });
}

var PAINEL_RECOLHE_KEY = 'joninha_painel_recolhe_v1';

function painelRecolheEstado() {
    try {
        return JSON.parse(localStorage.getItem(PAINEL_RECOLHE_KEY) || '{}') || {};
    } catch (e) {
        return {};
    }
}

function painelRecolheSalvar(chave, min) {
    var st = painelRecolheEstado();
    st[chave] = !!min;
    try { localStorage.setItem(PAINEL_RECOLHE_KEY, JSON.stringify(st)); } catch (eS) { /* ok */ }
}

function aplicarPainelRecolhe(wrap, chave) {
    if (!wrap) return;
    var min = !!painelRecolheEstado()[chave];
    wrap.classList.toggle('recolhido', min);
    var btn = wrap.querySelector('[data-recolher="' + chave + '"]') || wrap.querySelector('.btn-recolher');
    if (btn) {
        btn.textContent = min ? 'Maximizar' : 'Minimizar';
        btn.setAttribute('aria-expanded', min ? 'false' : 'true');
        btn.setAttribute('title', min ? 'Mostrar a lista' : 'Esconder a lista');
    }
}

function ligarPainelRecolhe(wrap, chave) {
    if (!wrap) return;
    aplicarPainelRecolhe(wrap, chave);
    var btn = wrap.querySelector('[data-recolher="' + chave + '"]') || wrap.querySelector('.btn-recolher');
    if (!btn || btn.getAttribute('data-recolher-ligado')) return;
    btn.setAttribute('data-recolher-ligado', '1');
    btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var min = !wrap.classList.contains('recolhido');
        painelRecolheSalvar(chave, min);
        aplicarPainelRecolhe(wrap, chave);
    });
}

function renderCarrosEmAberto(db) {
    db = db || ((typeof carregarMain === 'function') ? carregarMain() : carregar());
    var lista = listarCarrosEmAberto(db);
    function preencher(elId, boxId, qtdId, chave) {
        var host = document.getElementById(elId);
        var box = document.getElementById(boxId);
        var qtdEl = document.getElementById(qtdId);
        if (qtdEl) qtdEl.textContent = lista.length ? '(' + lista.length + ')' : '';
        if (box) {
            box.style.display = lista.length ? '' : 'none';
            if (chave) ligarPainelRecolhe(box, chave);
        }
        if (!host) return;
        if (!lista.length) {
            host.innerHTML = '<div class="muted" style="padding:6px 0">Nenhum carro em andamento agora.</div>';
            return;
        }
        host.innerHTML = lista.map(function (a) {
            var nome = nomeAtendimento(db, a);
            return '<div class="chip-agendado chip-andamento">' +
                '<button type="button" class="chip-andamento-main" data-ed-and="' + esc(a.id) + '">' +
                '<span class="chip-data">🔧 ' + esc(a.status || 'Em andamento') + '</span>' +
                '<span class="chip-info">' + esc((a.placa || '—').toUpperCase()) + ' · ' + esc(a.carro || '—') + '</span>' +
                '<span class="chip-cli">' + esc(nome) + ' · ' + moeda(a.total) + '</span>' +
                '</button>' +
                '<button type="button" class="btn btn-ok btn-sm btn-mandar-caixa" data-fin-cx="' + esc(a.id) + '">Mandar ao caixa</button>' +
                '</div>';
        }).join('');
        host.querySelectorAll('[data-ed-and]').forEach(function (b) {
            b.addEventListener('click', function () { editarAtendimento(b.getAttribute('data-ed-and')); });
        });
        host.querySelectorAll('[data-fin-cx]').forEach(function (b) {
            b.addEventListener('click', function (e) {
                e.stopPropagation();
                finalizarEMandarAoCaixa(b.getAttribute('data-fin-cx'));
            });
        });
    }
    preencher('listaCarrosAndamentoInicio', 'boxCarrosAndamentoInicio', 'qtdCarrosAndamentoInicio', 'andamentoInicio');
    preencher('listaCarrosAndamentoHist', 'boxCarrosAndamentoHist', 'qtdCarrosAndamentoHist', 'andamentoHist');
}

function finalizarEMandarAoCaixa(id) {
    if (typeof recusarAcaoFuncionario === 'function' && recusarAcaoFuncionario('Funcionário não recebe pagamento.')) return;
    var db = (typeof carregarMain === 'function') ? carregarMain() : carregar();
    var i = (db.atendimentos || []).findIndex(function (a) { return a && String(a.id) === String(id); });
    if (i < 0) { toast('OS não encontrada.'); return; }
    var a = db.atendimentos[i];
    if (String(a.statusPagamento || '').toUpperCase() === 'PAGO') {
        toast('Esta OS já foi ao caixa.');
        editarAtendimento(id);
        return;
    }
    a.enviadoAoCaixa = true;
    if ((a.status || '') !== 'Entregue') {
        a.status = 'Pronto';
        a.saida = a.saida || hojeISO();
    }
    a.atualizadoEm = new Date().toISOString();
    db.atendimentos[i] = a;
    if (typeof salvarMain === 'function') salvarMain(db);
    else salvar(db);
    renderCarrosEmAberto(db);
    if (typeof atualizarKPIs === 'function') atualizarKPIs(db);
    renderHistorico();
    abrirModalReceberOs(id);
}
window.finalizarEMandarAoCaixa = finalizarEMandarAoCaixa;

function montarLinhasRelatorioServicos(tipo) {
    if (typeof sincronizarOficinaNoCaixaEmpresa === 'function') {
        try { sincronizarOficinaNoCaixaEmpresa(); } catch (eSyncRel) { /* ok */ }
    }
    var db = (typeof carregarMain === 'function') ? carregarMain() : carregar();
    var linhas = [];
    if (tipo === 'andamento') {
        listarCarrosEmAberto(db).forEach(function (a) {
            linhas.push({
                data: a.entrada || a.criadoEm,
                tipo: a.status || 'Em andamento',
                cliente: nomeAtendimento(db, a),
                carro: a.carro || '—',
                placa: (a.placa || '—').toUpperCase(),
                valor: Number(a.total) || 0,
                atendimentoId: a.id
            });
        });
        return linhas;
    }
    if (tipo === 'oficina') {
        var per = (typeof periodoOficina === 'function')
            ? periodoOficina()
            : { inicio: hojeISO(), fim: hojeISO() };
        var r = calcularRelatorioOficina(per);
        (r.linhas || []).forEach(function (l) {
            linhas.push({
                data: l.data,
                tipo: l.origem === 'VENDA' ? ('Venda' + (l.numero != null ? ' Nº ' + l.numero : '')) : 'OS',
                cliente: l.cliente,
                carro: l.carro || '',
                placa: (l.placa || '—').toUpperCase(),
                valor: l.total,
                atendimentoId: l.atendimentoId || '',
                vendaId: l.vendaId || ''
            });
        });
        return linhas;
    }
    function addLanc(lista, origem) {
        (lista || []).forEach(function (x) {
            if (!x || x.tipo === 'saida') return;
            if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(x)) return;
            var os = x.osResumo || {};
            var atId = x.atendimentoId || '';
            var at = atId ? (db.atendimentos || []).find(function (y) { return y && String(y.id) === String(atId); }) : null;
            if (!at && typeof acharAtendimentoPorId === 'function') {
                at = acharAtendimentoPorId(atId, os.placa || x.descricao);
            }
            var vd = x.vendaResumo || {};
            var placa = (os.placa || vd.placa || (at && at.placa) || (typeof placaDeTextoLivre === 'function' ? placaDeTextoLivre(x.descricao) : '') || '—').toUpperCase();
            var carro = os.carro || (at && at.carro) || '';
            var cliente = os.cliente || vd.cliente || x.clienteNome || (at && typeof nomeAtendimento === 'function' ? nomeAtendimento(db, at) : '') || x.descricao || '—';
            var idVd = x.orcamentoId || x.vendaId || '';
            var tipoLinha;
            if (x.atendimentoId || x.origemOficina || at) tipoLinha = 'OS';
            else if (idVd || x.origemVenda) {
                tipoLinha = 'Venda' + (x.numDoc || vd.numero != null ? ' Nº ' + (x.numDoc || vd.numero) : '');
            } else {
                tipoLinha = origem || x.forma || 'Entrada';
            }
            if (x.garantia) tipoLinha = 'OS · GARANTIA';
            linhas.push({
                data: (typeof competenciaLancamento === 'function') ? competenciaLancamento(x) : (x.competencia || x.criadoEm),
                pagoInfo: textoPagoEmLanc(x),
                tipo: tipoLinha,
                cliente: cliente,
                carro: carro,
                placa: placa,
                valor: Number(x.valor) || 0,
                atendimentoId: atId || (at && at.id) || '',
                vendaId: idVd
            });
        });
    }
    addLanc(db.caixa, 'Balcão');
    addLanc(db.caixaBanco, 'Banco');
    var idsVdRel = {};
    linhas.forEach(function (l) { if (l.vendaId) idsVdRel[String(l.vendaId)] = true; });
    (db.orcamentos || []).forEach(function (o) {
        if (!vendaOficinaEstaPaga(o) || !o.id || idsVdRel[String(o.id)]) return;
        linhas.push({
            data: o.dataEmissao || o.recebidoEm || o.criadoEm,
            tipo: 'Venda' + (o.numero != null ? ' Nº ' + o.numero : ''),
            cliente: o.clienteNome || '—',
            carro: '',
            placa: (o.placa || '—').toUpperCase(),
            valor: Number(o.valor) || Number(o.valorRecebido) || 0,
            atendimentoId: '',
            vendaId: o.id
        });
        idsVdRel[String(o.id)] = true;
    });
    linhas.sort(function (a, b) {
        return String(b.data || '').localeCompare(String(a.data || ''));
    });
    return linhas;
}

function abrirDocumentoServico(linha) {
    var overlay = document.getElementById('modalRelatorioServicos');
    if (overlay) overlay.classList.remove('aberto');
    if (linha.vendaId && typeof editarDocumentoVenda === 'function') {
        editarDocumentoVenda(linha.vendaId);
        return;
    }
    if ((linha.atendimentoId || (linha.placa && linha.placa !== '—')) && typeof editarAtendimento === 'function') {
        editarAtendimento(linha.atendimentoId, linha.placa || linha.cliente);
        return;
    }
    toast('Este lançamento não tem OS/venda para abrir.');
}

function abrirRelatorioServicos(tipo) {
    tipo = tipo || 'entradas';
    if (tipo === 'andamento') {
        abrirPainel('painelHistorico');
        painelRecolheSalvar('andamentoHist', false);
        aplicarPainelRecolhe(document.getElementById('boxCarrosAndamentoHist'), 'andamentoHist');
        setTimeout(function () {
            var box = document.getElementById('boxCarrosAndamentoHist');
            if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
        return;
    }
    var titulos = {
        entradas: ['Entradas pagas', 'OS e venda da oficina (peça avulsa, sem abrir OS). Clique para abrir o documento.'],
        oficina: ['Serviços da oficina', 'OS e vendas pagas do período. Clique para abrir o documento.']
    };
    var t = titulos[tipo] || titulos.entradas;
    var elT = document.getElementById('modalRelServTitulo');
    var elH = document.getElementById('modalRelServHint');
    var elC = document.getElementById('modalRelServCorpo');
    var overlay = document.getElementById('modalRelatorioServicos');
    if (!overlay || !elC) return;
    if (elT) elT.textContent = t[0];
    if (elH) elH.textContent = t[1];
    var linhas = montarLinhasRelatorioServicos(tipo);
    if (!linhas.length) {
        elC.innerHTML = '<div class="empty">Nenhum serviço neste relatório.</div>';
    } else {
        elC.innerHTML = '<div class="table-wrap"><table class="tbl-click"><thead><tr>' +
            '<th>Data</th><th>Tipo</th><th>Cliente</th><th>Carro / placa</th><th>Valor</th></tr></thead><tbody>' +
            linhas.map(function (l, i) {
                return '<tr data-rel-ix="' + i + '"><td>' + esc(fmtData(l.data)) +
                    (l.pagoInfo ? '<div style="font-size:0.68rem;opacity:0.85;font-weight:700">' + esc(l.pagoInfo) + '</div>' : '') +
                    '</td><td>' + esc(l.tipo) +
                    '</td><td>' + esc(l.cliente) + '</td><td>' + esc((l.carro ? l.carro + ' · ' : '') + l.placa) +
                    '</td><td>' + moeda(l.valor) + '</td></tr>';
            }).join('') + '</tbody></table></div>';
        elC.querySelectorAll('tr[data-rel-ix]').forEach(function (tr) {
            tr.addEventListener('click', function () {
                var ix = Number(tr.getAttribute('data-rel-ix'));
                abrirDocumentoServico(linhas[ix] || {});
            });
        });
    }
    overlay.setAttribute('data-rel-tipo', tipo);
    overlay.classList.add('aberto');
}
window.abrirRelatorioServicos = abrirRelatorioServicos;
window.listarCarrosEmAberto = listarCarrosEmAberto;


function preencherSelectsCliente(db) {
    preencherListaClientesAt(db);
    var listaCli = document.getElementById('listaClientesVenda');
    if (listaCli) {
        listaCli.innerHTML = '';
        db.clientes.slice().sort(function (a, b) {
            return a.nome.localeCompare(b.nome, 'pt-BR');
        }).forEach(function (c) {
            var opt = document.createElement('option');
            opt.value = rotuloClienteComTel(c);
            opt.label = rotuloClienteComTel(c);
            listaCli.appendChild(opt);
        });
    }
    var inpVd = document.getElementById('vdCliente');
    if (inpVd && !inpVd.getAttribute('data-cli-vd')) {
        inpVd.setAttribute('data-cli-vd', '1');
        function syncClienteVendaId() {
            var hid = document.getElementById('vdClienteId');
            if (!hid) return;
            var dbNow = carregar();
            var rNow = resolverClienteAtendimento(dbNow, inpVd.value);
            hid.value = (rNow && rNow.ok && !rNow.clienteAvulso && rNow.clienteId) ? rNow.clienteId : '';
        }
        inpVd.addEventListener('input', syncClienteVendaId);
        inpVd.addEventListener('change', syncClienteVendaId);
    }
    preencherListaProdutosVenda(db);
}

function preencherListaProdutosVenda(db) {
    var lista = document.getElementById('listaProdutosVenda');
    if (!lista) return;
    lista.innerHTML = '';
    (db.produtos || []).forEach(function (p) {
        var opt = document.createElement('option');
        opt.value = p.nome + (codigoPecaDe(p) ? ' [' + codigoPecaDe(p) + ']' : (p.codigo ? ' [' + p.codigo + ']' : ''));
        lista.appendChild(opt);
    });
}

/* ---------- Clientes ---------- */
function nomeClienteChave(nome) {
    return String(nome || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();
}

function telefoneClienteChave(cOuTel) {
    var t = typeof cOuTel === 'string' ? soDigitosTel(cOuTel) : telefoneClienteDigitos(cOuTel);
    if (t.length >= 12 && t.indexOf('55') === 0) t = t.slice(2);
    if (t.length >= 8) return t.slice(-8);
    return t;
}

function chaveClienteNomeTel(c) {
    if (!c) return '';
    var n = nomeClienteChave(c.nome);
    var t = telefoneClienteChave(c);
    if (!n || t.length < 8) return '';
    return n + '|' + t;
}

function _campoCliMaisCompleto(a, b) {
    a = String(a || '').trim();
    b = String(b || '').trim();
    if (!a) return b;
    if (!b) return a;
    return b.length > a.length ? b : a;
}

function _mesclarDadosCliente(dest, src) {
    if (!dest || !src) return dest;
    ['nome', 'apelido', 'cpf', 'cnpj', 'telefone', 'email', 'cidade', 'cep', 'endereco', 'numero'].forEach(function (k) {
        dest[k] = _campoCliMaisCompleto(dest[k], src[k]);
    });
    dest.atualizadoEm = new Date().toISOString();
    return dest;
}

function _scoreClienteParaManter(db, c) {
    var preench = ['apelido', 'cpf', 'cnpj', 'telefone', 'email', 'cidade', 'cep', 'endereco', 'numero']
        .reduce(function (n, k) { return n + (String(c[k] || '').trim() ? 1 : 0); }, 0);
    var oss = (db.atendimentos || []).filter(function (a) {
        return a && String(a.clienteId) === String(c.id);
    }).length;
    var vds = (db.orcamentos || []).filter(function (o) {
        return o && String(o.clienteId) === String(c.id);
    }).length;
    return preench * 10 + oss * 3 + vds;
}

function _reapontarDocsCliente(lista, deIds, paraId, nome) {
    var set = {};
    (deIds || []).forEach(function (id) { set[String(id)] = true; });
    (lista || []).forEach(function (item) {
        if (!item || !item.clienteId || !set[String(item.clienteId)]) return;
        item.clienteId = paraId;
        if (nome) item.clienteNome = nome;
        item.atualizadoEm = new Date().toISOString();
    });
}

function unirClientesDuplicadosNoDb(db) {
    if (!db || !Array.isArray(db.clientes) || db.clientes.length < 2) return 0;
    var grupos = {};
    db.clientes.forEach(function (c) {
        var k = chaveClienteNomeTel(c);
        if (!k) return;
        if (!grupos[k]) grupos[k] = [];
        grupos[k].push(c);
    });
    var unidos = 0;
    Object.keys(grupos).forEach(function (k) {
        var g = grupos[k];
        if (g.length < 2) return;
        g.sort(function (a, b) {
            var dif = _scoreClienteParaManter(db, b) - _scoreClienteParaManter(db, a);
            if (dif) return dif;
            return String(a.criadoEm || a.id || '').localeCompare(String(b.criadoEm || b.id || ''));
        });
        var keep = g[0];
        var drop = g.slice(1);
        drop.forEach(function (d) { _mesclarDadosCliente(keep, d); });
        var dropIds = drop.map(function (d) { return d.id; });
        _reapontarDocsCliente(db.atendimentos, dropIds, keep.id, keep.nome);
        _reapontarDocsCliente(db.orcamentos, dropIds, keep.id, keep.nome);
        dropIds.forEach(function (id) { marcarExcluido(db, 'clientes', id); });
        var dropSet = {};
        dropIds.forEach(function (id) { dropSet[String(id)] = true; });
        db.clientes = db.clientes.filter(function (c) { return c && !dropSet[String(c.id)]; });
        unidos += drop.length;
    });
    return unidos;
}

function vincularDocsAvulsosPorNomeTelefone(db) {
    if (!db) return 0;
    var n = 0;
    function tentar(doc) {
        if (!doc) return;
        var nome = doc.clienteNome || doc.cliente || '';
        if (!nome) return;
        var cands = clientesComMesmoNome(db, nome);
        if (!cands.length) return;
        var tel = telefoneDoDocumentoCliente(doc);
        var escolhido = null;
        if (tel) {
            var porTel = cands.filter(function (c) {
                return telefonesEquivalentes(telefoneClienteDigitos(c), tel);
            });
            if (porTel.length === 1) escolhido = porTel[0];
        } else if (!doc.clienteId && cands.length === 1) {
            escolhido = cands[0];
        }
        if (!escolhido) return;
        if (String(doc.clienteId || '') === String(escolhido.id) && doc.clienteNome === escolhido.nome) return;
        doc.clienteId = escolhido.id;
        doc.clienteNome = escolhido.nome;
        doc.clienteAvulso = false;
        n += 1;
    }
    (db.atendimentos || []).forEach(tentar);
    (db.orcamentos || []).forEach(tentar);
    (db.pendentes || []).forEach(tentar);
    return n;
}

function garantirClientesUnicos(opts) {
    opts = opts || {};
    var db = carregar();
    var n = unirClientesDuplicadosNoDb(db);
    var n2 = vincularDocsAvulsosPorNomeTelefone(db);
    if (n || n2) {
        salvar(db);
        if (!opts.silencio && n) {
            toast(n === 1
                ? 'Cadastros iguais (mesmo nome e telefone) foram juntos em um só.'
                : n + ' cadastros repetidos foram juntos em um só.');
        }
    }
    return db;
}

document.getElementById('formCliente').addEventListener('submit', function (e) {
    e.preventDefault();
    var db = carregar();
    var id = document.getElementById('cliId').value;
    var payload = {
        id: id || uid(),
        nome: textoMaiusculoSalvar(document.getElementById('cliNome').value),
        apelido: textoMaiusculoSalvar(document.getElementById('cliApelido').value),
        cpf: document.getElementById('cliCpf').value.trim(),
        cnpj: document.getElementById('cliCnpj').value.trim(),
        telefone: document.getElementById('cliTel').value.trim(),
        email: document.getElementById('cliEmail').value.trim(),
        cidade: textoMaiusculoSalvar(document.getElementById('cliCidade').value),
        cep: document.getElementById('cliCep').value.trim(),
        endereco: textoMaiusculoSalvar(document.getElementById('cliEndereco').value),
        numero: document.getElementById('cliNumero').value.trim(),
        atualizadoEm: new Date().toISOString()
    };
    if (!payload.nome) {
        toast('Informe o nome do cliente.');
        return;
    }
    var chaveNova = chaveClienteNomeTel(payload);
    var outro = chaveNova
        ? db.clientes.find(function (c) {
            return c && String(c.id) !== String(id || '') && chaveClienteNomeTel(c) === chaveNova;
        })
        : null;
    var msg = '';
    if (outro && !id) {
        payload.id = outro.id;
        payload.criadoEm = outro.criadoEm || payload.criadoEm;
        payload = _mesclarDadosCliente(Object.assign({}, outro), payload);
        var ixNovo = db.clientes.findIndex(function (c) { return String(c.id) === String(outro.id); });
        if (ixNovo >= 0) db.clientes[ixNovo] = payload;
        else db.clientes.push(payload);
        msg = 'Já existia o mesmo nome e telefone — ficou um único cadastro.';
    } else if (outro && id) {
        payload = _mesclarDadosCliente(Object.assign({}, outro), payload);
        payload.id = id;
        var ixA = db.clientes.findIndex(function (c) { return String(c.id) === String(id); });
        if (ixA >= 0) db.clientes[ixA] = Object.assign({}, db.clientes[ixA], payload);
        else db.clientes.push(payload);
        _reapontarDocsCliente(db.atendimentos, [outro.id], id, payload.nome);
        _reapontarDocsCliente(db.orcamentos, [outro.id], id, payload.nome);
        marcarExcluido(db, 'clientes', outro.id);
        db.clientes = db.clientes.filter(function (c) { return String(c.id) !== String(outro.id); });
        msg = 'Cadastros iguais foram juntos em um só.';
    } else if (id) {
        var i = db.clientes.findIndex(function (c) { return c.id === id; });
        if (i >= 0) db.clientes[i] = Object.assign({}, db.clientes[i], payload);
        else db.clientes.push(payload);
        msg = 'Cliente atualizado.';
    } else {
        payload.criadoEm = new Date().toISOString();
        db.clientes.push(payload);
        msg = 'Cliente cadastrado.';
    }
    limparExcluido(db, 'clientes', payload.id);
    unirClientesDuplicadosNoDb(db);
    salvar(db);
    limparFormCliente();
    toast(msg);
    renderClientes();
    preencherSelectsCliente(db);
    atualizarKPIs(db);
});

function limparFormCliente() {
    document.getElementById('formCliente').reset();
    document.getElementById('cliId').value = '';
    document.getElementById('tituloFormCliente').textContent = 'Cadastro de Cliente';
    document.getElementById('btnCancelarCli').style.display = 'none';
}

document.getElementById('btnCancelarCli').addEventListener('click', limparFormCliente);

function editarCliente(id) {
    var db = carregar();
    var c = db.clientes.find(function (x) { return x.id === id; });
    if (!c) return;
    document.getElementById('cliId').value = c.id;
    document.getElementById('cliNome').value = c.nome || '';
    document.getElementById('cliApelido').value = apelidoCliente(c);
    document.getElementById('cliCpf').value = c.cpf || '';
    document.getElementById('cliCnpj').value = c.cnpj || '';
    document.getElementById('cliTel').value = c.telefone || '';
    document.getElementById('cliEmail').value = c.email || '';
    document.getElementById('cliCidade').value = c.cidade || '';
    document.getElementById('cliCep').value = c.cep || '';
    document.getElementById('cliEndereco').value = c.endereco || '';
    document.getElementById('cliNumero').value = c.numero || '';
    document.getElementById('tituloFormCliente').textContent = 'Editar Cliente';
    document.getElementById('btnCancelarCli').style.display = '';
    abrirPainel('painelClientes');
}

function excluirCliente(id) {
    if (!confirm('Excluir este cliente do banco HM?')) return;
    var db = carregar();
    marcarExcluido(db, 'clientes', id);
    db.clientes = db.clientes.filter(function (c) { return c.id !== id; });
    salvar(db);
    toast('Cliente excluído.');
    renderTudo();
}

function renderClientes() {
    var db = garantirClientesUnicos();
    var q = (document.getElementById('buscaCliente').value || '').toLowerCase().trim();
    var lista = db.clientes.filter(function (c) {
        if (!q) return true;
        return [c.nome, apelidoCliente(c), c.cpf, c.cnpj, c.telefone, c.cidade]
            .map(function (x) { return nomeClienteChave(x); })
            .join(' ')
            .indexOf(nomeClienteChave(q)) > -1;
    }).sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); });

    var tb = document.getElementById('tabelaClientes');
    var vazio = document.getElementById('listaClientesVazia');
    tb.innerHTML = '';
    if (!lista.length) {
        vazio.style.display = '';
        return;
    }
    vazio.style.display = 'none';
    lista.forEach(function (c) {
        var tr = document.createElement('tr');
        tr.innerHTML =
            '<td class="cli-nome-perfil" data-perfil="' + esc(c.id) + '" style="color:#fff;font-weight:800">' + esc(rotuloNomeCliente(c)) + '</td>' +
            '<td style="color:#fff;font-weight:600">' + esc(docCliente(c)) + '</td>' +
            '<td style="color:#fff;font-weight:600">' + esc(c.telefone || '—') + '</td>' +
            '<td style="color:#fff;font-weight:600">' + esc(c.cidade || '—') + '</td>' +
            '<td class="actions">' +
            '<button type="button" class="btn btn-ver" data-perfil="' + esc(c.id) + '">Ver</button>' +
            '<button type="button" class="btn btn-secondary" data-ed="' + c.id + '">Editar</button>' +
            '<button type="button" class="btn btn-primary" data-at="' + c.id + '">Atendimento</button>' +
            '<button type="button" class="btn btn-danger" data-ex="' + c.id + '">Excluir</button>' +
            '</td>';
        tb.appendChild(tr);
    });
    tb.querySelectorAll('[data-perfil]').forEach(function (b) {
        b.addEventListener('click', function () {
            if (typeof abrirPerfilCliente === 'function') abrirPerfilCliente(b.getAttribute('data-perfil'));
        });
    });
    tb.querySelectorAll('[data-ed]').forEach(function (b) {
        b.addEventListener('click', function () { editarCliente(b.getAttribute('data-ed')); });
    });
    tb.querySelectorAll('[data-ex]').forEach(function (b) {
        b.addEventListener('click', function () { excluirCliente(b.getAttribute('data-ex')); });
    });
    tb.querySelectorAll('[data-at]').forEach(function (b) {
        b.addEventListener('click', function () {
            var db2 = carregar();
            var cid = b.getAttribute('data-at');
            var c = db2.clientes.find(function (x) { return String(x.id) === String(cid); });
            abrirPainel('painelVeiculo');
            document.getElementById('atClienteId').value = cid;
            document.getElementById('atClienteBusca').value = c ? c.nome : '';
            if (typeof selecionarClienteAtendimento === 'function' && c) selecionarClienteAtendimento(c);
            else atualizarStatusClienteAt();
        });
    });
}

document.getElementById('buscaCliente').addEventListener('input', renderClientes);

/* os: ver js/os.js (placa/fotos) */

function slugPasta(nome) {
    return String(nome || 'cliente')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_|_$/g, '')
        .slice(0, 60) || 'cliente';
}

function dataUrlParaBlob(dataUrl) {
    var parts = String(dataUrl).split(',');
    var mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/jpeg';
    var bin = atob(parts[1] || '');
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
}

function abrirDbPasta() {
    return new Promise(function (resolve, reject) {
        var req = indexedDB.open(PASTA_IDB, 1);
        req.onupgradeneeded = function () { req.result.createObjectStore('handles'); };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
    });
}

async function salvarHandlePastaRaiz(handle) {
    var dbp = await abrirDbPasta();
    return new Promise(function (resolve, reject) {
        var tx = dbp.transaction('handles', 'readwrite');
        tx.objectStore('handles').put(handle, 'root');
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error); };
    });
}

async function carregarHandlePastaRaiz() {
    try {
        var dbp = await abrirDbPasta();
        return await new Promise(function (resolve, reject) {
            var tx = dbp.transaction('handles', 'readonly');
            var req = tx.objectStore('handles').get('root');
            req.onsuccess = function () { resolve(req.result || null); };
            req.onerror = function () { reject(req.error); };
        });
    } catch (e) {
        return null;
    }
}

async function solicitarPermissaoPasta(handle) {
    if (!handle) return false;
    var perm = await handle.queryPermission({ mode: 'readwrite' });
    if (perm !== 'granted') perm = await handle.requestPermission({ mode: 'readwrite' });
    return perm === 'granted';
}

async function atualizarStatusPastaUI() {
    var el = document.getElementById('pastaStatusTexto');
    if (!el) return;
    if (!('showDirectoryPicker' in window)) {
        el.className = 'config-status aviso';
        el.innerHTML = '<strong>Pasta PC:</strong> disponível só no Chrome/Edge no computador. No celular use a sincronização da nuvem.';
        return;
    }
    var handle = await carregarHandlePastaRaiz();
    if (handle) {
        el.className = 'config-status';
        el.innerHTML = '<strong>Pasta PC:</strong> ' + esc(handle.name) + ' — ao salvar a OS, cria a subpasta do cliente e grava as fotos.';
    } else {
        el.className = 'config-status aviso';
        el.innerHTML = '<strong>Pasta PC:</strong> clique em "Escolher pasta no PC" (só na 1ª vez).';
    }
}

async function configurarPastaRaiz() {
    if (!('showDirectoryPicker' in window)) {
        toast('Para salvar na pasta do PC, use Chrome ou Edge no computador.');
        return;
    }
    try {
        var handle = await window.showDirectoryPicker({ mode: 'readwrite' });
        await salvarHandlePastaRaiz(handle);
        await atualizarStatusPastaUI();
        toast('Pasta configurada: ' + handle.name);
    } catch (err) {
        if (err && err.name !== 'AbortError') toast('Não foi possível configurar a pasta.');
    }
}

async function salvarAtendimentoNaPastaPC(atendimento, clienteNome) {
    var root = await carregarHandlePastaRaiz();
    if (!root) return { ok: false, motivo: 'pasta não configurada' };
    /* Não pede permissão aqui: o popup do Chrome trava o "Salvar atendimento". */
    var perm = 'denied';
    try {
        perm = await root.queryPermission({ mode: 'readwrite' });
    } catch (ePerm) {
        return { ok: false, motivo: 'sem permissão na pasta' };
    }
    if (perm !== 'granted') return { ok: false, motivo: 'sem permissão na pasta' };
    var pastaCliente = await root.getDirectoryHandle(slugPasta(clienteNome), { create: true });
    var base = slugPasta((atendimento.placa || 'placa') + '_' + String(atendimento.id || '').slice(-6));
    var copia = JSON.parse(JSON.stringify(atendimento));
    var fotos = copia.fotos || [];
    for (var i = 0; i < fotos.length; i++) {
        var f = fotos[i];
        var src = f.data || f.url;
        if (!src) continue;
        var nomeFoto = base + '_foto_' + (i + 1) + '.jpg';
        try {
            var blob = src.indexOf('data:') === 0 ? dataUrlParaBlob(src) : await (await fetch(src)).blob();
            var fh = await pastaCliente.getFileHandle(nomeFoto, { create: true });
            var w = await fh.createWritable();
            await w.write(blob);
            await w.close();
            f.arquivo = nomeFoto;
            delete f.data;
        } catch (e) { /* segue */ }
    }
    var fhJson = await pastaCliente.getFileHandle(base + '.json', { create: true });
    var wj = await fhJson.createWritable();
    await wj.write(JSON.stringify(copia, null, 2));
    await wj.close();
    return { ok: true, pasta: root.name + '/' + slugPasta(clienteNome) };
}

/* nuvem: ver js/nuvem.js */

document.getElementById('btnConfigPasta').addEventListener('click', configurarPastaRaiz);
document.getElementById('btnAtualizarPasta').addEventListener('click', atualizarStatusPastaUI);

/* auth: ver js/auth.js */

/* os: ver js/os.js (itens/salvar/editar) */

/* ---------- Nota / PDF / Assinatura (base do relatório de veículos) ---------- */
function carregarAssinaturas() {
    try {
        return JSON.parse(localStorage.getItem(ASSIN_KEY) || '{}') || {};
    } catch (e) { return {}; }
}

function salvarAssinaturas(mapa) {
    localStorage.setItem(ASSIN_KEY, JSON.stringify(mapa));
}

function sincronizarAssinaturasNoDb() {
    var mapa = carregarAssinaturas();
    var db = carregar();
    var mudou = false;
    db.atendimentos.forEach(function (a) {
        if (!a.tokenAssinatura) return;
        var pack = mapa[a.tokenAssinatura];
        if (!pack || !pack.assinaturaCliente) return;
        if (a.assinaturaCliente !== pack.assinaturaCliente) {
            a.assinaturaCliente = pack.assinaturaCliente;
            a.assinadoEm = pack.assinadoEm || null;
            mudou = true;
        }
    });
    if (mudou) salvar(db);
    return mudou;
}

async function sincronizarAssinaturasDaNuvem(opts) {
    opts = opts || {};
    /* Leitura pública da coleção de assinaturas (não depende de login admin) */
    var temNuvem = !!(typeof carregarConfigNuvem === 'function' && carregarConfigNuvem());
    if (!temNuvem) return false;
    var db = carregar();
    var mapa = carregarAssinaturas();
    var mudou = false;
    var pendentes = (db.atendimentos || []).filter(function (a) {
        if (!a || !a.tokenAssinatura || a.assinaturaCliente) return false;
        if (opts.token && String(a.tokenAssinatura) !== String(opts.token)) return false;
        if (opts.atendimentoId && String(a.id) !== String(opts.atendimentoId)) return false;
        return true;
    });
    /* Token isolado (abrir nota) — busca mesmo se o atendimento ainda não listou o token */
    if (opts.token && !pendentes.some(function (a) { return String(a.tokenAssinatura) === String(opts.token); })) {
        var packAvulso = await puxarAssinaturaNuvem(opts.token);
        if (packAvulso && packAvulso.assinaturaCliente) {
            mapa[opts.token] = Object.assign({}, mapa[opts.token] || {}, packAvulso);
            salvarAssinaturas(mapa);
            var alvo = (db.atendimentos || []).find(function (a) {
                return a && (String(a.tokenAssinatura) === String(opts.token) ||
                    (packAvulso.atendimentoId && String(a.id) === String(packAvulso.atendimentoId)));
            });
            if (alvo) {
                alvo.tokenAssinatura = opts.token;
                alvo.assinaturaCliente = packAvulso.assinaturaCliente;
                alvo.assinadoEm = packAvulso.assinadoEm || null;
                salvar(db);
                return true;
            }
            mudou = true;
        }
    }
    for (var i = 0; i < pendentes.length; i++) {
        var a = pendentes[i];
        var pack = await puxarAssinaturaNuvem(a.tokenAssinatura);
        if (!pack || !pack.assinaturaCliente) continue;
        mapa[a.tokenAssinatura] = Object.assign({}, mapa[a.tokenAssinatura] || {}, pack);
        a.assinaturaCliente = pack.assinaturaCliente;
        a.assinadoEm = pack.assinadoEm || null;
        mudou = true;
    }
    if (mudou) {
        salvarAssinaturas(mapa);
        salvar(db);
    }
    return mudou;
}

async function sincronizarAssinaturaDoAtendimento(id) {
    if (!id) return false;
    sincronizarAssinaturasNoDb();
    var db = carregar();
    var a = (db.atendimentos || []).find(function (x) { return x && String(x.id) === String(id); });
    if (!a) return false;
    if (a.assinaturaCliente) return true;

    var mudou = false;
    if (a.tokenAssinatura) {
        mudou = await sincronizarAssinaturasDaNuvem({ token: a.tokenAssinatura, atendimentoId: a.id });
    }
    db = carregar();
    a = (db.atendimentos || []).find(function (x) { return x && String(x.id) === String(id); }) || a;
    if (a.assinaturaCliente) {
        try { await espelharAssinaturaNaOsNuvem(a); } catch (eEspTok) { /* ok */ }
        return true;
    }

    /* Fallback: busca na nuvem pelo id da OS (token antigo / reenviado) */
    try {
        var packId = await puxarAssinaturaNuvemPorAtendimentoId(id);
        if (packId && packId.assinaturaCliente) {
            var mapa = carregarAssinaturas();
            var tok = packId.token || a.tokenAssinatura || ('joninha_os_' + id);
            mapa[tok] = Object.assign({}, mapa[tok] || {}, packId, { token: tok, atendimentoId: id });
            salvarAssinaturas(mapa);
            a.tokenAssinatura = tok;
            a.assinaturaCliente = packId.assinaturaCliente;
            a.assinadoEm = packId.assinadoEm || null;
            salvar(db);
            try { await espelharAssinaturaNaOsNuvem(a); } catch (eEsp) { /* ok */ }
            return true;
        }
    } catch (eId) { /* ok */ }
    if (a.assinaturaCliente) {
        try { await espelharAssinaturaNaOsNuvem(a); } catch (eEsp2) { /* ok */ }
        return true;
    }
    return !!mudou;
}

async function espelharAssinaturaNaOsNuvem(a) {
    if (!a || !a.id || !a.assinaturaCliente) return;
    try {
        var okAuth = (typeof usuarioNuvemLogado === 'function' && usuarioNuvemLogado()) ||
            (typeof garantirSessaoNuvemQualquer === 'function' && await garantirSessaoNuvemQualquer());
        if (!okAuth) return;
        var sessao = await obterSessaoFirebase();
        if (!sessao || !sessao.fsMod) return;
        await sessao.fsMod.setDoc(
            sessao.fsMod.doc(sessao.dbFs, 'joninha_suspensoes_atendimentos', a.id),
            {
                tokenAssinatura: a.tokenAssinatura || null,
                assinaturaCliente: a.assinaturaCliente,
                assinadoEm: a.assinadoEm || null
            },
            { merge: true }
        );
    } catch (eEsp) { /* ok */ }
}

async function sincronizarAssinaturaDaVenda(id) {
    if (!id) return false;
    var db = carregar();
    var o = (db.orcamentos || []).find(function (x) { return x && String(x.id) === String(id); });
    if (!o) return false;
    if (o.assinaturaCliente) return true;
    var pack = null;
    if (o.tokenAssinatura) {
        try { pack = await puxarAssinaturaNuvem(o.tokenAssinatura); } catch (eTok) { pack = null; }
    }
    if (!(pack && pack.assinaturaCliente)) {
        try { pack = await puxarAssinaturaNuvemPorCampo('vendaId', id); } catch (eVd) { pack = null; }
    }
    if (!(pack && pack.assinaturaCliente)) return false;
    var tok = pack.token || o.tokenAssinatura;
    if (tok) {
        var mapa = carregarAssinaturas();
        mapa[tok] = Object.assign({}, mapa[tok] || {}, pack, { token: tok, vendaId: id });
        salvarAssinaturas(mapa);
        o.tokenAssinatura = tok;
    }
    o.assinaturaCliente = pack.assinaturaCliente;
    o.assinadoEm = pack.assinadoEm || null;
    salvar(db);
    return true;
}

function gerarTokenAssinatura() {
    return 'joninha_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
}

function urlBasePasta() {
    return (location.href || '').split('#')[0].split('?')[0].replace(/[^/\\]+$/, '');
}

function urlLinkAssinatura(token) {
    return urlBasePasta() + 'assinar-joninha.html?t=' + encodeURIComponent(token);
}

async function enviarPackAssinaturaNuvem(pack) {
    if (!pack || !pack.token) return { ok: false };
    var col = (typeof COL_ASSINATURAS_NUVEM !== 'undefined') ? COL_ASSINATURAS_NUVEM : 'joninha_assinaturas';
    try {
        var okAuthEnvio = (typeof usuarioNuvemLogado === 'function' && usuarioNuvemLogado()) &&
            !(typeof usuarioNuvemEhAnonimo === 'function' && usuarioNuvemEhAnonimo());
        if (!okAuthEnvio) return { ok: false, motivo: 'sem sessão da equipe' };
        var sessao = await obterSessaoFirebase();
        var fsMod = sessao.fsMod;
        var dbFs = sessao.dbFs;
        var payload = (typeof packAssinaturaLeveParaNuvem === 'function')
            ? packAssinaturaLeveParaNuvem(pack)
            : Object.assign({}, pack);
        if (!payload.assinaturaCliente) {
            var existente = await puxarAssinaturaNuvem(pack.token);
            if (existente && existente.assinaturaCliente) {
                payload.assinaturaCliente = existente.assinaturaCliente;
                payload.assinadoEm = existente.assinadoEm || payload.assinadoEm || null;
            } else {
                delete payload.assinaturaCliente;
                delete payload.assinadoEm;
            }
        }
        await fsMod.setDoc(fsMod.doc(dbFs, col, pack.token), payload, { merge: true });
        var fotosSrc = (pack.documento && pack.documento.fotos) || [];
        if (fotosSrc.length && pack.atendimentoId && typeof hidratarFotosDaNuvem === 'function') {
            var falta = fotosSrc.some(function (x) { return x && !x.data && !x.url; });
            if (falta) {
                try {
                    var aHid = { id: pack.atendimentoId, fotos: fotosSrc };
                    await hidratarFotosDaNuvem(aHid);
                    fotosSrc = aHid.fotos || fotosSrc;
                    if (payload.documento) payload.documento.fotos = fotosSrc.map(function (f, i) {
                        return { id: (f && f.id) || ('f' + i) };
                    });
                    await fsMod.setDoc(fsMod.doc(dbFs, col, pack.token), payload, { merge: true });
                } catch (eHid) { /* segue com o que tiver */ }
            }
        }
        for (var fi = 0; fi < fotosSrc.length; fi++) {
            var f = fotosSrc[fi];
            if (!f) continue;
            if (!f.id) f.id = 'f' + fi;
            if (!(f.data || f.url)) continue;
            var dataFoto = f.data;
            if (dataFoto && typeof garantirFotoComprimida === 'function') {
                try { dataFoto = await garantirFotoComprimida(dataFoto); } catch (eC) { /* usa original */ }
            }
            try {
                await fsMod.setDoc(fsMod.doc(dbFs, col, pack.token + '_foto_' + String(f.id).replace(/[\/.#\[\]]/g, '_')), {
                    token: pack.token,
                    fotoId: f.id,
                    data: dataFoto || null,
                    url: f.url || null,
                    atualizadoEm: new Date().toISOString()
                });
            } catch (eFoto) {
                console.warn('foto assinatura', eFoto);
            }
        }
        return { ok: true, pack: payload };
    } catch (e) {
        return { ok: false, motivo: (e && (e.message || e.code)) || 'falha' };
    }
}

async function puxarAssinaturaNuvem(token) {
    if (!token) return null;
    var col = (typeof COL_ASSINATURAS_NUVEM !== 'undefined') ? COL_ASSINATURAS_NUVEM : 'joninha_assinaturas';
    try {
        var sessao = typeof obterFirestoreAssinaturasPublico === 'function'
            ? await obterFirestoreAssinaturasPublico()
            : null;
        if (sessao) {
            var snap = await sessao.fsMod.getDoc(sessao.fsMod.doc(sessao.dbFs, col, token));
            if (snap.exists()) return snap.data() || null;
        }
    } catch (ePub) { /* tenta auth */ }
    try {
        var okAuth = (typeof usuarioNuvemLogado === 'function' && usuarioNuvemLogado()) ||
            (typeof garantirSessaoNuvemQualquer === 'function' && await garantirSessaoNuvemQualquer());
        if (!okAuth) return null;
        var sessaoAuth = await obterSessaoFirebase();
        var snap2 = await sessaoAuth.fsMod.getDoc(sessaoAuth.fsMod.doc(sessaoAuth.dbFs, col, token));
        if (!snap2.exists()) return null;
        return snap2.data() || null;
    } catch (e) {
        return null;
    }
}

async function puxarAssinaturaNuvemPorCampo(campo, valor) {
    if (!campo || valor == null || valor === '') return null;
    var col = (typeof COL_ASSINATURAS_NUVEM !== 'undefined') ? COL_ASSINATURAS_NUVEM : 'joninha_assinaturas';
    try {
        var logadoLista = (typeof usuarioNuvemLogado === 'function' && usuarioNuvemLogado()) &&
            !(typeof usuarioNuvemEhAnonimo === 'function' && usuarioNuvemEhAnonimo());
        if (!logadoLista) return null;
        var sessao = await obterSessaoFirebase();
        if (!sessao) return null;
        var q = sessao.fsMod.query(
            sessao.fsMod.collection(sessao.dbFs, col),
            sessao.fsMod.where(campo, '==', String(valor)),
            sessao.fsMod.limit(8)
        );
        var snap = await sessao.fsMod.getDocs(q);
        var melhor = null;
        snap.forEach(function (docSnap) {
            var d = docSnap.data() || {};
            if (!d.assinaturaCliente) return;
            d.token = d.token || docSnap.id;
            if (!melhor) melhor = d;
            else if (String(d.assinadoEm || '') > String(melhor.assinadoEm || '')) melhor = d;
        });
        return melhor;
    } catch (e) {
        console.warn('puxarAssinaturaNuvemPorCampo:', campo, e);
        return null;
    }
}

async function puxarAssinaturaNuvemPorAtendimentoId(atendimentoId) {
    return puxarAssinaturaNuvemPorCampo('atendimentoId', atendimentoId);
}

function badgeAssinatura(a) {
    if (a.assinaturaCliente) return '<span class="badge-assinado">Assinado</span>';
    if (a.tokenAssinatura) return '<span class="badge-pendente">Aguardando assinatura</span>';
    return '';
}

var CAMPOS_CLIENTE_KEY = 'joninha_campos_cliente_v1';
var _camposClienteResolve = null;
var _camposClienteAtual = null;
var _htmlClientePronto = false;

function visClientePadrao() {
    return { pecas: true, mao: true, total: true, custo: false, ganho: false };
}

function visClienteDe(v) {
    var d = visClientePadrao();
    if (!v || typeof v !== 'object') return d;
    return {
        pecas: v.pecas !== false && v.pecas !== 0,
        mao: v.mao !== false && v.mao !== 0,
        total: v.total !== false && v.total !== 0,
        custo: !!v.custo,
        ganho: !!v.ganho
    };
}

function carregarVisClienteSalvo() {
    try {
        return visClienteDe(JSON.parse(localStorage.getItem(CAMPOS_CLIENTE_KEY) || 'null'));
    } catch (e) {
        return visClientePadrao();
    }
}

function salvarVisCliente(vis) {
    vis = visClienteDe(vis);
    try { localStorage.setItem(CAMPOS_CLIENTE_KEY, JSON.stringify(vis)); } catch (e) { /* ok */ }
    _camposClienteAtual = vis;
    return vis;
}

function lerVisClienteDoModal() {
    return {
        pecas: !!(document.getElementById('chkCliPecas') && document.getElementById('chkCliPecas').checked),
        mao: !!(document.getElementById('chkCliMao') && document.getElementById('chkCliMao').checked),
        total: !!(document.getElementById('chkCliTotal') && document.getElementById('chkCliTotal').checked),
        custo: !!(document.getElementById('chkCliCusto') && document.getElementById('chkCliCusto').checked),
        ganho: !!(document.getElementById('chkCliGanho') && document.getElementById('chkCliGanho').checked)
    };
}

function aplicarVisClienteNoModal(vis) {
    vis = visClienteDe(vis);
    var map = {
        chkCliPecas: vis.pecas,
        chkCliMao: vis.mao,
        chkCliTotal: vis.total,
        chkCliCusto: vis.custo,
        chkCliGanho: vis.ganho
    };
    Object.keys(map).forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.checked = !!map[id];
    });
}

function perguntarCamposCliente() {
    return new Promise(function (resolve) {
        var modal = document.getElementById('modalCamposCliente');
        if (!modal) {
            resolve(visClientePadrao());
            return;
        }
        aplicarVisClienteNoModal(carregarVisClienteSalvo());
        _camposClienteResolve = resolve;
        modal.classList.add('aberto');
    });
}

function fecharModalCamposCliente(vis) {
    var modal = document.getElementById('modalCamposCliente');
    if (modal) modal.classList.remove('aberto');
    var r = _camposClienteResolve;
    _camposClienteResolve = null;
    if (!r) return;
    if (!vis) {
        r(null);
        return;
    }
    r(salvarVisCliente(vis));
}

function htmlItensNota(itens, vis) {
    vis = visClienteDe(vis);
    var lista = itens || [];
    var tot = (typeof totaisItens === 'function')
        ? totaisItens(lista)
        : { pecas: 0, mao: 0, custoPecas: 0, ganhoPecas: 0, total: 0 };
    var showValor = vis.pecas || vis.mao;
    var colunas = '<th>Tipo</th><th>Descrição</th>';
    if (showValor) colunas += '<th style="text-align:right">Valor</th>';
    if (vis.custo) colunas += '<th style="text-align:right">Custo</th>';
    if (vis.ganho) colunas += '<th style="text-align:right">Ganho</th>';
    var rows = '';
    if (lista.length) {
        rows = lista.map(function (it) {
            var ehMao = (it.tipo === 'mao');
            var tipo = ehMao ? 'Mão de obra' : 'Peça';
            var descLinha = typeof rotuloLinhaPeca === 'function' ? rotuloLinhaPeca(it) : (it.desc || '');
            var tds = '<td>' + esc(tipo) + '</td><td>' + esc(descLinha) + '</td>';
            if (showValor) {
                var mostra = ehMao ? vis.mao : vis.pecas;
                tds += '<td style="text-align:right">' + (mostra ? moeda(it.valor) : '—') + '</td>';
            }
            if (vis.custo) {
                tds += '<td style="text-align:right">' + (ehMao ? '—' : moeda(it.custo)) + '</td>';
            }
            if (vis.ganho) {
                var g = typeof ganhoItem === 'function' ? ganhoItem(it) : Math.max(0, (Number(it.valor) || 0) - (Number(it.custo) || 0));
                tds += '<td style="text-align:right">' + (ehMao ? '—' : moeda(g)) + '</td>';
            }
            return '<tr>' + tds + '</tr>';
        }).join('');
    } else {
        var span = 2 + (showValor ? 1 : 0) + (vis.custo ? 1 : 0) + (vis.ganho ? 1 : 0);
        rows = '<tr><td colspan="' + span + '" style="color:#000;font-size:0.85rem;">Sem itens lançados.</td></tr>';
    }
    var foot = [];
    if (vis.custo) foot.push('Custo de peças: <strong>' + moeda(tot.custoPecas) + '</strong>');
    if (vis.ganho) foot.push('Ganhos por peça: <strong>' + moeda(tot.ganhoPecas) + '</strong>');
    var html = '<table class="nota-itens compacta"><thead><tr>' + colunas + '</tr></thead><tbody>' + rows + '</tbody></table>';
    if (foot.length) html += '<div class="nota-subtotais compacto">' + foot.join(' · ') + '</div>';
    if (vis.total) html += '<div class="nota-total compacto">Total: ' + moeda(tot.total) + '</div>';
    return html;
}

function htmlPagamentoOs(a, vis) {
    if (!a) return '';
    vis = visClienteDe(vis);
    if (!vis.total) return '';
    var descR = Number(a.descontoReais) || 0;
    var descP = Number(a.descontoPerc) || 0;
    var recs = (a.recebimentos || []).slice();
    var recebido = Number(a.valorRecebido) || recs.reduce(function (s, r) { return s + (Number(r.valor) || 0); }, 0);
    var bruto = 0;
    if (typeof totaisItens === 'function' && a.itens && a.itens.length) {
        var tIt = totaisItens(a.itens);
        bruto = Number(tIt && tIt.total) || 0;
    }
    if (!(bruto > 0) && typeof brutoOrcamentoOs === 'function') bruto = brutoOrcamentoOs(a);
    if (!(bruto > 0)) bruto = Number(a.total) || 0;
    var totalDoc = (typeof totalAposDescontoOs === 'function')
        ? totalAposDescontoOs(bruto, descR, descP)
        : Math.max(0, bruto - descR);
    if (!(totalDoc > 0) && Number(a.total) > 0) totalDoc = Number(a.total) || 0;
    var abertoCalc = Math.max(0, +(totalDoc - recebido).toFixed(2));
    var aberto = a.saldoAberto != null ? Number(a.saldoAberto) : abertoCalc;
    if (aberto > totalDoc + 0.009) aberto = abertoCalc;
    var st = String(a.statusPagamento || '').toUpperCase();
    if (!(descR > 0) && !(descP > 0) && !recs.length && !(recebido > 0) && !st) return '';
    var html = '<div class="nota-subtotais compacto" style="margin-top:10px">';
    if (descR > 0) html += '<div>Desconto R$: <strong>− ' + moeda(descR) + '</strong></div>';
    if (descP > 0) html += '<div>Desconto ' + esc(String(descP)) + '%: <strong>aplicado</strong></div>';
    html += '<div>Total a receber: <strong>' + moeda(totalDoc) + '</strong></div>';
    if (recs.length) {
        html += '<div style="margin-top:6px"><b>Como recebeu</b></div>';
        recs.forEach(function (r) {
            html += '<div>' + esc(r.forma || '—') + ': <strong>' + moeda(r.valor) + '</strong></div>';
        });
    }
    if (recebido > 0) html += '<div>Total recebido: <strong>' + moeda(recebido) + '</strong></div>';
    if (aberto > 0.009) html += '<div>Em aberto: <strong>' + moeda(aberto) + '</strong></div>';
    if (st) html += '<div>Status: <strong>' + esc(st) + (a.formaPagamento ? ' · ' + esc(a.formaPagamento) : '') + '</strong></div>';
    html += '</div>';
    return html;
}

function htmlBlocoChecklistNota(mapa) {
    if (!mapa) return '';
    var linhas = [];
    Object.keys(CHECKLIST_LABELS).forEach(function (k) {
        if (mapa[k]) linhas.push('<li>☑ ' + esc(CHECKLIST_LABELS[k]) + '</li>');
    });
    if (!linhas.length) return '';
    return '<div class="nota-bloco compacto"><div class="tit vermelho">Checklist de chegada</div>' +
        '<ul style="margin:0;padding-left:18px;font-size:0.92rem;line-height:1.45">' + linhas.join('') + '</ul></div>';
}

function textoChecklistLinhas(mapa) {
    var linhas = [];
    Object.keys(CHECKLIST_LABELS).forEach(function (k) {
        if (mapa && mapa[k]) linhas.push('☑ ' + CHECKLIST_LABELS[k]);
    });
    return linhas;
}

function dadosAssinaturaCliente(reg) {
    if (!reg) return { img: '', em: null };
    var img = reg.assinaturaCliente || '';
    var em = reg.assinadoEm || null;
    if (!img && reg.tokenAssinatura && typeof carregarAssinaturas === 'function') {
        try {
            var pack = carregarAssinaturas()[reg.tokenAssinatura];
            if (pack && pack.assinaturaCliente) {
                img = pack.assinaturaCliente;
                em = pack.assinadoEm || em;
            }
        } catch (ePack) { /* ok */ }
    }
    return { img: img, em: em };
}

function htmlBlocoAssinaturasNota(reg) {
    var info = dadosAssinaturaCliente(reg);
    var sigEspaco = info.img ? '<img src="' + info.img + '" alt="Assinatura">' : '';
    var sigBase = 'Assinatura do Cliente';
    if (info.img) {
        sigBase = 'Assinado em ' + esc(fmtData(info.em) + (info.em && String(info.em).length > 10 ? ' ' + String(info.em).slice(11, 16) : ''));
    }
    return '<div class="nota-sigs compacto">' +
        '<div class="nota-sig"><div class="nota-sig-espaco"></div><div class="nota-sig-base">Assinatura do Responsável</div></div>' +
        '<div class="nota-sig"><div class="nota-sig-espaco">' + sigEspaco + '</div><div class="nota-sig-base">' + sigBase + '</div></div>' +
        '</div>';
}

function htmlNotaEspelho(db, a, opts) {
    opts = opts || {};
    var incluirFotos = !!opts.incluirFotos;
    var vis = visClienteDe(opts.vis);
    var tituloDoc = opts.tituloDoc || 'ESPELHO DE ATENDIMENTO';
    var emp = getEmpresa(db);
    var cad = dadosClienteDoAtendimento(db, a);
    var nome = cad.nome || nomeAtendimento(db, a);
    var endCli = [cad.endereco, cad.numero].filter(Boolean).join(', ');
    var blocoFotos = '';
    if (incluirFotos && a.fotos && a.fotos.length) {
        blocoFotos =
            '<div class="nota-bloco compacto"><div class="tit azul">Fotos do veículo</div><div class="nota-fotos">' +
            a.fotos.map(function (f) {
                var s = f.url || f.data;
                return s ? '<img src="' + s + '" alt="Foto">' : '';
            }).join('') +
            '</div></div>';
    }
    var blocoChecklist = htmlBlocoChecklistNota(a.checklist);
    return '<div class="nota-espelho" id="notaEspelhoHtml">' +
        htmlCabecalhoNotaEmpresa(emp,
            '<div class="nota-sub nota-titulo-espelho">' + esc(tituloDoc) + '</div>' +
            '<div class="nota-sub nota-registro">Registro ' + esc(fmtData(a.entrada || a.criadoEm)) +
            (a.id ? ' · ID ' + esc(String(a.id).slice(-6)) : '') + '</div>'
        ) +
        '<div class="nota-bloco compacto"><div class="tit azul">Cliente</div><div class="nota-grid nota-grid-compacta">' +
        '<div class="nota-campo full"><span class="nota-label">Cliente</span><span class="nota-valor">' + esc(nome) + (cad.avulso || a.clienteAvulso ? ' (avulso)' : '') + '</span></div>' +
        (cad.cpf ? '<div class="nota-campo"><span class="nota-label">CPF</span><span class="nota-valor">' + esc(cad.cpf) + '</span></div>' : '') +
        (cad.cnpj ? '<div class="nota-campo"><span class="nota-label">CNPJ</span><span class="nota-valor">' + esc(cad.cnpj) + '</span></div>' : '') +
        (cad.telefone ? '<div class="nota-campo"><span class="nota-label">Telefone</span><span class="nota-valor">' + esc(cad.telefone) + '</span></div>' : '') +
        (cad.email ? '<div class="nota-campo full"><span class="nota-label">E-mail</span><span class="nota-valor">' + esc(cad.email) + '</span></div>' : '') +
        (endCli ? '<div class="nota-campo full"><span class="nota-label">Endereço</span><span class="nota-valor">' + esc(endCli) + (cad.cidade ? ' — ' + esc(cad.cidade) : '') + '</span></div>' : '') +
        '</div></div>' +
        '<div class="nota-bloco compacto"><div class="tit vermelho">Veículo</div><div class="nota-grid nota-grid-compacta">' +
        '<div class="nota-campo"><span class="nota-label">Modelo</span><span class="nota-valor">' + esc(a.carro || '—') + '</span></div>' +
        '<div class="nota-campo"><span class="nota-label">Placa</span><span class="nota-valor" style="letter-spacing:2px;font-weight:700">' + esc((a.placa || '—').toUpperCase()) + '</span></div>' +
        '<div class="nota-campo"><span class="nota-label">Cidade / UF</span><span class="nota-valor">' + esc(a.cidadePlaca || '—') + '</span></div>' +
        '<div class="nota-campo"><span class="nota-label">Km</span><span class="nota-valor">' + esc(a.km ? a.km + ' Km' : '—') + '</span></div>' +
        '<div class="nota-campo"><span class="nota-label">Cor</span><span class="nota-valor">' + esc(a.cor || '—') + '</span></div>' +
        '<div class="nota-campo"><span class="nota-label">Ano fab.</span><span class="nota-valor">' + esc(a.anoFabricacao || '—') + '</span></div>' +
        '<div class="nota-campo"><span class="nota-label">Ano modelo</span><span class="nota-valor">' + esc(a.anoModelo || '—') + '</span></div>' +
        '<div class="nota-campo full"><span class="nota-label">Chassi</span><span class="nota-valor nota-chassi">' + esc((a.chassi || '—').toUpperCase()) + '</span></div>' +
        '</div></div>' +
        blocoChecklist +
        '<div class="nota-bloco compacto"><div class="tit escuro">Oficina, Chegada &amp; Serviços</div><div class="nota-grid nota-grid-compacta">' +
        '<div class="nota-campo"><span class="nota-label">Responsável</span><span class="nota-valor">' + esc(a.responsavel || '—') + '</span></div>' +
        '<div class="nota-campo"><span class="nota-label">Status</span><span class="nota-valor">' + esc(a.status || '—') +
        (a.status === 'Agendado' && a.agendadoPara ? ' · ' + esc(fmtData(a.agendadoPara)) : '') + '</span></div>' +
        '<div class="nota-campo"><span class="nota-label">Entrada</span><span class="nota-valor">' + esc(fmtData(a.entrada)) + '</span></div>' +
        '<div class="nota-campo"><span class="nota-label">Saída</span><span class="nota-valor">' + esc(fmtData(a.saida)) + '</span></div>' +
        (a.agendadoPara ? '<div class="nota-campo full"><span class="nota-label">Agendado para</span><span class="nota-valor">' + esc(fmtData(a.agendadoPara)) + '</span></div>' : '') +
        '<div class="nota-campo full"><span class="nota-label">Estado de chegada</span><span class="nota-valor">' + esc(a.estado || 'Sem observações.') + '</span></div>' +
        '<div class="nota-campo full"><span class="nota-label">Serviços</span><span class="nota-valor" style="color:#000;font-weight:800">' + esc(a.servicos || '—') + '</span></div>' +
        '</div></div>' +
        blocoFotos +
        '<div class="nota-bloco compacto"><div class="tit verde">Valores</div><div class="nota-valores-pad compacto">' + htmlItensNota(a.itens, vis) + htmlPagamentoOs(a, vis) + '</div></div>' +
        htmlBlocoAssinaturasNota(a) +
        '</div>';
}

function atendimentoTemFotos(a) {
    return !!(a && a.fotos && a.fotos.some(function (f) {
        return f && (f.data || f.url || f.id || f.arquivo);
    }));
}

function contarFotosVisiveis(a) {
    if (!a || !a.fotos) return 0;
    return a.fotos.filter(function (f) {
        return f && (f.data || f.url || f.id || f.arquivo);
    }).length;
}

var _fotosClienteResolve = null;
function perguntarEnviarComFotos(a, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
        var tem = atendimentoTemFotos(a);
        var n = contarFotosVisiveis(a);
        var btnCom = document.getElementById('btnFotosSim');
        var msg = document.getElementById('modalFotosClienteMsg');
        if (!tem && !opts.forcarPergunta) {
            resolve(false);
            return;
        }
        _fotosClienteResolve = resolve;
        /* Sempre mostra as duas opções */
        btnCom.style.display = '';
        btnCom.disabled = false;
        if (tem) {
            msg.textContent = 'Há ' + n + ' foto(s) na ficha (uso interno). Escolha como enviar a nota ao cliente:';
        } else {
            msg.textContent = 'Não há fotos neste atendimento ainda. Você pode enviar SEM FOTOS, ou editar a OS e anexar fotos antes.';
        }
        document.getElementById('modalFotosCliente').classList.add('aberto');
    });
}
function fecharModalFotosCliente(resposta) {
    document.getElementById('modalFotosCliente').classList.remove('aberto');
    var btnCom = document.getElementById('btnFotosSim');
    if (btnCom) { btnCom.style.display = ''; btnCom.disabled = false; }
    if (_fotosClienteResolve) {
        var r = _fotosClienteResolve;
        _fotosClienteResolve = null;
        r(resposta);
    }
}

document.getElementById('btnFotosSim').addEventListener('click', function () { fecharModalFotosCliente(true); });
document.getElementById('btnFotosNao').addEventListener('click', function () { fecharModalFotosCliente(false); });
document.getElementById('btnFotosCancelar').addEventListener('click', function () { fecharModalFotosCliente(null); });
document.getElementById('modalFotosCliente').addEventListener('click', function (e) {
    if (e.target.id === 'modalFotosCliente') fecharModalFotosCliente(null);
});
(function ligarModalCamposCliente() {
    var ok = document.getElementById('btnCamposCliOk');
    var can = document.getElementById('btnCamposCliCancelar');
    var modal = document.getElementById('modalCamposCliente');
    if (ok) ok.addEventListener('click', function () { fecharModalCamposCliente(lerVisClienteDoModal()); });
    if (can) can.addEventListener('click', function () { fecharModalCamposCliente(null); });
    if (modal) modal.addEventListener('click', function (e) {
        if (e.target.id === 'modalCamposCliente') fecharModalCamposCliente(null);
    });
})();

var _exportFotosCtx = null; /* { atendimento } ou { lista: fotosAtuais } */
function abrirModalExportFotos(ctx) {
    var fotos = (ctx && ctx.atendimento && ctx.atendimento.fotos) || (ctx && ctx.lista) || [];
    if (!fotos.length) { toast('Não há fotos para exportar.'); return; }
    _exportFotosCtx = ctx;
    document.getElementById('modalExportFotos').classList.add('aberto');
}
function fecharModalExportFotos() {
    document.getElementById('modalExportFotos').classList.remove('aberto');
    _exportFotosCtx = null;
}

function listaFotosExport() {
    if (!_exportFotosCtx) return [];
    if (_exportFotosCtx.atendimento) return _exportFotosCtx.atendimento.fotos || [];
    return _exportFotosCtx.lista || [];
}

function baixarDataUrl(dataUrl, nomeArquivo) {
    var a = document.createElement('a');
    a.href = dataUrl;
    a.download = nomeArquivo;
    document.body.appendChild(a);
    a.click();
    a.remove();
}

function dataUrlParaFormato(dataUrl, mime) {
    return new Promise(function (resolve, reject) {
        if (!dataUrl) { reject(new Error('sem imagem')); return; }
        if (mime === 'image/jpeg' && String(dataUrl).indexOf('data:image/jpeg') === 0) {
            resolve(dataUrl);
            return;
        }
        var img = new Image();
        img.onload = function () {
            var canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth || img.width;
            canvas.height = img.naturalHeight || img.height;
            var ctx = canvas.getContext('2d');
            if (mime === 'image/jpeg') {
                ctx.fillStyle = '#fff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
            ctx.drawImage(img, 0, 0);
            resolve(canvas.toDataURL(mime, mime === 'image/jpeg' ? 0.92 : undefined));
        };
        img.onerror = reject;
        img.src = dataUrl;
    });
}

async function exportarFotosFormato(formato) {
    var fotos = listaFotosExport().filter(function (f) { return f && (f.data || f.url); });
    if (!fotos.length) { toast('Não há fotos para exportar.'); return; }
    var baseNome = 'hm_fotos';
    if (_exportFotosCtx && _exportFotosCtx.atendimento) {
        var at = _exportFotosCtx.atendimento;
        baseNome = slugPasta((at.clienteNome || 'cliente') + '_' + (at.placa || 'placa') + '_' + String(at.id || '').slice(-6));
    } else if (_exportFotosCtx && _exportFotosCtx.lista) {
        var placaForm = (document.getElementById('atPlaca') && document.getElementById('atPlaca').value) || 'placa';
        var cliForm = (document.getElementById('atClienteBusca') && document.getElementById('atClienteBusca').value) || 'cliente';
        baseNome = slugPasta(cliForm + '_' + placaForm);
    }
    if (formato === 'pdf') {
        var html = '<div class="nota-espelho"><div class="nota-topo"><h1>Fotos do veículo (interno)</h1>' +
            '<div class="nota-sub">' + esc(baseNome) + ' · ' + fotos.length + ' foto(s)</div></div>' +
            '<div class="nota-fotos">' +
            fotos.map(function (f, i) {
                var s = f.data || f.url;
                return s ? '<div style="margin-bottom:12px;page-break-inside:avoid"><div class="nota-sub">Foto ' + (i + 1) + '</div><img src="' + s + '" style="max-width:100%;height:auto"></div>' : '';
            }).join('') +
            '</div></div>';
        fecharModalExportFotos();
        executarImpressaoHtml(html);
        return;
    }
    var mime = formato === 'png' ? 'image/png' : 'image/jpeg';
    var ext = formato === 'png' ? 'png' : 'jpg';
    for (var i = 0; i < fotos.length; i++) {
        try {
            var src = fotos[i].data || fotos[i].url;
            var out = await dataUrlParaFormato(src, mime);
            baixarDataUrl(out, baseNome + '_foto_' + (i + 1) + '.' + ext);
            await new Promise(function (r) { setTimeout(r, 350); });
        } catch (e) { /* segue */ }
    }
    fecharModalExportFotos();
    toast(fotos.length + ' arquivo(s) ' + ext.toUpperCase() + ' exportado(s).');
}

document.getElementById('btnExpJpeg').addEventListener('click', function () { exportarFotosFormato('jpeg'); });
document.getElementById('btnExpPng').addEventListener('click', function () { exportarFotosFormato('png'); });
document.getElementById('btnExpPdf').addEventListener('click', function () { exportarFotosFormato('pdf'); });
document.getElementById('btnExpFechar').addEventListener('click', fecharModalExportFotos);
document.getElementById('modalExportFotos').addEventListener('click', function (e) {
    if (e.target.id === 'modalExportFotos') fecharModalExportFotos();
});
document.getElementById('btnExportarFotosForm').addEventListener('click', function () {
    abrirModalExportFotos({ lista: fotosAtuais.slice() });
});

async function abrirNota(id) {
    sincronizarAssinaturasNoDb();
    var db = carregar();
    var a = (db.atendimentos || []).find(function (x) { return x && String(x.id) === String(id); });
    if (!a && typeof acharAtendimentoPorId === 'function') a = acharAtendimentoPorId(id);
    if (!a) { toast('Atendimento não encontrado.'); return; }
    if (typeof garantirFotosCarregadas === 'function') {
        try { a = await garantirFotosCarregadas(a) || a; } catch (eFotoNota) { /* ok */ }
    }

    if (!a.assinaturaCliente) {
        toast('Buscando assinatura na nuvem…');
        try {
            await sincronizarAssinaturaDoAtendimento(id);
        } catch (eAss) { /* offline */ }
        db = carregar();
        a = (db.atendimentos || []).find(function (x) { return x && String(x.id) === String(id); }) || a;
    }

    atendimentoNotaAtual = a;
    _htmlClientePronto = false;
    var titulo = 'Nota — ' + (a.placa || '').toUpperCase() + ' · ' + nomeAtendimento(db, a);
    var html = htmlNotaEspelho(db, a, { incluirFotos: true }) +
        (atendimentoTemFotos(a)
            ? '<p class="hint" style="margin-top:10px;color:#e61e25">Fotos acima são internas. Em <strong>Enviar nota ao cliente</strong> você escolhe COM FOTOS ou SEM FOTOS.</p>'
            : '');
    _htmlNotaImpressaoAtual = htmlNotaEspelho(db, a, { incluirFotos: true });
    _tituloNotaImpressao = titulo;

    if (ehCelular()) {
        abrirViewerPdf(_htmlNotaImpressaoAtual, titulo);
        return;
    }

    document.getElementById('modalNotaTitulo').textContent = titulo;
    document.getElementById('modalNotaCorpo').innerHTML = html;
    document.getElementById('btnNotaExportFotos').style.display = atendimentoTemFotos(a) ? '' : 'none';
    document.getElementById('modalNota').classList.add('aberto');
    if (a.tokenAssinatura && !a.assinaturaCliente) {
        toast('Assinatura ainda não chegou. Abra o Histórico e aguarde a sync, ou use Importar assinatura.');
    }
}

function fecharNota() {
    document.getElementById('modalNota').classList.remove('aberto');
    fecharViewerPdf();
}

async function gerarHtmlClienteOs(a, opts) {
    opts = opts || {};
    if (!a) { toast('Selecione um atendimento.'); return null; }
    var vis = opts.vis != null ? visClienteDe(opts.vis) : await perguntarCamposCliente();
    if (!vis) return null;
    if (a.id && typeof sincronizarAssinaturaDoAtendimento === 'function' && !a.assinaturaCliente) {
        try { await sincronizarAssinaturaDoAtendimento(a.id); } catch (eAss) { /* ok */ }
        var dbAss = carregar();
        a = (dbAss.atendimentos || []).find(function (x) { return x && x.id === a.id; }) || a;
    }
    var db = carregar();
    var comFotos = !!opts.incluirFotos;
    if (opts.perguntarFotos) {
        comFotos = await perguntarEnviarComFotos(a, { forcarPergunta: true });
        if (comFotos === null) return null;
    }
    if (comFotos) {
        a = await garantirFotosCarregadas(a);
        var okFoto = (a.fotos || []).some(function (f) { return f && (f.data || f.url); });
        if (!okFoto) {
            if (opts.perguntarFotos) toast('Não há fotos disponíveis — seguindo só o documento.');
            comFotos = false;
        }
    }
    var html = htmlNotaEspelho(db, a, {
        incluirFotos: !!comFotos,
        vis: vis,
        tituloDoc: opts.tituloDoc || 'ESPELHO DE ATENDIMENTO'
    });
    atendimentoNotaAtual = a;
    _htmlNotaImpressaoAtual = html;
    _tituloNotaImpressao = opts.titulo || ('Espelho — ' + (a.placa || '').toUpperCase() + ' · ' + nomeAtendimento(db, a));
    _camposClienteAtual = vis;
    _htmlClientePronto = true;
    return { html: html, a: a, vis: vis, db: db, comFotos: !!comFotos };
}

async function imprimirNotaPdf(id) {
    sincronizarAssinaturasNoDb();
    var db = carregar();
    var a = id ? db.atendimentos.find(function (x) { return x.id === id; }) : atendimentoNotaAtual;
    if (!a) { toast('Selecione um atendimento.'); return; }
    var prep = await gerarHtmlClienteOs(a, { perguntarFotos: true });
    if (!prep) return;
    if (ehCelular()) {
        fecharNota();
        abrirViewerPdf(prep.html, _tituloNotaImpressao);
        return;
    }
    executarImpressaoHtml(prep.html);
}

function itensAssinaturaCliente(itens, vis) {
    vis = visClienteDe(vis);
    return (itens || []).map(function (it) {
        var ehMao = (it.tipo === 'mao');
        var row = {
            tipo: ehMao ? 'mao' : 'peca',
            desc: typeof rotuloLinhaPeca === 'function' ? rotuloLinhaPeca(it) : (it.desc || '')
        };
        if (ehMao && vis.mao) row.valor = Number(it.valor) || 0;
        if (!ehMao && vis.pecas) row.valor = Number(it.valor) || 0;
        if (!ehMao && vis.custo) row.custo = Number(it.custo) || 0;
        if (!ehMao && vis.ganho) {
            row.ganho = typeof ganhoItem === 'function'
                ? ganhoItem(it)
                : Math.max(0, (Number(it.valor) || 0) - (Number(it.custo) || 0));
        }
        return row;
    });
}

function documentoAssinatura(db, a, incluirFotos, vis) {
    vis = visClienteDe(vis);
    var emp = getEmpresa(db);
    var cad = dadosClienteDoAtendimento(db, a);
    var tot = typeof totaisItens === 'function' ? totaisItens(a.itens || []) : { pecas: 0, mao: 0, custoPecas: 0, ganhoPecas: 0, total: Number(a.total) || 0 };
    var doc = {
        atendimentoId: a.id,
        nomeCliente: cad.nome || nomeAtendimento(db, a),
        clienteAvulso: !!(cad.avulso || a.clienteAvulso),
        clienteCadastro: cad,
        cpf: cad.cpf || '',
        cnpj: cad.cnpj || '',
        telefone: cad.telefone || '',
        email: cad.email || '',
        responsavel: a.responsavel || '',
        carro: a.carro || '',
        placa: a.placa || '',
        cidadePlaca: a.cidadePlaca || '',
        cor: a.cor || '',
        anoFabricacao: a.anoFabricacao || '',
        anoModelo: a.anoModelo || '',
        chassi: a.chassi || '',
        km: a.km || '',
        entrada: a.entrada || '',
        saida: a.saida || '',
        status: a.status || '',
        agendadoPara: a.agendadoPara || '',
        estado: a.estado || '',
        checklist: a.checklist || null,
        checklistTexto: textoChecklistLinhas(a.checklist || {}).join('\n'),
        diagnostico: a.diagnostico || '',
        servicos: a.servicos || '',
        vis: vis,
        itens: itensAssinaturaCliente(a.itens, vis),
        totaisCliente: {
            pecas: vis.pecas ? tot.pecas : null,
            mao: vis.mao ? tot.mao : null,
            custoPecas: vis.custo ? tot.custoPecas : null,
            ganhoPecas: vis.ganho ? tot.ganhoPecas : null,
            total: vis.total ? tot.total : null
        },
        total: vis.total ? (a.total || tot.total || 0) : null,
        empresa: emp.nome || 'Joninha Suspensões',
        empresaEndereco: enderecoCompleto(emp),
        empresaTelefone: emp.telefone || '',
        empresaCnpj: emp.cnpj || '',
        empresaIe: emp.ie || '',
        empresaLogo: 'logo-joninha.jpg'
    };
    if (incluirFotos && a.fotos && a.fotos.length) {
        doc.fotos = a.fotos.map(function (f, i) {
            return {
                id: (f && f.id) || ('f' + i),
                url: (f && f.url) || null,
                data: (f && f.data) || null
            };
        }).filter(function (f) { return f.id; });
        if (!doc.fotos.length) delete doc.fotos;
    }
    return doc;
}

async function garantirFotosCarregadas(a) {
    if (!a || !a.fotos || !a.fotos.length) return a;
    if (window.fotosLocaisProntas) {
        try { await window.fotosLocaisProntas; } catch (eF) { /* ok */ }
    }
    if (typeof preencherFotosDoCache === 'function') preencherFotosDoCache({ atendimentos: [a] });
    var precisa = a.fotos.some(function (f) { return f && f.id && !f.data && !f.url; });
    if (!precisa) return a;
    var cfgN = carregarConfigNuvem();
    if (!cfgN || !cfgN.apiKey || !cfgN.projectId) return a;
    try {
        await hidratarFotosDaNuvem(a);
        var db = carregar();
        var ix = db.atendimentos.findIndex(function (x) { return x.id === a.id; });
        if (ix >= 0) {
            db.atendimentos[ix].fotos = a.fotos;
            salvar(db);
        }
    } catch (e) { /* segue */ }
    return a;
}

async function prepararPackLinkAssinatura(id, opts) {
    opts = opts || {};
    if (window.fotosLocaisProntas) {
        try { await window.fotosLocaisProntas; } catch (eF) { /* ok */ }
    }
    var db = carregar();
    var a = db.atendimentos.find(function (x) { return x.id === id; });
    if (!a) { toast('Atendimento não encontrado.'); return null; }
    if (typeof fotosAtuais !== 'undefined' && fotosAtuais.length) {
        if (!(a.fotos || []).length) a.fotos = fotosAtuais.slice();
        else {
            a.fotos.forEach(function (f) {
                if (!f || f.data || f.url || !f.id) return;
                var fl = fotosAtuais.find(function (x) { return x && x.id === f.id; });
                if (fl && fl.data) f.data = fl.data;
            });
        }
    }
    var vis = opts.vis != null ? visClienteDe(opts.vis) : await perguntarCamposCliente();
    if (!vis) return null;
    var comFotos = false;
    if (opts.perguntarFotos !== false && opts.incluirFotos !== true) {
        comFotos = await perguntarEnviarComFotos(a, { forcarPergunta: true });
        if (comFotos === null) return null;
    } else if (opts.incluirFotos === true || (a.fotos || []).length) {
        comFotos = true;
    }
    if (comFotos) {
        a = await garantirFotosCarregadas(a);
    }
    if (!a.tokenAssinatura) a.tokenAssinatura = gerarTokenAssinatura();

    var mapa = carregarAssinaturas();
    var prev = mapa[a.tokenAssinatura] || {};
    var pack = {
        token: a.tokenAssinatura,
        atendimentoId: a.id,
        documentoId: a.id,
        expiraEm: prev.expiraEm || null,
        documento: documentoAssinatura(db, a, !!comFotos, vis),
        criadoEm: prev.criadoEm || new Date().toISOString(),
        atualizadoEm: new Date().toISOString(),
        assinaturaCliente: prev.assinaturaCliente || a.assinaturaCliente || null,
        assinadoEm: prev.assinadoEm || a.assinadoEm || null
    };
    if (typeof marcarPrazoAssinatura === 'function') marcarPrazoAssinatura(pack);
    mapa[a.tokenAssinatura] = pack;
    salvarAssinaturas(mapa);

    var i = db.atendimentos.findIndex(function (x) { return x.id === a.id; });
    if (i >= 0) {
        db.atendimentos[i].tokenAssinatura = a.tokenAssinatura;
        if (pack.assinaturaCliente) {
            db.atendimentos[i].assinaturaCliente = pack.assinaturaCliente;
            db.atendimentos[i].assinadoEm = pack.assinadoEm;
        }
        salvar(db);
    }

    var nuvMsg = '';
    var cfgN = carregarConfigNuvem();
    if (cfgN && cfgN.apiKey && cfgN.projectId) {
        try {
            var packNuv = await puxarAssinaturaNuvem(a.tokenAssinatura);
            if (packNuv && packNuv.assinaturaCliente) {
                pack.assinaturaCliente = packNuv.assinaturaCliente;
                pack.assinadoEm = packNuv.assinadoEm || pack.assinadoEm;
                mapa[a.tokenAssinatura] = pack;
                salvarAssinaturas(mapa);
                if (i >= 0) {
                    db.atendimentos[i].assinaturaCliente = pack.assinaturaCliente;
                    db.atendimentos[i].assinadoEm = pack.assinadoEm;
                    salvar(db);
                }
            }
        } catch (ePull) { /* ok */ }
        var up = await enviarPackAssinaturaNuvem(pack);
        if (up.ok && up.pack && up.pack.assinaturaCliente) pack = up.pack;
        nuvMsg = up.ok ? ' · nuvem OK (cliente assina no celular)' : ' · nuvem: ' + (up.motivo || 'falhou');
    } else {
        nuvMsg = ' · configure a nuvem para o cliente assinar pelo WhatsApp no celular';
    }

    var link = urlLinkAssinatura(a.tokenAssinatura);
    var input = document.getElementById('inputLinkAssinatura');
    if (input) input.value = link;
    atendimentoNotaAtual = (i >= 0 ? db.atendimentos[i] : a);
    renderHistorico();
    return { link: link, a: atendimentoNotaAtual, pack: pack, comFotos: comFotos, nuvMsg: nuvMsg };
}

async function abrirLinkAssinatura(id, visJa) {
    var r = await prepararPackLinkAssinatura(id, { perguntarFotos: true, vis: visJa });
    if (!r) return;
    document.getElementById('modalLinkAssinatura').classList.add('aberto');
    toast(
        (r.pack.assinaturaCliente ? 'Cliente já assinou — link reenviado.' : 'Link pronto — envie ao cliente.') +
        (r.comFotos ? ' (com fotos)' : ' (sem fotos)') + r.nuvMsg
    );
}

function totaisDocVenda(o) {
    var pecas = 0, mao = 0, custo = 0, ganho = 0;
    (o && o.itens || []).forEach(function (it) {
        var ehMao = (it.origem === 'mao' || it.tipo === 'mao');
        var qtd = Number(it.qtd) || 1;
        var totLin = Number(it.total != null ? it.total : ((Number(it.venda) || 0) * qtd)) || 0;
        var custoLin = (Number(it.custo) || 0) * qtd;
        if (ehMao) mao += totLin;
        else {
            pecas += totLin;
            custo += custoLin;
            ganho += Math.max(0, totLin - custoLin);
        }
    });
    return {
        pecas: pecas,
        mao: mao,
        custoPecas: custo,
        ganhoPecas: ganho,
        total: Number(o && o.valor) || (pecas + mao)
    };
}

function documentoAssinaturaVenda(db, o, vis) {
    vis = visClienteDe(vis);
    var emp = getEmpresa(db);
    var cad = {};
    if (o.clienteId) {
        var c = (db.clientes || []).find(function (x) { return x && String(x.id) === String(o.clienteId); });
        if (c) cad = c;
    }
    var itensBrutos = (o.itens || []).map(function (it) {
        var tipo = (it.origem === 'mao' || it.tipo === 'mao') ? 'mao' : 'peca';
        var qtd = Number(it.qtd) || 1;
        var totLin = Number(it.total != null ? it.total : ((Number(it.venda) || 0) * qtd)) || 0;
        var row = { tipo: tipo, desc: it.desc || '' };
        if (tipo === 'mao' && vis.mao) row.valor = totLin;
        if (tipo !== 'mao' && vis.pecas) row.valor = totLin;
        if (tipo !== 'mao' && vis.custo) row.custo = (Number(it.custo) || 0) * qtd;
        if (tipo !== 'mao' && vis.ganho) row.ganho = Math.max(0, totLin - ((Number(it.custo) || 0) * qtd));
        return row;
    });
    var tot = totaisDocVenda(o);
    return {
        vendaId: o.id,
        nomeCliente: o.clienteNome || o.funcionarioNome || cad.nome || '',
        clienteCadastro: cad,
        cpf: cad.cpf || '',
        cnpj: cad.cnpj || '',
        telefone: o.telefone || cad.telefone || '',
        email: cad.email || '',
        placa: o.placa || '',
        carro: o.carro || '',
        entrada: o.dataEmissao || o.criadoEm || '',
        servicos: o.descricao || itensBrutos.map(function (it) { return it.desc; }).filter(Boolean).join(', '),
        diagnostico: o.observacao || '',
        vis: vis,
        itens: itensBrutos,
        totaisCliente: {
            pecas: vis.pecas ? tot.pecas : null,
            mao: vis.mao ? tot.mao : null,
            custoPecas: vis.custo ? tot.custoPecas : null,
            ganhoPecas: vis.ganho ? tot.ganhoPecas : null,
            total: vis.total ? tot.total : null
        },
        total: vis.total ? (o.valor || tot.total || 0) : null,
        empresa: emp.nome || 'Joninha Suspensões',
        empresaEndereco: enderecoCompleto(emp),
        empresaTelefone: emp.telefone || '',
        empresaCnpj: emp.cnpj || '',
        empresaIe: emp.ie || '',
        empresaLogo: 'logo-joninha.jpg'
    };
}

function telefoneDaVenda(db, o) {
    if (!o) return '';
    if (o.telefone) return o.telefone;
    if (o.clienteId) {
        var c = (db.clientes || []).find(function (x) { return x && String(x.id) === String(o.clienteId); });
        if (c && c.telefone) return c.telefone;
    }
    return '';
}

async function abrirLinkAssinaturaVenda(id) {
    var db = carregar();
    var o = obterDocumentoVendaPorId(id);
    if (!o) { toast('Venda não encontrada.'); return; }
    var vis = await perguntarCamposCliente();
    if (!vis) return;
    if (!o.tokenAssinatura) o.tokenAssinatura = gerarTokenAssinatura();

    var mapa = carregarAssinaturas();
    var prev = mapa[o.tokenAssinatura] || {};
    var pack = {
        token: o.tokenAssinatura,
        vendaId: o.id,
        documentoId: o.id,
        expiraEm: prev.expiraEm || null,
        atendimentoId: null,
        documento: documentoAssinaturaVenda(db, o, vis),
        criadoEm: prev.criadoEm || new Date().toISOString(),
        atualizadoEm: new Date().toISOString(),
        assinaturaCliente: prev.assinaturaCliente || o.assinaturaCliente || null,
        assinadoEm: prev.assinadoEm || o.assinadoEm || null
    };
    if (typeof marcarPrazoAssinatura === 'function') marcarPrazoAssinatura(pack);
    mapa[o.tokenAssinatura] = pack;
    salvarAssinaturas(mapa);

    var i = (db.orcamentos || []).findIndex(function (x) { return x && String(x.id) === String(o.id); });
    if (i >= 0) {
        db.orcamentos[i].tokenAssinatura = o.tokenAssinatura;
        if (pack.assinaturaCliente) {
            db.orcamentos[i].assinaturaCliente = pack.assinaturaCliente;
            db.orcamentos[i].assinadoEm = pack.assinadoEm;
        }
        salvar(db);
        o = db.orcamentos[i];
    }

    var nuvMsg = '';
    var cfgN = carregarConfigNuvem();
    if (cfgN && cfgN.apiKey && cfgN.projectId) {
        try {
            var packNuv = await puxarAssinaturaNuvem(o.tokenAssinatura);
            if (packNuv && packNuv.assinaturaCliente) {
                pack.assinaturaCliente = packNuv.assinaturaCliente;
                pack.assinadoEm = packNuv.assinadoEm || pack.assinadoEm;
                mapa[o.tokenAssinatura] = pack;
                salvarAssinaturas(mapa);
                if (i >= 0) {
                    db.orcamentos[i].assinaturaCliente = pack.assinaturaCliente;
                    db.orcamentos[i].assinadoEm = pack.assinadoEm;
                    salvar(db);
                }
            }
        } catch (ePull) { /* ok */ }
        var up = await enviarPackAssinaturaNuvem(pack);
        if (up.ok && up.pack && up.pack.assinaturaCliente) pack = up.pack;
        nuvMsg = up.ok ? ' · nuvem OK (cliente assina no celular)' : ' · nuvem: ' + (up.motivo || 'falhou');
    } else {
        nuvMsg = ' · configure a nuvem para o cliente assinar pelo WhatsApp no celular';
    }

    var link = urlLinkAssinatura(o.tokenAssinatura);
    document.getElementById('inputLinkAssinatura').value = link;
    document.getElementById('modalLinkAssinatura').classList.add('aberto');
    documentoVendaAtual = o;
    atendimentoNotaAtual = null;
    toast(
        (pack.assinaturaCliente ? 'Cliente já assinou — link reenviado.' : 'Link pronto — envie ao cliente.') + nuvMsg
    );
    if (typeof renderCaixa === 'function') renderCaixa();
    if (typeof renderCaixaBanco === 'function') renderCaixaBanco();
}

function fecharModalLink() {
    document.getElementById('modalLinkAssinatura').classList.remove('aberto');
}

function aplicarAssinaturaImportada(data) {
    if (!data || !data.token || !data.assinaturaCliente) {
        toast('Arquivo de assinatura inválido.');
        return;
    }
    var mapa = carregarAssinaturas();
    var pack = mapa[data.token] || { token: data.token, documento: data.documento || null };
    pack.assinaturaCliente = data.assinaturaCliente;
    pack.assinadoEm = data.assinadoEm || new Date().toISOString();
    pack.atualizadoEm = new Date().toISOString();
    if (data.atendimentoId) pack.atendimentoId = data.atendimentoId;
    mapa[data.token] = pack;
    salvarAssinaturas(mapa);

    var db = carregar();
    var alvo = db.atendimentos.find(function (a) {
        return a.tokenAssinatura === data.token || a.id === data.atendimentoId || a.id === pack.atendimentoId;
    });
    if (alvo) {
        alvo.assinaturaCliente = pack.assinaturaCliente;
        alvo.assinadoEm = pack.assinadoEm;
        alvo.tokenAssinatura = data.token;
        salvar(db);
    } else {
        var vd = (db.orcamentos || []).find(function (o) {
            return o && (o.tokenAssinatura === data.token || o.id === data.vendaId || o.id === pack.vendaId);
        });
        if (vd) {
            vd.assinaturaCliente = pack.assinaturaCliente;
            vd.assinadoEm = pack.assinadoEm;
            vd.tokenAssinatura = data.token;
            salvar(db);
        }
    }
    toast('Assinatura importada com sucesso.');
    renderHistorico();
    if (atendimentoNotaAtual && (atendimentoNotaAtual.id === (alvo && alvo.id))) {
        abrirNota(atendimentoNotaAtual.id);
    }
}

function textoFormasPagamentoDoc(doc) {
    if (!doc) return '';
    var recs = doc.recebimentos || [];
    if (recs.length) {
        var formas = [];
        recs.forEach(function (r) {
            var f = String((r && r.forma) || '').trim();
            if (f && formas.indexOf(f) < 0) formas.push(f);
        });
        if (formas.length) return formas.join(' + ');
    }
    return String(doc.formaPagamento || '').trim();
}

function htmlBadgePagamentoHist(doc, comCanal) {
    if (!doc) return '';
    var st = String(doc.statusPagamento || '').toUpperCase();
    var forma = textoFormasPagamentoDoc(doc);
    var canal = '';
    if (comCanal) canal = doc.canalRecebimento === 'interno' ? ' · Interno' : ' · Oficial';
    var txt = '';
    if (st === 'PAGO') {
        txt = 'PAGO' + (forma ? ' · ' + esc(forma) : '') + canal;
    } else if (st === 'PARCIAL') {
        txt = 'PARCIAL · ABERTO ' + moeda(Number(doc.saldoAberto) || 0);
    } else if (st === 'PENDENTE') {
        var aberto = Number(doc.saldoAberto != null ? doc.saldoAberto : (doc.total || doc.valor) || 0);
        txt = 'EM ABERTO · ' + moeda(aberto);
    } else {
        return '';
    }
    return '<div class="badge-pago-os">' + txt + '</div>';
}

function htmlEngrenagemAcoes(innerHtml) {
    return '<div class="cx-opcoes-wrap hist-opcoes-wrap">' +
        '<button type="button" class="btn btn-secondary btn-opcoes-nota" title="Ações" aria-label="Ações">⚙️</button>' +
        '<div class="cx-opcoes-menu hist-acoes-menu">' + (innerHtml || '') + '</div></div>';
}

function ligarCliquesEngrenagemGlobal() {
    if (window._histEngrenagemDoc) return;
    window._histEngrenagemDoc = true;
    document.addEventListener('click', function (e) {
        var opt = e.target.closest('.btn-opcoes-nota');
        if (opt) {
            var wrapOp = opt.closest('.cx-opcoes-wrap');
            if (wrapOp && wrapOp.closest('#tabelaAtend, #tabelaOrc')) {
                e.preventDefault();
                e.stopPropagation();
                document.querySelectorAll('.cx-opcoes-wrap.aberto').forEach(function (w) {
                    if (w !== wrapOp) w.classList.remove('aberto');
                });
                wrapOp.classList.toggle('aberto');
            }
            return;
        }
        if (!e.target.closest('.cx-opcoes-wrap')) {
            document.querySelectorAll('#tabelaAtend .cx-opcoes-wrap.aberto, #tabelaOrc .cx-opcoes-wrap.aberto').forEach(function (w) {
                w.classList.remove('aberto');
            });
        }
    });
}

function excluirDocumentoVenda(id) {
    if (!id) return;
    var vendaAtual = typeof obterDocumentoVendaPorId === 'function' ? obterDocumentoVendaPorId(id) : null;
    if (vendaAtual && typeof documentoTemRecebimento === 'function' && documentoTemRecebimento(vendaAtual)) {
        if (!confirm('Esta venda já tem recebimento. Para excluir, o pagamento será estornado por completo.')) return;
        var motivoVd = typeof pedirMotivoEstorno === 'function'
            ? pedirMotivoEstorno('Cancelar esta venda recebida e estornar o caixa.')
            : '';
        if (!motivoVd) return;
        if (typeof cancelarVendaRecebidaComEstorno === 'function') cancelarVendaRecebidaComEstorno(id, motivoVd);
        return;
    }
    if (!confirm('Excluir esta venda?')) return;
    var db2 = carregar();
    var vendaEx = (db2.orcamentos || []).find(function (x) { return x && String(x.id) === String(id); });
    if (vendaEx && typeof devolverEstoqueDocumento === 'function') {
        devolverEstoqueDocumento(db2, vendaEx, { docTipo: 'venda', motivo: 'exclusao venda', quando: new Date().toISOString() });
    }
    var idEx = String(id);
    if (canalVendas !== 'interno' && typeof marcarExcluido === 'function') marcarExcluido(db2, 'orcamentos', idEx);
    db2.orcamentos = (db2.orcamentos || []).filter(function (x) { return String(x.id) !== idEx; });
    db2.caixa = (db2.caixa || []).filter(function (l) { return String(l.vendaId || '') !== idEx; });
    db2.caixaBanco = (db2.caixaBanco || []).filter(function (l) { return String(l.vendaId || '') !== idEx; });
    db2.pendentes = (db2.pendentes || []).filter(function (l) { return String(l.vendaId || '') !== idEx; });
    salvar(db2);
    toast('Venda excluída.');
    if (typeof renderHistorico === 'function') renderHistorico();
    if (typeof renderOrcamentos === 'function') renderOrcamentos();
    if (typeof renderCaixa === 'function') renderCaixa();
    if (typeof renderCaixaBanco === 'function') renderCaixaBanco();
    if (typeof renderPendentes === 'function') renderPendentes();
    if (typeof atualizarKPIs === 'function') atualizarKPIs(db2);
}

function textoItensParaBusca(itens) {
    return (itens || []).map(function (it) {
        if (!it) return '';
        var rotulo = typeof rotuloLinhaPeca === 'function' ? rotuloLinhaPeca(it) : '';
        return [rotulo, it.desc, it.nome, it.aplicacao, it.descricao, it.produtoNome].join(' ');
    }).join(' ');
}

function htmlItensQueBatemBusca(itens, q) {
    if (!q) return '';
    var hits = [];
    (itens || []).forEach(function (it) {
        if (!it) return;
        var rotulo = (typeof rotuloLinhaPeca === 'function' ? rotuloLinhaPeca(it) : '') || it.desc || it.nome || '';
        var blob = [rotulo, it.desc, it.nome, it.aplicacao, it.descricao, it.produtoNome].join(' ').toLowerCase();
        if (blob.indexOf(q) < 0) return;
        var ja = hits.some(function (h) { return h.toLowerCase() === String(rotulo).toLowerCase(); });
        if (!ja && String(rotulo).trim()) hits.push(String(rotulo).trim());
    });
    if (!hits.length) return '';
    var txt = hits.slice(0, 3).join(' · ');
    if (hits.length > 3) txt += ' · +' + (hits.length - 3);
    return '<div class="hist-item-busca">' + esc(txt) + '</div>';
}

function periodoMesCorrenteDesconto() {
    var hoje = (typeof hojeISO === 'function') ? hojeISO() : new Date().toISOString().slice(0, 10);
    return { inicio: hoje.slice(0, 7) + '-01', fim: hoje };
}

function pintarResumoDescontoMes(db, periodo, ids) {
    if (typeof resumoDescontoPeriodo !== 'function' || !ids) return null;
    var r = resumoDescontoPeriodo(db || {}, periodo || periodoMesCorrenteDesconto());
    var setTxt = function (id, val) {
        var el = document.getElementById(id);
        if (el) el.textContent = val;
    };
    setTxt(ids.bruto, moeda(r.bruto));
    setTxt(ids.desconto, moeda(r.desconto));
    setTxt(ids.liquido, moeda(r.liquido));
    return r;
}

function renderHistorico() {
    ligarCliquesEngrenagemGlobal();
    sincronizarAssinaturasNoDb();
    var db = carregar();
    if (typeof pintarResumoDescontoMes === 'function') {
        pintarResumoDescontoMes(typeof carregarMain === 'function' ? carregarMain() : db, periodoMesCorrenteDesconto(), {
            bruto: 'kpiHistBrutoMes',
            desconto: 'kpiHistDescontoMes',
            liquido: 'kpiHistLiquidoMes'
        });
    }
    var q = (document.getElementById('buscaAtend').value || '').toLowerCase().trim();
    var listaOs = db.atendimentos.slice().filter(function (a) {
        if (!q) return true;
        var nome = nomeAtendimento(db, a);
        return [nome, a.carro, a.placa, a.status, a.servicos, a.diagnostico, a.agendadoPara, fmtData(a.agendadoPara), textoItensParaBusca(a.itens)]
            .join(' ').toLowerCase().indexOf(q) > -1;
    }).sort(function (a, b) {
        var aAg = (a.status || '') === 'Agendado' ? 0 : 1;
        var bAg = (b.status || '') === 'Agendado' ? 0 : 1;
        if (aAg !== bAg) return aAg - bAg;
        if (aAg === 0) {
            return String(a.agendadoPara || '9999').localeCompare(String(b.agendadoPara || '9999'));
        }
        return String(b.entrada || b.criadoEm || '').localeCompare(String(a.entrada || a.criadoEm || ''));
    });
    var listaVendas = (typeof sessaoEhFuncionario === 'function' && sessaoEhFuncionario()) ? [] : (db.orcamentos || []).filter(function (o) {
        if (!o) return false;
        if (!q) return true;
        return [o.clienteNome, o.placa, o.numero, o.carro, o.tipo, o.descricao, o.statusPagamento, 'venda', textoItensParaBusca(o.itens)]
            .join(' ').toLowerCase().indexOf(q) > -1;
    }).sort(function (a, b) {
        return String(b.dataEmissao || b.criadoEm || '').localeCompare(String(a.dataEmissao || a.criadoEm || ''));
    });

    /* Destaque no topo: chips dos agendados */
    var boxAg = document.getElementById('boxAgendadosDestaque');
    var chips = document.getElementById('listaAgendadosChips');
    var agendados = listaOs.filter(function (a) { return (a.status || '') === 'Agendado'; });
    if (boxAg && chips) {
        if (!agendados.length) {
            boxAg.style.display = 'none';
            chips.innerHTML = '';
        } else {
            boxAg.style.display = '';
            chips.innerHTML = agendados.map(function (a) {
                var nome = nomeAtendimento(db, a);
                return '<button type="button" class="chip-agendado" data-ed-ag="' + esc(a.id) + '">' +
                    '<span class="chip-data">📅 ' + esc(fmtData(a.agendadoPara) || 'Sem data') + '</span>' +
                    '<span class="chip-info">' + esc((a.placa || '—').toUpperCase()) + ' · ' + esc(a.carro || '—') + '</span>' +
                    '<span class="chip-cli">' + esc(nome) + '</span>' +
                    '</button>';
            }).join('');
            chips.querySelectorAll('[data-ed-ag]').forEach(function (b) {
                b.addEventListener('click', function () {
                    editarAtendimento(b.getAttribute('data-ed-ag'));
                });
            });
        }
    }

    var tb = document.getElementById('tabelaAtend');
    var vazio = document.getElementById('listaAtendVazia');
    tb.innerHTML = '';
    if (!listaOs.length && !listaVendas.length) {
        vazio.style.display = '';
        renderCarrosEmAberto(db);
        window._histListasAtuais = { os: listaOs, vendas: listaVendas, busca: q };
        ligarHoldResumoHistorico();
        return;
    }
    vazio.style.display = 'none';
    var linhasHist = [];
    listaOs.forEach(function (a) {
        linhasHist.push({
            ag: (a.status || '') === 'Agendado' ? 0 : 1,
            data: (a.status || '') === 'Agendado'
                ? String(a.agendadoPara || '9999-99-99')
                : String(a.entrada || a.criadoEm || '').slice(0, 10),
            hora: String(a.entrada || a.criadoEm || ''),
            kind: 'os',
            item: a
        });
    });
    listaVendas.forEach(function (o) {
        linhasHist.push({
            ag: 1,
            data: String(o.dataEmissao || o.criadoEm || '').slice(0, 10),
            hora: String(o.dataEmissao || o.criadoEm || ''),
            kind: 'vd',
            item: o
        });
    });
    linhasHist.sort(function (a, b) {
        if (a.ag !== b.ag) return a.ag - b.ag;
        if (a.ag === 0) return String(a.data).localeCompare(String(b.data));
        if (a.data !== b.data) return String(b.data).localeCompare(String(a.data));
        return String(b.hora).localeCompare(String(a.hora));
    });
    linhasHist.forEach(function (row) {
        if (row.kind === 'os') {
        var a = row.item;
        var nome = nomeAtendimento(db, a);
        var tagAvulso = a.clienteAvulso
            ? ' <span style="font-size:0.68rem;font-weight:700;color:#8fe0b8">AVULSO</span>'
            : '';
        var statusAtual = a.status || 'Em andamento';
        var ehAgendado = statusAtual === 'Agendado';
        var badgeAg = ehAgendado
            ? '<div class="badge-agendado">📅 Agendado' +
                (a.agendadoPara ? ' · ' + esc(fmtData(a.agendadoPara)) : '') + '</div>'
            : '';
        var jaPago = String(a.statusPagamento || '').toUpperCase() === 'PAGO';
        var stPg = String(a.statusPagamento || '').toUpperCase();
        var badgePago = htmlBadgePagamentoHist(a, true);
        var ehFuncHist = typeof sessaoEhFuncionario === 'function' && sessaoEhFuncionario();
        var btnReceber = ehFuncHist
            ? ''
            : (jaPago
            ? '<button type="button" class="btn btn-secondary" data-datas-os="' + a.id + '" title="Alterar data do pagamento / saída">📅 Datas</button>'
            : '<button type="button" class="btn btn-receber" data-rec="' + a.id + '">💰 Receber</button>' +
                ((stPg !== 'PARCIAL' && stPg !== 'PENDENTE' && atendimentoEmAberto(a))
                    ? '<button type="button" class="btn btn-ok" data-fin-cx="' + a.id + '">Mandar ao caixa</button>'
                    : ''));
        var osRecebidaHist = typeof osTemRecebimento === 'function' ? osTemRecebimento(a) : (jaPago || stPg === 'PARCIAL');
        var btnExcluirOs = (ehFuncHist && osRecebidaHist)
            ? ''
            : '<button type="button" class="btn btn-danger" data-ex="' + a.id + '">Excluir</button>';
        var acoesOs = htmlEngrenagemAcoes(
            '<select class="status-at-select' + (ehAgendado ? ' status-agendado' : '') +
            '" data-st="' + a.id + '" title="Alterar status">' +
            opcoesStatusAt(statusAtual) +
            '</select>' +
            btnReceber +
            '<button type="button" class="btn btn-ver" data-ver="' + a.id + '">Ver nota</button>' +
            '<button type="button" class="btn btn-pdf" data-pdf="' + a.id + '">PDF</button>' +
            '<button type="button" class="btn btn-assinar" data-link="' + a.id + '">Enviar nota</button>' +
            '<button type="button" class="btn btn-ok" data-wa-checklist="' + a.id + '" title="Checklist no WhatsApp">📱 Check</button>' +
            '<button type="button" class="btn btn-secondary" data-wa-orc="' + a.id + '" title="Orçamento no WhatsApp">📱 Orç</button>' +
            (atendimentoTemFotos(a)
                ? '<button type="button" class="btn btn-secondary" data-expf="' + a.id + '">Exportar fotos</button>'
                : '') +
            '<button type="button" class="btn btn-secondary" data-ed="' + a.id + '">Editar</button>' +
            btnExcluirOs
        );
        var tr = document.createElement('tr');
        tr.className = (ehAgendado ? 'linha-agendada ' : '') + 'hist-linha-hold';
        tr.setAttribute('data-hist-kind', 'os');
        tr.setAttribute('data-hist-id', a.id);
        var dataLinhaOs = ehAgendado && a.agendadoPara
            ? a.agendadoPara
            : ((jaPago && a.saida) ? a.saida : (a.entrada || a.criadoEm));
        tr.innerHTML =
            '<td style="color:#fff;font-weight:600">' + esc(fmtData(dataLinhaOs)) +
            (ehAgendado ? '<div style="font-size:0.68rem;color:#f1c40f;font-weight:700">agendado</div>' : '') +
            (!ehAgendado ? htmlNotaDatasOs(a, dataLinhaOs) : '') +
            '</td>' +
            '<td style="color:#fff;font-weight:800">' + badgeAg + esc(nome) + tagAvulso + badgeAssinatura(a) + badgePago + htmlItensQueBatemBusca(a.itens, q) + '</td>' +
            '<td style="color:#fff;font-weight:600">' + esc(a.carro || '—') + '</td>' +
            '<td style="color:#fff;font-weight:700">' + esc(a.placa || '—') + '</td>' +
            '<td class="hist-total-hold" data-hist-kind="os" data-hist-id="' + esc(a.id) + '" style="color:#fff;font-weight:700">' + moeda(a.total) + '</td>' +
            '<td class="actions cx-acoes-cell">' + acoesOs + '</td>';
        tb.appendChild(tr);
            return;
        }
        var o = row.item;
        var nomeV = o.clienteNome || '—';
        var nro = o.numero ? ('Venda Nº ' + o.numero) : 'Venda';
        var tipoLbl = (o.tipo || 'VENDA') === 'ORCAMENTO' ? 'ORÇAMENTO' : 'VENDA';
        var badgePagoV = htmlBadgePagamentoHist(o, false);
        var acoesVd = htmlEngrenagemAcoes(
            '<button type="button" class="btn btn-ver" data-vd-ver="' + esc(o.id) + '">Ver</button>' +
            '<button type="button" class="btn btn-secondary" data-vd-ed="' + esc(o.id) + '">Editar</button>' +
            '<button type="button" class="btn btn-pdf" data-vd-pdf="' + esc(o.id) + '">PDF</button>' +
            '<button type="button" class="btn btn-danger" data-vd-ex="' + esc(o.id) + '">Excluir</button>'
        );
        var trv = document.createElement('tr');
        trv.className = 'hist-linha-hold';
        trv.setAttribute('data-hist-kind', 'vd');
        trv.setAttribute('data-hist-id', o.id);
        trv.innerHTML =
            '<td style="color:#fff;font-weight:600">' + esc(fmtData(o.dataEmissao || o.criadoEm)) + '</td>' +
            '<td style="color:#fff;font-weight:800">' + esc(nomeV) +
            ' <span style="font-size:0.68rem;font-weight:700;color:#f1c40f">' + esc(tipoLbl) + '</span>' +
            badgePagoV + htmlItensQueBatemBusca(o.itens, q) +
            '</td>' +
            '<td style="color:#fff;font-weight:600">' + esc(nro) + '</td>' +
            '<td style="color:#fff;font-weight:700">' + esc(o.placa || '—') + '</td>' +
            '<td class="hist-total-hold" data-hist-kind="vd" data-hist-id="' + esc(o.id) + '" style="color:#fff;font-weight:700">' + moeda(o.valor || o.total || 0) + '</td>' +
            '<td class="actions cx-acoes-cell">' + acoesVd + '</td>';
        tb.appendChild(trv);
    });
    tb.querySelectorAll('[data-st]').forEach(function (sel) {
        sel.addEventListener('change', function () {
            alterarStatusAtendimento(sel.getAttribute('data-st'), sel.value);
        });
    });
    tb.querySelectorAll('[data-rec]').forEach(function (b) {
        b.addEventListener('click', function () { abrirModalReceberOs(b.getAttribute('data-rec')); });
    });
    tb.querySelectorAll('[data-datas-os]').forEach(function (b) {
        b.addEventListener('click', function () { abrirModalDatasOs(b.getAttribute('data-datas-os')); });
    });
    tb.querySelectorAll('[data-fin-cx]').forEach(function (b) {
        b.addEventListener('click', function () { finalizarEMandarAoCaixa(b.getAttribute('data-fin-cx')); });
    });
    tb.querySelectorAll('[data-ver]').forEach(function (b) {
        b.addEventListener('click', function () { abrirNota(b.getAttribute('data-ver')); });
    });
    tb.querySelectorAll('[data-pdf]').forEach(function (b) {
        b.addEventListener('click', function () { imprimirNotaPdf(b.getAttribute('data-pdf')); });
    });
    tb.querySelectorAll('[data-link]').forEach(function (b) {
        b.addEventListener('click', function () { abrirLinkAssinatura(b.getAttribute('data-link')); });
    });
    tb.querySelectorAll('[data-expf]').forEach(function (b) {
        b.addEventListener('click', function () {
            var dbx = carregar();
            var ax = dbx.atendimentos.find(function (x) { return x.id === b.getAttribute('data-expf'); });
            if (ax) abrirModalExportFotos({ atendimento: ax });
        });
    });
    tb.querySelectorAll('[data-ed]').forEach(function (b) {
        b.addEventListener('click', function () { editarAtendimento(b.getAttribute('data-ed')); });
    });
    tb.querySelectorAll('[data-ex]').forEach(function (b) {
        b.addEventListener('click', function () { excluirAtendimento(b.getAttribute('data-ex')); });
    });
    tb.querySelectorAll('[data-vd-ver]').forEach(function (b) {
        b.addEventListener('click', function () { abrirDocumentoVenda(b.getAttribute('data-vd-ver')); });
    });
    tb.querySelectorAll('[data-vd-ed]').forEach(function (b) {
        b.addEventListener('click', function () { editarDocumentoVenda(b.getAttribute('data-vd-ed')); });
    });
    tb.querySelectorAll('[data-vd-pdf]').forEach(function (b) {
        b.addEventListener('click', function () { imprimirDocumentoVenda(b.getAttribute('data-vd-pdf')); });
    });
    tb.querySelectorAll('[data-vd-ex]').forEach(function (b) {
        b.addEventListener('click', function () { excluirDocumentoVenda(b.getAttribute('data-vd-ex')); });
    });
    ligarCliquesEngrenagemGlobal();
    renderCarrosEmAberto(db);
    window._histListasAtuais = { os: listaOs, vendas: listaVendas, busca: q };
    ligarHoldResumoHistorico();
}

function valorDescontoRealizado(bruto, doc) {
    if (typeof valorDescontoDocumento === 'function') return valorDescontoDocumento(bruto, doc);
    var descR = Number(doc && doc.descontoReais) || 0;
    var descP = Number(doc && doc.descontoPerc) || 0;
    var descPercValor = Number(doc && doc.descontoPercValor) || 0;
    bruto = Number(bruto) || 0;
    if (descR < 0) descR = 0;
    if (descP < 0) descP = 0;
    if (!(descPercValor > 0) && descP > 0) {
        descPercValor = +(Math.max(0, bruto - descR) * descP / 100).toFixed(2);
    }
    if (descPercValor > 0 || descR > 0) return +(descR + descPercValor).toFixed(2);
    if (descP > 0 && typeof totalAposDescontoOs === 'function') {
        var liq = totalAposDescontoOs(bruto, descR, descP);
        return Math.max(0, +(bruto - liq).toFixed(2));
    }
    return 0;
}

function totaisOsParaResumo(a) {
    var t = typeof totaisItens === 'function'
        ? totaisItens(a && a.itens || [])
        : { pecas: 0, mao: 0, ganhoPecas: 0, custoPecas: 0, total: 0 };
    if (!(a && a.itens && a.itens.length)) {
        t.pecas = Number(a && a.totalPecas) || t.pecas || 0;
        t.mao = Number(a && a.maoObra) || t.mao || 0;
        t.ganhoPecas = Number(a && a.ganhoPecas) || t.ganhoPecas || 0;
        t.custoPecas = Number(a && a.custoPecas) || t.custoPecas || 0;
    }
    t.pecas = Number(t.pecas) || 0;
    t.mao = Number(t.mao) || 0;
    t.ganhoPecas = Number(t.ganhoPecas) || 0;
    t.custoPecas = Number(t.custoPecas) || 0;
    t.bruto = t.pecas + t.mao;
    t.desconto = valorDescontoRealizado(t.bruto, a);
    t.descP = Number(a && a.descontoPerc) || 0;
    t.total = Math.max(0, +(t.bruto - t.desconto).toFixed(2));
    return t;
}

function montarResumoGeralHistorico() {
    var listas = window._histListasAtuais || { os: [], vendas: [] };
    var os = listas.os || [];
    var docs = listas.vendas || [];
    var pecasOs = 0, maoOs = 0, ganhoOs = 0, qOs = os.length;
    var pecasVd = 0, maoVd = 0, ganhoVd = 0, qVd = 0, totOrc = 0, qOrc = 0;
    var pago = 0, aberto = 0;
    os.forEach(function (a) {
        var t = totaisOsParaResumo(a);
        pecasOs += Number(t.pecas) || 0;
        maoOs += Number(t.mao) || 0;
        ganhoOs += Number(t.ganhoPecas) || 0;
        if (String(a.statusPagamento || '').toUpperCase() === 'PAGO') pago += Number(t.total) || 0;
        else aberto += Number(t.total) || 0;
    });
    docs.forEach(function (o) {
        var t = totaisVendaParaResumo(o);
        var tipo = String(o.tipo || 'VENDA').toUpperCase();
        if (tipo === 'ORCAMENTO') {
            qOrc += 1;
            totOrc += Number(t.bruto) || 0;
        } else {
            qVd += 1;
            pecasVd += Number(t.pecas) || 0;
            maoVd += Number(t.mao) || 0;
            ganhoVd += Number(t.ganhoPecas) || 0;
        }
        if (String(o.statusPagamento || '').toUpperCase() === 'PAGO') pago += Number(t.total) || 0;
        else aberto += Number(t.total) || 0;
    });
    var dbMes = (typeof carregarMain === 'function') ? carregarMain() : ((typeof carregar === 'function') ? carregar() : {});
    var mes = (typeof resumoDescontoPeriodo === 'function')
        ? resumoDescontoPeriodo(dbMes, periodoMesCorrenteDesconto())
        : { bruto: 0, desconto: 0, liquido: 0 };
    return {
        busca: listas.busca || '',
        qOs: qOs,
        pecasOs: pecasOs,
        maoOs: maoOs,
        totOs: mes.liquido,
        qVd: qVd,
        pecasVd: pecasVd,
        maoVd: maoVd,
        totVd: mes.liquido,
        qOrc: qOrc,
        totOrc: totOrc,
        pecas: pecasOs + pecasVd,
        mao: maoOs + maoVd,
        ganhoPecas: ganhoOs + ganhoVd,
        desconto: mes.desconto,
        bruto: mes.bruto,
        liquido: mes.liquido,
        vendas: mes.liquido,
        geral: mes.liquido,
        pago: pago,
        aberto: aberto
    };
}

function htmlResumoHistCard(k, v, s, extra) {
    return '<div class="resumo-hist-card' + (extra ? ' ' + extra : '') + '"><div class="k">' + k + '</div>' +
        '<div class="v">' + v + '</div>' + (s ? '<div class="s">' + s + '</div>' : '') + '</div>';
}

function totaisVendaParaResumo(o) {
    var t = typeof totaisDocVenda === 'function'
        ? totaisDocVenda(o)
        : { pecas: 0, mao: 0, ganhoPecas: 0, custoPecas: 0, total: Number(o && o.valor) || 0 };
    t.pecas = Number(t.pecas) || 0;
    t.mao = Number(t.mao) || 0;
    t.ganhoPecas = Number(t.ganhoPecas) || 0;
    t.custoPecas = Number(t.custoPecas) || 0;
    t.bruto = t.pecas + t.mao;
    t.desconto = valorDescontoRealizado(t.bruto, o);
    t.descP = Number(o && o.descontoPerc) || 0;
    t.total = Math.max(0, +(t.bruto - t.desconto).toFixed(2));
    return t;
}

function htmlKpisResumoHist(t) {
    var descTxt = (Number(t.desconto) > 0 ? '− ' : '') + moeda(t.desconto);
    if (Number(t.descP) > 0) descTxt += ' (' + t.descP + '%)';
    return '<table class="resumo-hist-kpis"><tbody>' +
        '<tr><td>Peças (venda)</td><td>' + moeda(t.pecas) + '</td></tr>' +
        '<tr><td>Ganho em peças (venda − custo)</td><td>' + moeda(t.ganhoPecas) + '</td></tr>' +
        '<tr><td>Mão de obra (bruta)</td><td>' + moeda(t.mao) + '</td></tr>' +
        '<tr class="destaque"><td>Valor total (peças + mão de obra)</td><td>' + moeda(t.bruto) + '</td></tr>' +
        '<tr class="desc"><td>Desconto realizado</td><td>' + descTxt + '</td></tr>' +
        '<tr class="destaque"><td>Líquido (bruto − desconto)</td><td>' + moeda(t.liquido != null ? t.liquido : Math.max(0, (Number(t.bruto) || 0) - (Number(t.desconto) || 0))) + '</td></tr>' +
        '</tbody></table>';
}

function htmlResumoGeralHistorico(r) {
    return htmlKpisResumoHist({
        pecas: r.pecas,
        ganhoPecas: r.ganhoPecas,
        mao: r.mao,
        bruto: r.bruto,
        desconto: r.desconto,
        liquido: r.liquido,
        descP: 0
    });
}

function htmlListaItensResumoHist(itens, venda) {
    if (!itens || !itens.length) {
        return '<p class="hint" style="margin-top:12px">Nenhum item lançado neste documento.</p>';
    }
    var rows = itens.map(function (it) {
        if (!it) return '';
        var ehMao = venda
            ? ((it.origem || it.tipo) === 'mao')
            : ((it.tipo || 'peca') === 'mao');
        var desc = (typeof rotuloLinhaPeca === 'function' ? rotuloLinhaPeca(it) : (it.desc || '')) || '—';
        var val = venda
            ? (Number(it.total != null ? it.total : ((Number(it.venda) || 0) * (Number(it.qtd) || 1))) || 0)
            : (Number(it.valor) || 0);
        return '<tr><td>' + (ehMao ? 'Mão de obra' : 'Peça') + '</td><td>' + esc(desc) +
            '</td><td style="text-align:right;white-space:nowrap">' + moeda(val) + '</td></tr>';
    }).join('');
    return '<table class="resumo-hist-itens"><thead><tr><th>Tipo</th><th>Serviço realizado</th><th style="text-align:right">Valor</th></tr></thead><tbody>' +
        rows + '</tbody></table>';
}

function htmlResumoOsHistorico(a, db) {
    var t = totaisOsParaResumo(a);
    var nome = (typeof nomeAtendimento === 'function' ? nomeAtendimento(db, a) : a.clienteNome) || '—';
    var serv = String(a.servicos || '').trim();
    var diag = String(a.diagnostico || '').trim();
    var extra = '';
    if (serv) extra += '<p class="resumo-hist-serv"><strong>Serviço realizado:</strong> ' + esc(serv) + '</p>';
    if (diag) extra += '<p class="resumo-hist-serv"><strong>Diagnóstico:</strong> ' + esc(diag) + '</p>';
    return '<p class="resumo-hist-cli">' + esc(nome) +
        (a.placa ? ' · ' + esc(String(a.placa).toUpperCase()) : '') +
        (a.carro ? ' · ' + esc(a.carro) : '') +
        '</p>' + extra +
        htmlKpisResumoHist(t) +
        htmlListaItensResumoHist(a.itens || [], false);
}

function htmlResumoVendaHistorico(o) {
    var t = totaisVendaParaResumo(o);
    var tipo = String(o.tipo || 'VENDA').toUpperCase() === 'ORCAMENTO' ? 'Orçamento' : 'Venda';
    return '<p class="resumo-hist-cli">' + esc(o.clienteNome || '—') +
        (o.numero ? ' · ' + tipo + ' Nº ' + esc(String(o.numero)) : '') +
        (o.placa ? ' · ' + esc(String(o.placa).toUpperCase()) : '') +
        '</p>' +
        htmlKpisResumoHist(t) +
        htmlListaItensResumoHist(o.itens || [], true);
}

function abrirResumoGeralHistorico() {
    var r = montarResumoGeralHistorico();
    var hint = document.getElementById('resumoHistHint');
    var corpo = document.getElementById('resumoHistCorpo');
    var tit = document.querySelector('#modalResumoHist h3');
    var modal = document.getElementById('modalResumoHist');
    if (!corpo || !modal) return;
    if (tit) tit.textContent = '📊 Resumo da lista';
    if (hint) {
        hint.textContent = r.busca
            ? 'Lista filtrada por “' + r.busca + '”. Bruto, desconto e líquido são do mês, iguais ao painel e ao relatório.'
            : 'Bruto, desconto e líquido deste mês, iguais ao painel e ao relatório. Para uma OS, segure a linha 2 segundos.';
    }
    corpo.innerHTML = htmlResumoGeralHistorico(r);
    modal.classList.add('aberto');
}

function abrirResumoDocumentoHistorico(kind, id) {
    var db = carregar();
    var hint = document.getElementById('resumoHistHint');
    var corpo = document.getElementById('resumoHistCorpo');
    var tit = document.querySelector('#modalResumoHist h3');
    var modal = document.getElementById('modalResumoHist');
    if (!corpo || !modal || !id) return;
    if (kind === 'vd') {
        var o = (db.orcamentos || []).find(function (x) { return x && String(x.id) === String(id); });
        if (!o) { toast('Documento não encontrado.'); return; }
        if (tit) tit.textContent = '📊 Serviço deste documento';
        if (hint) hint.textContent = 'Peças e mão de obra lançadas neste documento.';
        corpo.innerHTML = htmlResumoVendaHistorico(o);
    } else {
        var a = (db.atendimentos || []).find(function (x) { return x && String(x.id) === String(id); });
        if (!a && typeof acharAtendimentoPorId === 'function') a = acharAtendimentoPorId(id);
        if (!a) { toast('OS não encontrada.'); return; }
        if (tit) tit.textContent = '📊 Serviço realizado nesta OS';
        if (hint) hint.textContent = 'Peças e mão de obra desta ordem de serviço.';
        corpo.innerHTML = htmlResumoOsHistorico(a, db);
    }
    modal.classList.add('aberto');
}

function fecharResumoGeralHistorico() {
    var modal = document.getElementById('modalResumoHist');
    if (modal) modal.classList.remove('aberto');
}

var HOLD_RESUMO_MS = 2000;

function alvoHoldEhAcao(t) {
    return !!(t && t.closest && t.closest('.actions, .cx-acoes-cell, .cx-opcoes-wrap, button, select, a, input, label'));
}

function fecharMenuServicoRealizado() {
    var m = document.getElementById('menuServicoRealizado');
    if (m) m.hidden = true;
}

function abrirMenuServicoRealizado(ev, kind, id) {
    var m = document.getElementById('menuServicoRealizado');
    if (!m || !id) return;
    ev.preventDefault();
    ev.stopPropagation();
    m.setAttribute('data-hist-kind', kind || 'os');
    m.setAttribute('data-hist-id', id);
    m.hidden = false;
    var x = ev.clientX || 12;
    var y = ev.clientY || 12;
    m.style.left = x + 'px';
    m.style.top = y + 'px';
    requestAnimationFrame(function () {
        var r = m.getBoundingClientRect();
        if (r.right > window.innerWidth - 8) m.style.left = Math.max(8, window.innerWidth - r.width - 8) + 'px';
        if (r.bottom > window.innerHeight - 8) m.style.top = Math.max(8, window.innerHeight - r.height - 8) + 'px';
    });
}

function ligarToqueResumo(el, onHold) {
    if (!el || el.getAttribute('data-hold-resumo')) return;
    el.setAttribute('data-hold-resumo', '1');
    var timer = null;
    var startX = 0;
    var startY = 0;
    function limpa() {
        if (timer) { clearTimeout(timer); timer = null; }
        el.classList.remove('hold-aguardando');
    }
    function dispara() {
        timer = null;
        el.classList.remove('hold-aguardando');
        if (typeof onHold === 'function') onHold();
    }
    el.addEventListener('touchstart', function (e) {
        if (alvoHoldEhAcao(e.target)) { limpa(); return; }
        window._holdResumoToqueEm = Date.now();
        limpa();
        var t = e.touches && e.touches[0];
        startX = t ? t.clientX : 0;
        startY = t ? t.clientY : 0;
        el.classList.add('hold-aguardando');
        timer = setTimeout(dispara, HOLD_RESUMO_MS);
    }, { passive: true });
    el.addEventListener('touchend', limpa);
    el.addEventListener('touchcancel', limpa);
    el.addEventListener('touchmove', function (e) {
        if (!timer) return;
        var t = e.touches && e.touches[0];
        if (!t) return;
        if (Math.abs(t.clientX - startX) > 28 || Math.abs(t.clientY - startY) > 28) limpa();
    }, { passive: true });
}

function ligarHoldResumoHistorico() {
    document.querySelectorAll('#tabelaAtend tr.hist-linha-hold').forEach(function (tr) {
        if (!tr.getAttribute('data-ctx-resumo')) {
            tr.setAttribute('data-ctx-resumo', '1');
            tr.addEventListener('contextmenu', function (e) {
                if (alvoHoldEhAcao(e.target)) return;
                if (Date.now() - (window._holdResumoToqueEm || 0) < 1200) {
                    e.preventDefault();
                    return;
                }
                abrirMenuServicoRealizado(e, tr.getAttribute('data-hist-kind'), tr.getAttribute('data-hist-id'));
            });
        }
        ligarToqueResumo(tr, function () {
            abrirResumoDocumentoHistorico(tr.getAttribute('data-hist-kind'), tr.getAttribute('data-hist-id'));
        });
    });
}

(function ligarModalResumoHist() {
    var m = document.getElementById('modalResumoHist');
    var b = document.getElementById('btnResumoHistFechar');
    if (b) b.addEventListener('click', fecharResumoGeralHistorico);
    if (m) m.addEventListener('click', function (e) {
        if (e.target === m) fecharResumoGeralHistorico();
    });
    var menu = document.getElementById('menuServicoRealizado');
    var btnMenu = document.getElementById('btnMenuMostrarServico');
    if (btnMenu) {
        btnMenu.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            var kind = menu ? menu.getAttribute('data-hist-kind') : 'os';
            var id = menu ? menu.getAttribute('data-hist-id') : '';
            fecharMenuServicoRealizado();
            abrirResumoDocumentoHistorico(kind, id);
        });
    }
    document.addEventListener('click', function () { fecharMenuServicoRealizado(); });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') fecharMenuServicoRealizado();
    });
    var main = document.querySelector('.main');
    if (main) main.addEventListener('scroll', fecharMenuServicoRealizado, { passive: true });
})();

/* ---------- Receber OS (total, desconto, parcial, formas mistas) ---------- */
var receberOsIdAtual = null;

function nRecOs(id) {
    var el = document.getElementById(id);
    return Number(el && el.value) || 0;
}

function fecharModalReceberOs() {
    receberOsIdAtual = null;
    var m = document.getElementById('modalReceberOs');
    if (m) m.classList.remove('aberto');
}

/** Editar a saída da OS não move competência das parciais já recebidas. */
function moverLancamentosOsParaData(atId, ymdSaida, ymdPagNovo) {
    var dSaida = dataISODia(ymdSaida);
    if (!atId || !dSaida) return 0;
    var agora = new Date().toISOString();
    var n = 0;
    function ajustar(dbx, comPendentes) {
        var mudou = false;
        ['caixa', 'caixaBanco'].forEach(function (k) {
            (dbx[k] || []).forEach(function (l) {
                if (!l || l.tipo !== 'entrada' || String(l.atendimentoId || '') !== String(atId)) return;
                if (l.osResumo && l.osResumo.saida !== dSaida) {
                    l.osResumo.saida = dSaida;
                    l.atualizadoEm = agora;
                    mudou = true;
                }
            });
        });
        if (comPendentes) {
            (dbx.pendentes || []).forEach(function (p) {
                if (!p || p.status === 'pago' || String(p.atendimentoId || '') !== String(atId)) return;
                p.criadoEm = isoComDataLocal(dSaida);
                p.atualizadoEm = agora;
                mudou = true;
            });
        }
        return mudou;
    }
    var main = carregarMain();
    if (ajustar(main, true)) {
        salvarMain(main);
        n += 1;
    }
    var int = carregarInternoRaw();
    if (ajustar(int, true)) {
        salvarInternoRaw(int);
        n += 1;
    }
    if (n && typeof agendarSyncAutomatico === 'function') agendarSyncAutomatico('salvar');
    return n;
}

function atualizarTelasAposCaixaOs() {
    renderHistorico();
    renderCaixa();
    renderCaixaBanco();
    renderPendentes();
    renderRelatorioCaixa();
    renderRelatorioOficina();
    var dbK = typeof carregarMain === 'function' ? carregarMain() : carregar();
    atualizarKPIs(dbK);
    if (typeof renderCarrosEmAberto === 'function') renderCarrosEmAberto(dbK);
}

var datasOsIdAtual = null;

function abrirModalDatasOs(atId) {
    if (typeof recusarAcaoFuncionario === 'function' && recusarAcaoFuncionario('Funcionário não altera recebimento.')) return;
    var info = obterAtendimentoParaReceber(atId);
    if (!info || !info.a) {
        toast('OS não encontrada.');
        return;
    }
    var a = info.a;
    datasOsIdAtual = atId;
    var res = document.getElementById('datasOsResumo');
    if (res) {
        res.innerHTML = '<strong>' + esc(nomeAtendimento(info.db, a)) + '</strong> — ' + esc(a.carro || '—') +
            ' · Placa <strong>' + esc((a.placa || '—').toUpperCase()) + '</strong>' +
            (a.entrada ? ' · Entrou ' + esc(fmtData(a.entrada)) : '');
    }
    document.getElementById('datasOsPag').value = dataISODia(a.recebidoEm) || hojeISO();
    document.getElementById('datasOsSaida').value = dataISODia(a.saida) || dataISODia(a.recebidoEm) || hojeISO();
    document.getElementById('modalDatasOs').classList.add('aberto');
}

function fecharModalDatasOs() {
    datasOsIdAtual = null;
    var m = document.getElementById('modalDatasOs');
    if (m) m.classList.remove('aberto');
}

function salvarDatasOs() {
    if (typeof recusarAcaoFuncionario === 'function' && recusarAcaoFuncionario('Funcionário não altera recebimento.')) return;
    if (!datasOsIdAtual) return;
    var dPag = dataISODia(document.getElementById('datasOsPag').value);
    var dSai = dataISODia(document.getElementById('datasOsSaida').value);
    if (!dPag || !dSai) {
        toast('Informe as duas datas.');
        return;
    }
    var info = obterAtendimentoParaReceber(datasOsIdAtual);
    if (!info || !info.a) {
        toast('OS não encontrada.');
        fecharModalDatasOs();
        return;
    }
    var a = info.a;
    var pagAntes = dataISODia(a.recebidoEm);
    var pagIso = isoComDataLocal(dPag);
    a.recebidoEm = pagIso;
    a.saida = dSai;
    a.atualizadoEm = new Date().toISOString();
    var ix = (info.db.atendimentos || []).findIndex(function (x) { return x && String(x.id) === String(a.id); });
    if (ix >= 0) info.db.atendimentos[ix] = a;
    if (info.viaMain) salvarMain(info.db);
    else salvar(info.db);
    moverLancamentosOsParaData(a.id, dSai, null);
    if (dPag && dPag !== pagAntes && typeof editarDataPagamentoLancamento === 'function') {
        var lancsOs = [];
        function coletarLancOs(dbx) {
            ['caixa', 'caixaBanco'].forEach(function (k) {
                (dbx[k] || []).forEach(function (l) {
                    if (!l || l.tipo !== 'entrada' || String(l.atendimentoId || '') !== String(a.id)) return;
                    if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(l)) return;
                    lancsOs.push(l);
                });
            });
        }
        coletarLancOs(typeof carregarMain === 'function' ? carregarMain() : {});
        if (typeof carregarInternoRaw === 'function') coletarLancOs(carregarInternoRaw());
        if (lancsOs.length === 1) editarDataPagamentoLancamento(lancsOs[0].id, dPag);
    }
    if (typeof agendarSyncAutomatico === 'function') agendarSyncAutomatico('salvar');
    fecharModalDatasOs();
    atualizarTelasAposCaixaOs();
    toast('Datas atualizadas: pago em ' + fmtData(dPag) + ' · saída ' + fmtData(dSai) + '.');
}

function editarDataPagamentoLancamento(lancId, novaData) {
    var ymd = dataISODia(novaData) || ((typeof dataLocalSaoPaulo === 'function') ? dataLocalSaoPaulo(novaData) : '');
    if (!lancId || !ymd) return { ok: false, erro: 'Informe o lançamento e a data.' };
    var packs = [];
    if (typeof carregarMain === 'function' && typeof salvarMain === 'function') {
        packs.push({ db: carregarMain(), save: salvarMain });
    }
    if (typeof carregarInternoRaw === 'function' && typeof salvarInternoRaw === 'function') {
        packs.push({ db: carregarInternoRaw(), save: salvarInternoRaw });
    }
    var lanc = null;
    var packHit = null;
    packs.forEach(function (p) {
        if (lanc || typeof alterarCompetenciaLancamento !== 'function') return;
        var r = alterarCompetenciaLancamento(p.db, lancId, ymd);
        if (r && r.ok) {
            lanc = r.lancamento;
            packHit = p;
        }
    });
    if (!lanc) return { ok: false, erro: 'Lançamento não encontrado.' };
    var recId = lanc.recebimentoId;
    var atId = lanc.atendimentoId;
    var vdId = lanc.vendaId || lanc.orcamentoId;
    var emIso = (typeof isoComDataLocal === 'function') ? isoComDataLocal(ymd) : (ymd + 'T12:00:00.000');
    packs.forEach(function (p) {
        var mudou = p === packHit;
        if (atId && recId) {
            (p.db.atendimentos || []).forEach(function (doc) {
                if (!doc || String(doc.id) !== String(atId)) return;
                (doc.recebimentos || []).forEach(function (r) {
                    if (r && String(r.id) === String(recId)) {
                        r.em = emIso;
                        mudou = true;
                    }
                });
            });
        }
        if (vdId && recId) {
            (p.db.orcamentos || []).forEach(function (doc) {
                if (!doc || String(doc.id) !== String(vdId)) return;
                (doc.recebimentos || []).forEach(function (r) {
                    if (r && String(r.id) === String(recId)) {
                        r.em = emIso;
                        mudou = true;
                    }
                });
            });
        }
        if (mudou) p.save(p.db);
    });
    if (typeof agendarSyncAutomatico === 'function') agendarSyncAutomatico('salvar');
    return { ok: true, lancamento: lanc };
}
window.editarDataPagamentoLancamento = editarDataPagamentoLancamento;
window.abrirModalDatasOs = abrirModalDatasOs;

var osSemValorIdAtual = null;

function abrirModalOsSemValor(atId) {
    var info = obterAtendimentoParaReceber(atId);
    if (!info || !info.a) {
        toast('OS não encontrada.');
        return;
    }
    var a = info.a;
    osSemValorIdAtual = atId;
    var res = document.getElementById('osSemValorResumo');
    if (res) {
        res.innerHTML = '<strong>' + esc(nomeAtendimento(info.db, a)) + '</strong> — ' + esc(a.carro || '—') +
            ' · Placa <strong>' + esc((a.placa || '—').toUpperCase()) + '</strong>';
    }
    var dest = document.getElementById('osSemValorDestino');
    if (dest) dest.value = a.canalRecebimento === 'interno' ? 'interno' : 'normal';
    document.getElementById('osSemValorData').value = dataISODia(a.saida) || hojeISO();
    document.getElementById('modalOsSemValor').classList.add('aberto');
}

function fecharModalOsSemValor() {
    osSemValorIdAtual = null;
    var m = document.getElementById('modalOsSemValor');
    if (m) m.classList.remove('aberto');
}

function lancarOsSemValor(tipo) {
    if (!osSemValorIdAtual) return;
    var info = obterAtendimentoParaReceber(osSemValorIdAtual);
    if (!info || !info.a) {
        toast('OS não encontrada.');
        fecharModalOsSemValor();
        return;
    }
    var a = info.a;
    var ehGarantia = tipo === 'garantia';
    var rotulo = ehGarantia ? 'Garantia' : 'Venda R$ 0';
    var dest = (document.getElementById('osSemValorDestino') && document.getElementById('osSemValorDestino').value) || 'normal';
    var dSai = dataISODia(document.getElementById('osSemValorData').value) || hojeISO();
    var iso = isoComDataLocal(dSai);
    var nome = nomeAtendimento(info.db, a);
    var placa = (a.placa || '—').toUpperCase();
    a.totalBruto = 0;
    a.total = 0;
    a.valorRecebido = 0;
    a.saldoAberto = 0;
    a.recebimentos = [];
    a.statusPagamento = 'PAGO';
    a.formaPagamento = rotulo;
    a.tipoLancamento = ehGarantia ? 'GARANTIA' : 'VENDA';
    a.ehGarantia = ehGarantia;
    a.canalRecebimento = dest === 'interno' ? 'interno' : 'oficial';
    a.recebidoEm = iso;
    a.saida = dSai;
    a.status = 'Entregue';
    a.enviadoAoCaixa = true;
    a.atualizadoEm = new Date().toISOString();
    var ix = (info.db.atendimentos || []).findIndex(function (x) { return x && String(x.id) === String(a.id); });
    if (ix >= 0) info.db.atendimentos[ix] = a;
    if (info.viaMain) salvarMain(info.db);
    else salvar(info.db);

    var canalAntes = canalVendas;
    canalVendas = dest === 'interno' ? 'interno' : 'normal';
    var dbCx = carregar();
    if (!dbCx.caixa) dbCx.caixa = [];
    var jaTem = dbCx.caixa.some(function (l) {
        return l && l.tipo === 'entrada' && String(l.atendimentoId || '') === String(a.id);
    });
    if (!jaTem) {
        dbCx.caixa.push({
            id: uid(),
            tipo: 'entrada',
            descricao: (ehGarantia ? 'GARANTIA' : 'Venda sem valor') + ' OS ' + placa + ' — ' + nome,
            valor: 0,
            forma: rotulo,
            conta: 'balcao',
            garantia: ehGarantia,
            atendimentoId: a.id,
            osResumo: {
                cliente: nome,
                placa: placa,
                carro: a.carro || '',
                totalOs: 0,
                entrada: a.entrada || a.criadoEm || '',
                saida: dSai
            },
            pagoEm: dSai,
            data: dSai,
            competencia: dSai,
            criadoEm: new Date().toISOString()
        });
    }
    salvar(dbCx);
    canalVendas = canalAntes;
    atualizarBadgeCanal();
    fecharModalOsSemValor();
    atualizarTelasAposCaixaOs();
    toast('OS lançada no caixa como ' + (ehGarantia ? 'GARANTIA' : 'VENDA (R$ 0,00)') + ' em ' + fmtData(dSai) + '.');
}

function obterAtendimentoParaReceber(id) {
    var atual = carregar();
    var a = (atual.atendimentos || []).find(function (x) { return x && String(x.id) === String(id); });
    if (a) return { db: atual, a: a, viaMain: canalVendas !== 'interno' };
    var main = carregarMain();
    a = (main.atendimentos || []).find(function (x) { return x && String(x.id) === String(id); });
    if (a) return { db: main, a: a, viaMain: true };
    return null;
}

function brutoOrcamentoOs(a) {
    if (!a) return 0;
    if (a.totalBruto != null && Number(a.totalBruto) > 0) return Number(a.totalBruto) || 0;
    if (typeof totaisItens === 'function' && a.itens && a.itens.length) {
        var t = totaisItens(a.itens);
        if (t && t.total > 0) return t.total;
    }
    return Number(a.total) || 0;
}

function lerSplitsReceberOs() {
    var campos = [
        { id: 'recOsDinheiro', forma: 'Dinheiro', caixa: true },
        { id: 'recOsPix', forma: 'PIX', caixa: true },
        { id: 'recOsDebito', forma: 'Cartão de Débito', caixa: true },
        { id: 'recOsCredito', forma: 'Cartão de Crédito', caixa: true }
    ];
    var out = [];
    campos.forEach(function (c) {
        var v = nRecOs(c.id);
        if (v > 0) out.push({ forma: c.forma, valor: +v.toFixed(2), caixa: c.caixa });
    });
    return out;
}

function calcRecOsTotais() {
    var info = receberOsIdAtual ? obterAtendimentoParaReceber(receberOsIdAtual) : null;
    var a = info && info.a;
    var bruto = a ? brutoOrcamentoOs(a) : 0;
    var descR = nRecOs('recOsDescReais');
    var descP = nRecOs('recOsDescPerc');
    var totalFinal = typeof totalAposDescontoOs === 'function'
        ? totalAposDescontoOs(bruto, descR, descP)
        : Math.max(0, bruto - descR);
    var ja = Number(a && a.valorRecebido) || 0;
    var splits = lerSplitsReceberOs();
    var agora = splits.reduce(function (s, r) { return s + r.valor; }, 0);
    var recebido = +(ja + agora).toFixed(2);
    var aberto = Math.max(0, +(totalFinal - recebido).toFixed(2));
    var setTxt = function (id, txt) {
        var el = document.getElementById(id);
        if (el) el.textContent = txt;
    };
    setTxt('recOsTotalBruto', moeda(bruto));
    setTxt('recOsTotalFinal', moeda(totalFinal));
    setTxt('recOsRecebido', moeda(agora));
    setTxt('recOsAberto', moeda(aberto));
    return {
        bruto: bruto,
        descR: descR,
        descP: descP,
        totalFinal: totalFinal,
        jaRecebido: ja,
        agora: agora,
        recebido: recebido,
        aberto: aberto,
        splits: splits,
        boleto: nRecOs('recOsBoleto'),
        boletoDias: nRecOs('recOsBoletoDias')
    };
}

function limparCamposFormaReceberOs() {
    ['recOsDinheiro', 'recOsPix', 'recOsDebito', 'recOsCredito', 'recOsBoleto'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.value = '';
    });
}

function marcarFormaReceberOs(campoId) {
    document.querySelectorAll('#recOsFormas [data-rec-forma]').forEach(function (b) {
        var v = b.getAttribute('data-rec-forma') || '';
        b.classList.toggle('ativa', v === String(campoId || ''));
    });
}

function preencherFormaReceberOs(campoId) {
    var tot = calcRecOsTotais();
    var falta = Math.max(0, +((tot.totalFinal - tot.jaRecebido).toFixed(2)));
    limparCamposFormaReceberOs();
    if (campoId) {
        var el = document.getElementById(campoId);
        if (el) el.value = falta.toFixed(2);
        if (campoId === 'recOsBoleto') {
            var dias = document.getElementById('recOsBoletoDias');
            if (dias && !(Number(dias.value) > 0)) dias.value = '30';
        }
    }
    marcarFormaReceberOs(campoId || '');
    calcRecOsTotais();
}

function abrirModalReceberOs(atendimentoId) {
    if (typeof recusarAcaoFuncionario === 'function' && recusarAcaoFuncionario('Funcionário não recebe pagamento.')) return;
    var info = obterAtendimentoParaReceber(atendimentoId);
    if (!info || !info.a) {
        toast('OS não encontrada.');
        return;
    }
    var a = info.a;
    if (String(a.statusPagamento || '').toUpperCase() === 'PAGO') {
        if (confirm('Esta OS já está marcada como PAGA (' + (a.formaPagamento || '—') +
            (a.canalRecebimento === 'interno' ? ' · Modo Interno' : ' · Caixa oficial') + ').\n\n' +
            'Quer alterar a data do pagamento / saída?')) {
            abrirModalDatasOs(atendimentoId);
        }
        return;
    }
    var bruto = brutoOrcamentoOs(a);
    if (!(bruto > 0)) {
        abrirModalOsSemValor(atendimentoId);
        return;
    }
    receberOsIdAtual = atendimentoId;
    var elDtPag = document.getElementById('recOsDataPag');
    if (elDtPag) elDtPag.value = hojeISO();
    var elDtSai = document.getElementById('recOsDataSaida');
    if (elDtSai) elDtSai.value = dataISODia(a.saida) || hojeISO();
    var elMesAnt = document.getElementById('recOsMesAnterior');
    if (elMesAnt) elMesAnt.checked = false;
    var nome = nomeAtendimento(info.db, a);
    document.getElementById('receberOsResumo').innerHTML =
        '<strong>' + esc(nome) + '</strong> — ' + esc(a.carro || '—') +
        ' · Placa <strong>' + esc((a.placa || '—').toUpperCase()) + '</strong>';
    var jaEl = document.getElementById('receberOsJaRec');
    var ja = Number(a.valorRecebido) || 0;
    if (jaEl) {
        if (ja > 0.009) {
            var txtJa = (a.recebimentos || []).map(function (r) {
                return (r.forma || '—') + ' ' + moeda(r.valor);
            }).join(' · ');
            jaEl.style.display = '';
            jaEl.textContent = 'Já recebido: ' + moeda(ja) + (txtJa ? ' (' + txtJa + ')' : '') +
                '. Informe só o valor novo agora.';
        } else {
            jaEl.style.display = 'none';
            jaEl.textContent = '';
        }
    }
    var dest = document.getElementById('recOsDestino');
    if (dest) dest.value = a.canalRecebimento === 'interno' ? 'interno' : 'normal';
    document.getElementById('recOsDescReais').value = a.descontoReais != null ? String(a.descontoReais) : '0';
    document.getElementById('recOsDescPerc').value = a.descontoPerc != null ? String(a.descontoPerc) : '0';
    ['recOsDinheiro', 'recOsPix', 'recOsDebito', 'recOsCredito', 'recOsBoleto'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.value = '';
    });
    var diasEl = document.getElementById('recOsBoletoDias');
    if (diasEl) diasEl.value = a.boletoDias != null ? String(a.boletoDias) : '';
    calcRecOsTotais();
    marcarFormaReceberOs('');
    document.getElementById('modalReceberOs').classList.add('aberto');
}

function confirmarRecebimentoOs() {
    if (typeof recusarAcaoFuncionario === 'function' && recusarAcaoFuncionario('Funcionário não recebe pagamento.')) return;
    if (!receberOsIdAtual) return;
    var info = obterAtendimentoParaReceber(receberOsIdAtual);
    if (!info || !info.a) {
        toast('OS não encontrada.');
        fecharModalReceberOs();
        return;
    }
    var a = info.a;
    if (String(a.statusPagamento || '').toUpperCase() === 'PAGO') {
        alert('Esta OS já foi recebida.');
        fecharModalReceberOs();
        renderHistorico();
        return;
    }
    var tot = calcRecOsTotais();
    if (!(tot.bruto > 0)) {
        toast('OS sem valor.');
        return;
    }
    if (typeof recebimentoOsExcedeSaldo === 'function' &&
        recebimentoOsExcedeSaldo(tot.totalFinal, tot.jaRecebido, tot.agora)) {
        var faltaRec = Math.max(0, +(tot.totalFinal - tot.jaRecebido).toFixed(2));
        alert('O valor recebido (' + moeda(tot.agora) + ') é maior que o saldo em aberto (' +
            moeda(faltaRec) + '). O recebimento não foi lançado no caixa.');
        return;
    }
    var dest = (document.getElementById('recOsDestino') && document.getElementById('recOsDestino').value) || 'normal';
    var ehBoleto = tot.boleto > 0.009 || tot.boletoDias > 0;
    var boletoDias = tot.boletoDias > 0 ? tot.boletoDias : ((ehBoleto || tot.aberto > 0.009) ? 30 : 0);
    var nome = nomeAtendimento(info.db, a);
    var placa = (a.placa || '—').toUpperCase();
    var agoraIso = new Date().toISOString();
    var dataPag = dataISODia(document.getElementById('recOsDataPag') && document.getElementById('recOsDataPag').value) || hojeISO();
    var dataSaida = dataISODia(document.getElementById('recOsDataSaida') && document.getElementById('recOsDataSaida').value) ||
        dataISODia(a.saida) || hojeISO();
    var mesAnt = !!(document.getElementById('recOsMesAnterior') && document.getElementById('recOsMesAnterior').checked);
    if (mesAnt) {
        var dAnt = (typeof ultimoDiaMesAnteriorISO === 'function') ? ultimoDiaMesAnteriorISO(hojeISO()) : dataPag;
        var ymHoje = hojeISO().slice(0, 7);
        if (!dataPag || dataPag.slice(0, 7) >= ymHoje) dataPag = dAnt;
        if (!dataSaida || dataSaida.slice(0, 7) >= ymHoje) dataSaida = dAnt;
    }
    var pagIso = isoComDataLocal(dataPag);
    var recs = (a.recebimentos || []).slice();
    var splitsComId = tot.splits.map(function (r) {
        return { id: uid(), forma: r.forma, valor: r.valor, em: pagIso };
    });
    splitsComId.forEach(function (r) {
        recs.push(r);
    });
    var formas = recs.map(function (r) { return r.forma; });
    if (ehBoleto && formas.indexOf('Boleto') < 0) formas.push('Boleto');
    var status = 'PENDENTE';
    if (tot.aberto < 0.01) status = 'PAGO';
    else if (tot.recebido > 0.009) status = 'PARCIAL';
    var venc = (typeof somarDiasISO === 'function')
        ? somarDiasISO(dataPag, boletoDias || 0)
        : dataPag;

    a.totalBruto = tot.bruto;
    a.descontoReais = tot.descR;
    a.descontoPerc = tot.descP;
    a.total = tot.totalFinal;
    a.valorRecebido = tot.recebido;
    a.saldoAberto = tot.aberto;
    a.recebimentos = recs;
    a.statusPagamento = status;
    a.formaPagamento = formas.filter(function (v, i, arr) { return arr.indexOf(v) === i; }).join(' + ');
    a.canalRecebimento = dest === 'interno' ? 'interno' : 'oficial';
    a.ehBoleto = ehBoleto;
    a.boletoDias = boletoDias;
    a.dataVencimento = venc;
    a.recebidoEm = pagIso;
    a.atualizadoEm = agoraIso;
    a.enviadoAoCaixa = true;
    a.saida = dataSaida;
    if (status === 'PAGO') {
        if ((a.status || '') !== 'Entregue') a.status = 'Entregue';
    } else if ((a.status || '') !== 'Entregue') {
        a.status = 'Pronto';
    }
    var ix = (info.db.atendimentos || []).findIndex(function (x) { return x && String(x.id) === String(a.id); });
    if (ix >= 0) info.db.atendimentos[ix] = a;
    if (info.viaMain) salvarMain(info.db);
    else salvar(info.db);

    var canalAntes = canalVendas;
    canalVendas = dest === 'interno' ? 'interno' : 'normal';
    var dbCx = carregar();
    splitsComId.forEach(function (r) {
        var lanc = {
            id: uid(),
            recebimentoId: r.id,
            tipo: 'entrada',
            descricao: 'Recebimento OS ' + placa + ' — ' + nome + ' (' + r.forma + ')',
            valor: r.valor,
            forma: r.forma,
            conta: formaPagamentoEhDigital(r.forma) ? 'banco' : 'balcao',
            atendimentoId: a.id,
            osResumo: {
                cliente: nome,
                placa: placa,
                carro: a.carro || '',
                totalOs: tot.totalFinal,
                entrada: a.entrada || a.criadoEm || '',
                saida: dataSaida
            },
            pagoEm: dataPag,
            data: dataPag,
            competencia: dataPag,
            competenciaMesAnterior: mesAnt || dataPag.slice(0, 7) < hojeISO().slice(0, 7),
            criadoEm: agoraIso
        };
        if (formaPagamentoEhDigital(r.forma)) {
            if (!dbCx.caixaBanco) dbCx.caixaBanco = [];
            dbCx.caixaBanco.push(lanc);
        } else {
            if (!dbCx.caixa) dbCx.caixa = [];
            dbCx.caixa.push(lanc);
        }
    });
    if (!dbCx.pendentes) dbCx.pendentes = [];
    var placaPend = String(placa || '').toUpperCase().replace(/\s+/g, '').replace(/[^A-Z0-9]/g, '');
    var outrasAbertasMesmaPlaca = (dbCx.atendimentos || []).some(function (x) {
        if (!x || String(x.id) === String(a.id)) return false;
        if (String(x.placa || '').toUpperCase().replace(/\s+/g, '').replace(/[^A-Z0-9]/g, '') !== placaPend) return false;
        return String(x.statusPagamento || '').toUpperCase() !== 'PAGO' &&
            (typeof saldoAbertoAtendimento === 'function' ? saldoAbertoAtendimento(x) > 0.009 : true);
    });
    dbCx.pendentes = dbCx.pendentes.filter(function (p) {
        if (!p) return false;
        var bateId = String(p.atendimentoId || '') === String(a.id);
        var batePlacaOrf = !p.atendimentoId && !p.vendaId && placaPend.length >= 4 &&
            String(p.descricao || '').toUpperCase().indexOf(placaPend) >= 0 && !outrasAbertasMesmaPlaca;
        if (!bateId && !batePlacaOrf) return true;
        if (canalVendas !== 'interno' && typeof marcarExcluido === 'function') marcarExcluido(dbCx, 'pendentes', p.id);
        return false;
    });
    if (tot.aberto > 0.009) {
        dbCx.pendentes.push({
            id: uid(),
            cliente: nome,
            clienteId: a.clienteId || null,
            descricao: 'OS ' + placa,
            valor: +tot.aberto.toFixed(2),
            vencimento: venc,
            status: 'aberto',
            atendimentoId: a.id,
            formaPrevista: ehBoleto ? 'Boleto' : (formas.join(' + ') || ''),
            ehBoleto: ehBoleto,
            criadoEm: isoComDataLocal(dataSaida)
        });
    }
    salvar(dbCx);
    canalVendas = canalAntes;
    atualizarBadgeCanal();
    moverLancamentosOsParaData(a.id, dataSaida, null);

    var destinoTxt = dest === 'interno' ? 'Modo Interno' : 'Caixa / Relatórios (oficial)';
    fecharModalReceberOs();
    if (dest !== 'interno') sincronizarOficinaNoCaixaEmpresa();
    renderHistorico();
    renderCaixa();
    renderCaixaBanco();
    renderPendentes();
    renderRelatorioCaixa();
    renderRelatorioOficina();
    atualizarKPIs(typeof carregarMain === 'function' ? carregarMain() : carregar());
    if (typeof renderCarrosEmAberto === 'function') {
        renderCarrosEmAberto(typeof carregarMain === 'function' ? carregarMain() : carregar());
    }
    var msgStatus = status === 'PAGO'
        ? 'OS baixada (pago).'
        : (status === 'PARCIAL'
            ? 'Parcial: ' + moeda(tot.aberto) + ' foi para Contas a receber.'
            : 'Valor em aberto foi para Contas a receber.');
    toast(msgStatus);
    alert(
        (status === 'PAGO' ? '✅ Pagamento total registrado!\n\n' : '✅ Recebimento registrado!\n\n') +
        'OS: ' + placa + ' — ' + nome + '\n' +
        'Total: ' + moeda(tot.totalFinal) + '\n' +
        'Recebido agora: ' + moeda(tot.agora) + '\n' +
        (tot.recebido > tot.agora ? 'Total já recebido: ' + moeda(tot.recebido) + '\n' : '') +
        (tot.aberto > 0.009 ? 'Em aberto (Contas a receber): ' + moeda(tot.aberto) + '\n' : '') +
        'Formas: ' + (a.formaPagamento || '—') + '\n' +
        'Destino: ' + destinoTxt +
        (ehBoleto
            ? '\nBoleto vence em ' + boletoDias + ' dia(s) (' + fmtData(venc) + ')'
            : (tot.aberto > 0.009 ? '\nEm aberto vence em ' + boletoDias + ' dia(s) (' + fmtData(venc) + ')' : ''))
    );
    if (tot.aberto > 0.009 && dest !== 'interno') irParaContasReceber();
}

function irParaContasReceber() {
    if (typeof irParaPastaInicio === 'function') irParaPastaInicio('pendentes');
    else if (typeof abrirPainel === 'function') abrirPainel('painelPendentes');
}

var alertaVencidosItensAtuais = [];

function acharPendenteAlerta(item) {
    if (!item) return null;
    var db = (typeof carregarMain === 'function') ? carregarMain() : carregar();
    return (db.pendentes || []).find(function (p) {
        if (!p || p.status === 'pago' || p.status === 'cancelado') return false;
        if (item.pendenteId && String(p.id) === String(item.pendenteId)) return true;
        if (item.osId && String(p.atendimentoId || '') === String(item.osId)) return true;
        if (item.vendaId && String(p.vendaId || '') === String(item.vendaId)) return true;
        return false;
    }) || null;
}

function abrirNotaAlertaVencido(item) {
    if (!item) return;
    if (item.osId && typeof abrirNota === 'function') {
        abrirNota(item.osId);
        return;
    }
    if (item.vendaId && typeof abrirDocumentoVenda === 'function') {
        abrirDocumentoVenda(item.vendaId);
        return;
    }
    if (typeof irParaContasReceber === 'function') irParaContasReceber();
    else if (typeof irParaPastaInicio === 'function') irParaPastaInicio('pendentes');
}

function itemAlertaDeBotao(b) {
    if (!b) return null;
    return {
        osId: b.getAttribute('data-alerta-os') || '',
        vendaId: b.getAttribute('data-alerta-vd') || '',
        pendenteId: b.getAttribute('data-alerta-pd') || ''
    };
}

function receberAlertaVencido(item) {
    if (!item) return;
    if (item.osId && typeof abrirModalReceberOs === 'function') {
        abrirModalReceberOs(item.osId);
        return;
    }
    if (item.vendaId && typeof editarDocumentoVenda === 'function') {
        editarDocumentoVenda(item.vendaId);
        toast('Dê baixa nesta venda: informe o recebido e salve.');
        return;
    }
    var p = acharPendenteAlerta(item);
    if (p && p.atendimentoId && typeof abrirModalReceberOs === 'function') {
        abrirModalReceberOs(p.atendimentoId);
        return;
    }
    if (p && typeof irParaContasReceber === 'function') {
        irParaContasReceber();
        toast('Receba esta conta em Contas a receber.');
        return;
    }
    if (typeof irParaContasReceber === 'function') irParaContasReceber();
}

function renderAlertaVencidos30(db) {
    var el = document.getElementById('alertaVencidos30');
    if (!el) return;
    db = db || carregarMain();
    var hojeAl = (typeof hojeISO === 'function') ? hojeISO() : new Date().toISOString().slice(0, 10);
    function atrasoDias(venc) {
        if (!venc) return null;
        var d = new Date(String(venc).slice(0, 10) + 'T12:00:00');
        if (isNaN(d.getTime())) return null;
        var hoje = new Date();
        hoje.setHours(12, 0, 0, 0);
        return Math.floor((hoje.getTime() - d.getTime()) / 86400000);
    }
    var itens = [];
    var vistos = {};
    function add(chave, txt, venc, aberto, extra) {
        if (!(aberto > 0.009)) return;
        var dias = atrasoDias(venc || hojeAl);
        if (dias == null || dias < 0) return;
        if (chave && vistos[chave]) return;
        if (chave) vistos[chave] = true;
        extra = extra || {};
        itens.push({
            txt: txt,
            venc: venc,
            aberto: aberto,
            dias: dias,
            osId: extra.osId || '',
            vendaId: extra.vendaId || '',
            pendenteId: extra.pendenteId || '',
            cliente: extra.cliente || ''
        });
    }
    (db.atendimentos || []).forEach(function (a) {
        if (!a || !a.id) return;
        if (String(a.status || '') === 'Agendado') return;
        var aberto = typeof saldoAbertoAtendimento === 'function' ? saldoAbertoAtendimento(a) : 0;
        if (!(aberto > 0.009)) return;
        var nome = a.clienteNome || (typeof nomeAtendimento === 'function' ? nomeAtendimento(db, a) : '') || '—';
        add(
            'os:' + a.id,
            'OS ' + ((a.placa || '').toUpperCase()) + ' · ' + nome,
            a.dataVencimento || hojeAl,
            aberto,
            { osId: a.id, cliente: nome }
        );
    });
    (db.orcamentos || []).forEach(function (o) {
        if (!o || !o.id) return;
        var aberto = typeof saldoAbertoVendaDoc === 'function' ? saldoAbertoVendaDoc(o) : 0;
        if (!(aberto > 0.009)) return;
        add(
            'vd:' + o.id,
            (o.tipo || 'Doc') + ' Nº ' + (o.numero || '') + (o.clienteNome ? ' · ' + o.clienteNome : ''),
            o.dataVencimento || o.dataEmissao || hojeAl,
            aberto,
            { vendaId: o.id, cliente: o.clienteNome || '' }
        );
    });
    (db.pendentes || []).forEach(function (p) {
        if (!p || p.status === 'pago' || p.status === 'cancelado') return;
        var osIdPd = p.atendimentoId || '';
        var vdIdPd = p.vendaId || '';
        if (osIdPd) {
            if (vistos['os:' + osIdPd]) return;
            var osP = (db.atendimentos || []).find(function (x) { return x && String(x.id) === String(osIdPd); });
            if (osP && typeof saldoAbertoAtendimento === 'function' && !(saldoAbertoAtendimento(osP) > 0.009)) return;
        }
        if (vdIdPd) {
            if (vistos['vd:' + vdIdPd]) return;
            var vdP = (db.orcamentos || []).find(function (x) { return x && String(x.id) === String(vdIdPd); });
            if (vdP && typeof saldoAbertoVendaDoc === 'function' && !(saldoAbertoVendaDoc(vdP) > 0.009)) return;
        }
        if (!osIdPd && !vdIdPd) {
            var mPl = String(p.descricao || '').match(/^os\s+([a-z0-9]+)/i);
            var plPd = mPl ? String(mPl[1] || '').toUpperCase() : '';
            if (plPd && plPd !== 'SEM') {
                var mesmasPlAl = (db.atendimentos || []).filter(function (x) {
                    return x && String(x.placa || '').toUpperCase().replace(/\s+/g, '') === plPd;
                });
                var abertasPl = mesmasPlAl.filter(function (x) {
                    return typeof saldoAbertoAtendimento === 'function' ? saldoAbertoAtendimento(x) > 0.009 : true;
                });
                if (mesmasPlAl.length && !abertasPl.length) return;
                if (abertasPl.length === 1) {
                    osIdPd = abertasPl[0].id;
                    if (vistos['os:' + osIdPd]) return;
                }
            }
        }
        var chave = osIdPd ? 'os:' + osIdPd : (vdIdPd ? 'vd:' + vdIdPd : 'pd:' + p.id);
        var abertoPd = Number(p.valor) || 0;
        if (osIdPd) {
            var osSaldo = (db.atendimentos || []).find(function (x) { return x && String(x.id) === String(osIdPd); });
            if (osSaldo && typeof saldoAbertoAtendimento === 'function') abertoPd = saldoAbertoAtendimento(osSaldo);
        }
        add(chave, (p.cliente || '') + ' · ' + (p.descricao || 'Conta'), p.vencimento || hojeAl, abertoPd, {
            osId: osIdPd,
            vendaId: vdIdPd,
            pendenteId: p.id,
            cliente: p.cliente || ''
        });
    });
    alertaVencidosItensAtuais = itens;
    if (!itens.length) {
        el.style.display = 'none';
        el.innerHTML = '';
        el.classList.remove('alerta-vence-hoje');
        return;
    }
    itens.sort(function (a, b) { return b.dias - a.dias; });
    alertaVencidosItensAtuais = itens;
    var soma = itens.reduce(function (s, x) { return s + x.aberto; }, 0);
    var nHoje = itens.filter(function (x) { return x.dias === 0; }).length;
    var nAtraso = itens.filter(function (x) { return x.dias > 0; }).length;
    var n30 = itens.filter(function (x) { return x.dias >= 30; }).length;
    var partes = [];
    if (nHoje) partes.push(nHoje + ' vence(m) hoje');
    if (nAtraso) partes.push(nAtraso + ' vencida(s)');
    if (n30) partes.push(n30 + ' com mais de 30 dias');
    el.classList.toggle('alerta-vence-hoje', !nAtraso && !!nHoje);
    el.style.display = '';
    var min = !!painelRecolheEstado().vencidas;
    el.classList.toggle('recolhido', min);
    el.innerHTML =
        '<div class="bloco-recolhe-cab">' +
        '<button type="button" class="bloco-recolhe-titulo" id="btnAlertaVencidasAbrir">' +
        '⚠️ ' + partes.join(' · ') + ' · ' + moeda(soma) +
        '</button>' +
        '<button type="button" class="btn btn-recolher" id="btnRecolheVencidas" data-recolher="vencidas">' +
        (min ? 'Maximizar' : 'Minimizar') +
        '</button>' +
        '</div>' +
        '<div class="bloco-recolhe-corpo">' +
        '<div class="alerta-vencidos-lista">' +
        itens.map(function (x) {
            var quando = x.dias === 0 ? 'hoje' : (x.dias + ' dia(s)');
            var attrs = ' data-alerta-os="' + esc(x.osId) + '" data-alerta-vd="' + esc(x.vendaId) +
                '" data-alerta-pd="' + esc(x.pendenteId) + '"';
            return '<div class="alerta-vencido-linha">' +
                '<button type="button" class="alerta-vencido-item"' + attrs +
                ' title="' + esc(x.txt) + '">' +
                esc(x.txt) + ' · ' + moeda(x.aberto) + ' · ' + quando +
                '</button>' +
                '<button type="button" class="btn btn-ok alerta-vencido-rec"' + attrs +
                ' title="Receber ' + esc(x.cliente || x.txt) + '">Receber</button>' +
                '</div>';
        }).join('') +
        '</div>' +
        '<div class="alerta-vencidos-acao">Clique na nota para abrir · Receber dá baixa nesta mesma linha · título abre Contas a receber</div>' +
        '</div>';
    el.onclick = null;
    var btnAbrir = document.getElementById('btnAlertaVencidasAbrir');
    if (btnAbrir) {
        btnAbrir.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            if (typeof irParaPastaInicio === 'function') irParaPastaInicio('pendentes');
            else if (typeof abrirPainel === 'function') abrirPainel('painelPendentes');
        });
    }
    el.querySelectorAll('.alerta-vencido-item').forEach(function (b) {
        b.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            abrirNotaAlertaVencido(itemAlertaDeBotao(b));
        });
    });
    el.querySelectorAll('.alerta-vencido-rec').forEach(function (b) {
        b.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            receberAlertaVencido(itemAlertaDeBotao(b));
        });
    });
    ligarPainelRecolhe(el, 'vencidas');
    if (!window._alertaVencTocado) {
        window._alertaVencTocado = true;
        toast('Atenção: ' + partes.join(', ') + '. Clique na nota para abrir ou em Receber para dar baixa.');
    }
}

document.getElementById('btnReceberOsFechar').addEventListener('click', fecharModalReceberOs);
document.getElementById('modalReceberOs').addEventListener('click', function (e) {
    if (e.target.id === 'modalReceberOs') fecharModalReceberOs();
});
[
    ['btnOsSemValorGarantia', function () { lancarOsSemValor('garantia'); }],
    ['btnOsSemValorVenda', function () { lancarOsSemValor('venda'); }],
    ['btnOsSemValorCancelar', fecharModalOsSemValor],
    ['btnDatasOsSalvar', salvarDatasOs],
    ['btnDatasOsCancelar', fecharModalDatasOs]
].forEach(function (par) {
    var b = document.getElementById(par[0]);
    if (b) b.addEventListener('click', par[1]);
});
['modalOsSemValor', 'modalDatasOs'].forEach(function (mid) {
    var m = document.getElementById(mid);
    if (!m) return;
    m.addEventListener('click', function (e) {
        if (e.target.id !== mid) return;
        if (mid === 'modalOsSemValor') fecharModalOsSemValor();
        else fecharModalDatasOs();
    });
});
var btnRecOsOk = document.getElementById('btnReceberOsConfirmar');
if (btnRecOsOk) btnRecOsOk.addEventListener('click', confirmarRecebimentoOs);
(function ligarRecOsMesAnterior() {
    var ck = document.getElementById('recOsMesAnterior');
    if (!ck || ck._ligado) return;
    ck._ligado = true;
    ck.addEventListener('change', function () {
        var dAnt = (typeof ultimoDiaMesAnteriorISO === 'function') ? ultimoDiaMesAnteriorISO() : '';
        var hoje = (typeof hojeISO === 'function') ? hojeISO() : '';
        var elPag = document.getElementById('recOsDataPag');
        var elSai = document.getElementById('recOsDataSaida');
        if (ck.checked) {
            if (elPag && dAnt) elPag.value = dAnt;
            if (elSai && dAnt) elSai.value = dAnt;
        } else {
            if (elPag && hoje) elPag.value = hoje;
            if (elSai && hoje) elSai.value = hoje;
        }
    });
})();
['recOsDescReais', 'recOsDescPerc', 'recOsDinheiro', 'recOsPix', 'recOsDebito', 'recOsCredito', 'recOsBoleto', 'recOsBoletoDias'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('input', calcRecOsTotais);
});
document.querySelectorAll('#recOsFormas [data-rec-forma]').forEach(function (b) {
    b.addEventListener('click', function () {
        preencherFormaReceberOs(b.getAttribute('data-rec-forma') || '');
    });
});
(function ligarModalRelatorioServicos() {
    var overlay = document.getElementById('modalRelatorioServicos');
    var fechar = document.getElementById('btnRelServFechar');
    var pasta = document.getElementById('btnRelServPasta');
    if (fechar) fechar.addEventListener('click', function () {
        if (overlay) overlay.classList.remove('aberto');
    });
    if (overlay) overlay.addEventListener('click', function (e) {
        if (e.target.id === 'modalRelatorioServicos') overlay.classList.remove('aberto');
    });
    if (pasta) pasta.addEventListener('click', function () {
        if (overlay) overlay.classList.remove('aberto');
        if (typeof irParaPastaInicio === 'function') irParaPastaInicio('entradas');
    });
})();

document.getElementById('buscaAtend').addEventListener('input', renderHistorico);

document.getElementById('btnNotaFechar').addEventListener('click', fecharNota);
document.getElementById('modalNota').addEventListener('click', function (e) {
    if (e.target.id === 'modalNota') fecharNota();
});
document.getElementById('btnNotaPdf').addEventListener('click', async function () {
    var a = atendimentoNotaAtual;
    if (a) {
        var prep = await gerarHtmlClienteOs(a, { perguntarFotos: true });
        if (!prep) return;
    }
    abrirModalImprimirNota();
});
function abrirModalImprimirNota() {
    var html = obterHtmlNotaAtual();
    if (!html) {
        toast('Abra a nota antes de imprimir.');
        return;
    }
    var modal = document.getElementById('modalImprimirNota');
    if (!modal) {
        executarImpressaoHtml(html);
        return;
    }
    modal.classList.add('aberto');
}
function fecharModalImprimirNota() {
    var modal = document.getElementById('modalImprimirNota');
    if (modal) modal.classList.remove('aberto');
}
document.getElementById('btnImpEscolherImprimir').addEventListener('click', function () {
    var html = obterHtmlNotaAtual();
    fecharModalImprimirNota();
    if (!html) {
        toast('Documento não encontrado.');
        return;
    }
    setTimeout(function () { executarImpressaoHtml(html); }, 60);
});
document.getElementById('btnImpEscolherSalvar').addEventListener('click', function () {
    fecharModalImprimirNota();
    salvarNotaPdfArquivo();
});
document.getElementById('btnImpEscolherCancelar').addEventListener('click', fecharModalImprimirNota);
document.getElementById('modalImprimirNota').addEventListener('click', function (e) {
    if (e.target.id === 'modalImprimirNota') fecharModalImprimirNota();
});
document.getElementById('btnNotaEncaminhar').addEventListener('click', function () {
    if (!atendimentoNotaAtual) {
        toast('Abra a nota antes.');
        return;
    }
    abrirModalWaEnvio({
        tipo: 'nota',
        atendimentoId: atendimentoNotaAtual.id,
        deFormulario: false
    });
});
document.getElementById('btnNotaSalvarPdf').addEventListener('click', async function () {
    if (!_htmlClientePronto && atendimentoNotaAtual) {
        var prep = await gerarHtmlClienteOs(atendimentoNotaAtual, { perguntarFotos: true });
        if (!prep) return;
    }
    salvarNotaPdfArquivo();
});
document.getElementById('btnViewerFechar').addEventListener('click', fecharViewerPdf);
document.getElementById('btnViewerEncaminhar').addEventListener('click', function () {
    var id = atendimentoNotaAtual && atendimentoNotaAtual.id;
    abrirModalWaEnvio({
        tipo: 'nota',
        atendimentoId: id || null,
        deFormulario: false
    });
});
document.getElementById('btnViewerSalvarPdf').addEventListener('click', async function () {
    if (!_htmlClientePronto && atendimentoNotaAtual) {
        var prep = await gerarHtmlClienteOs(atendimentoNotaAtual, { perguntarFotos: true });
        if (!prep) return;
    }
    salvarNotaPdfArquivo();
});
document.getElementById('btnViewerImprimir').addEventListener('click', async function () {
    if (!_htmlClientePronto && atendimentoNotaAtual) {
        var prep = await gerarHtmlClienteOs(atendimentoNotaAtual, { perguntarFotos: true });
        if (!prep) return;
    }
    if (_htmlNotaImpressaoAtual) executarImpressaoHtml(_htmlNotaImpressaoAtual);
    else toast('Documento não encontrado.');
});
document.getElementById('btnNomePdfOk').addEventListener('click', function () {
    var v = document.getElementById('inputNomePdf').value;
    fecharModalNomePdf(v);
});
document.getElementById('btnNomePdfCancelar').addEventListener('click', function () {
    fecharModalNomePdf(null);
});
document.getElementById('modalNomePdf').addEventListener('click', function (e) {
    if (e.target.id === 'modalNomePdf') fecharModalNomePdf(null);
});
document.getElementById('inputNomePdf').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('btnNomePdfOk').click();
    }
});
document.getElementById('btnNotaLink').addEventListener('click', function () {
    if (atendimentoNotaAtual) abrirLinkAssinatura(atendimentoNotaAtual.id);
    else if (documentoVendaAtual) abrirLinkAssinaturaVenda(documentoVendaAtual.id);
});
document.getElementById('btnNotaBuscarAssinatura').addEventListener('click', async function () {
    if (!atendimentoNotaAtual || !atendimentoNotaAtual.id) {
        toast('Abra uma nota primeiro.');
        return;
    }
    toast('Buscando assinatura na nuvem…');
    var ok = false;
    try {
        ok = await sincronizarAssinaturaDoAtendimento(atendimentoNotaAtual.id);
    } catch (eB) { ok = false; }
    var a = (carregar().atendimentos || []).find(function (x) {
        return x && String(x.id) === String(atendimentoNotaAtual.id);
    });
    if (ok && a && a.assinaturaCliente) {
        toast('Assinatura encontrada!');
        abrirNota(a.id);
    } else {
        toast('Ainda sem assinatura na nuvem. Peça ao cliente para assinar de novo pelo link, ou use Importar assinatura (.json).');
    }
});
document.getElementById('btnNotaExportFotos').addEventListener('click', function () {
    if (atendimentoNotaAtual) abrirModalExportFotos({ atendimento: atendimentoNotaAtual });
});
document.getElementById('btnFecharLink').addEventListener('click', fecharModalLink);
document.getElementById('modalLinkAssinatura').addEventListener('click', function (e) {
    if (e.target.id === 'modalLinkAssinatura') fecharModalLink();
});
document.getElementById('btnCopiarLink').addEventListener('click', function () {
    var v = document.getElementById('inputLinkAssinatura');
    v.select();
    try {
        navigator.clipboard.writeText(v.value);
        toast('Link copiado.');
    } catch (err) {
        document.execCommand('copy');
        toast('Link copiado.');
    }
});
document.getElementById('btnWhatsappLink').addEventListener('click', function () {
    var link = document.getElementById('inputLinkAssinatura').value;
    var db = carregar();
    var a = atendimentoNotaAtual;
    var o = documentoVendaAtual;
    var nome = 'cliente';
    var tel = '';
    var texto;
    if (a) {
        nome = nomeAtendimento(db, a);
        tel = telefoneDoAtendimento(db, a);
        texto = 'Olá ' + nome + '! A ' + (getEmpresa().nome || 'Joninha Suspensões') +
            ' enviou o documento do seu veículo para você *ler e assinar* (ficar de acordo):\n' + link;
    } else if (o) {
        nome = o.clienteNome || o.funcionarioNome || 'cliente';
        tel = telefoneDaVenda(db, o);
        texto = 'Olá ' + nome + '! A ' + (getEmpresa().nome || 'Joninha Suspensões') +
            ' enviou a nota da venda para você *ler e assinar* (ficar de acordo):\n' + link;
    } else {
        texto = 'Olá! A ' + (getEmpresa().nome || 'Joninha Suspensões') +
            ' enviou um documento para você *ler e assinar*:\n' + link;
    }
    abrirWhatsApp(tel, texto);
});
document.getElementById('btnImportarSig').addEventListener('click', function () {
    document.getElementById('fileImportSig').click();
});
document.getElementById('fileImportSig').addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
        try {
            aplicarAssinaturaImportada(JSON.parse(reader.result));
        } catch (e) {
            toast('JSON de assinatura inválido.');
        }
    };
    reader.readAsText(file);
    this.value = '';
});

window.addEventListener('storage', function (e) {
    if (e.key === ASSIN_KEY || e.key === STORAGE_KEY) {
        if (sincronizarAssinaturasNoDb()) renderHistorico();
    }
});
var _assinConsultaNota = { id: null, tentativas: 0, ultima: 0, proxima: 0 };
setInterval(function () {
    var notaAberta = document.getElementById('modalNota') &&
        document.getElementById('modalNota').classList.contains('aberto');
    if (!notaAberta || !atendimentoNotaAtual || !atendimentoNotaAtual.id) {
        _assinConsultaNota = { id: null, tentativas: 0, ultima: 0, proxima: 0 };
        return;
    }
    if (String(_assinConsultaNota.id) !== String(atendimentoNotaAtual.id)) {
        _assinConsultaNota = { id: atendimentoNotaAtual.id, tentativas: 0, ultima: 0, proxima: 0 };
    }
    var faltavaAssinatura = !!(atendimentoNotaAtual.tokenAssinatura && !atendimentoNotaAtual.assinaturaCliente);
    if (!faltavaAssinatura) return;
    var agoraAss = Date.now();
    if (typeof deveConsultarAssinatura === 'function' && !deveConsultarAssinatura({
        notaAberta: true,
        historicoSozinho: false,
        token: atendimentoNotaAtual.tokenAssinatura,
        assinada: false,
        tentativas: _assinConsultaNota.tentativas,
        ultimaConsulta: _assinConsultaNota.ultima,
        proximaEm: _assinConsultaNota.proxima
    }, agoraAss)) return;
    _assinConsultaNota.ultima = agoraAss;
    var localOk = sincronizarAssinaturasNoDb();
    sincronizarAssinaturasDaNuvem({
        token: atendimentoNotaAtual.tokenAssinatura,
        atendimentoId: atendimentoNotaAtual.id
    }).then(function (nuvOk) {
        if (!nuvOk) {
            _assinConsultaNota.tentativas++;
            if (typeof proximaConsultaAssinatura === 'function') {
                _assinConsultaNota.proxima = proximaConsultaAssinatura(_assinConsultaNota.tentativas, Date.now());
            }
            return;
        }
        if (!(localOk || nuvOk)) return;
        var aNovo = (carregar().atendimentos || []).find(function (x) {
            return x && String(x.id) === String(atendimentoNotaAtual.id);
        });
        if (aNovo && aNovo.assinaturaCliente) abrirNota(aNovo.id);
    }).catch(function () { /* ok */ });
}, 4000);

/* ---------- Produtos (+ leitor de código de barras) ---------- */
function normalizarCodigo(cod) {
    return String(cod || '').trim();
}

function focarLeitor() {
    var el = document.getElementById('prodCod');
    el.focus();
    el.select();
}

function atualizarCamposTipoProd() {
    var tipoEl = document.getElementById('prodTipo');
    var nomeEl = document.getElementById('prodNome');
    var serv = tipoEl && tipoEl.value === 'servico';
    var alinh = typeof textoTemAlinhamento === 'function' && textoTemAlinhamento(nomeEl && nomeEl.value);
    var wrapQtd = document.getElementById('wrapProdQtd');
    var wrapUn = document.getElementById('wrapProdUn');
    if (wrapQtd) wrapQtd.style.display = (serv && !alinh) ? 'none' : '';
    if (wrapUn) wrapUn.style.display = (serv && !alinh) ? 'none' : '';
}

function preencherFormProd(p, manterFocoNome) {
    document.getElementById('prodId').value = p.id;
    document.getElementById('prodNome').value = p.nome || '';
    document.getElementById('prodCat').value = p.categoria || '';
    var elDesc = document.getElementById('prodDescricao');
    if (elDesc) elDesc.value = descricaoPecaDe(p);
    document.getElementById('prodCod').value = p.codigo || '';
    var elCodPeca = document.getElementById('prodCodPeca');
    if (elCodPeca) elCodPeca.value = (typeof codigoPecaDe === 'function' ? codigoPecaDe(p) : (p.codigoPeca || ''));
    document.getElementById('prodCusto').value = p.custo || 0;
    document.getElementById('prodVenda').value = p.venda || 0;
    document.getElementById('prodQtd').value = p.qtd || 0;
    document.getElementById('prodUn').value = (p.unidade && p.unidade !== 'serv') ? p.unidade : 'un';
    var tipoEl = document.getElementById('prodTipo');
    if (tipoEl) tipoEl.value = produtoEhServico(p) ? 'servico' : 'produto';
    atualizarCamposTipoProd();
    document.getElementById('tituloFormProd').textContent = 'Editar Produto';
    document.getElementById('btnCancelarProd').style.display = '';
    if (manterFocoNome) document.getElementById('prodNome').focus();
}

function processarCodigoBipado(codigo) {
    var cod = normalizarCodigo(codigo);
    if (!cod) return;
    document.getElementById('prodCod').value = cod;
    var db = carregar();
    var achado = db.produtos.find(function (p) {
        var barras = normalizarCodigo(p.codigo).toLowerCase() === cod.toLowerCase();
        var peca = (typeof codigoPecaDe === 'function' ? codigoPecaDe(p) : (p.codigoPeca || '')).toLowerCase() === cod.toLowerCase();
        return barras || peca;
    });
    if (achado) {
        preencherFormProd(achado, true);
        toast('Produto encontrado pelo código — pode editar e salvar.');
    } else {
        /* Novo cadastro: mantém o código bipado e vai para o nome */
        if (!document.getElementById('prodId').value) {
            document.getElementById('tituloFormProd').textContent = 'Novo produto (código bipado)';
        }
        document.getElementById('prodNome').focus();
        toast('Código lido. Complete o cadastro e salve.');
    }
}

document.getElementById('prodCod').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    e.preventDefault(); /* evita enviar o formulário ao bipar */
    processarCodigoBipado(this.value);
});

document.getElementById('btnFocoLeitor').addEventListener('click', focarLeitor);

(function ligarTipoProdCadastro() {
    var el = document.getElementById('prodTipo');
    if (el) el.addEventListener('change', atualizarCamposTipoProd);
    var nome = document.getElementById('prodNome');
    if (nome) nome.addEventListener('input', atualizarCamposTipoProd);
    atualizarCamposTipoProd();
})();

/* Busca da lista também aceita bipar + Enter */
document.getElementById('buscaProd').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var cod = normalizarCodigo(this.value);
    if (!cod) return;
    var db = carregar();
    var achado = db.produtos.find(function (p) {
        var barras = normalizarCodigo(p.codigo).toLowerCase() === cod.toLowerCase();
        var peca = (typeof codigoPecaDe === 'function' ? codigoPecaDe(p) : (p.codigoPeca || '')).toLowerCase() === cod.toLowerCase();
        return barras || peca;
    });
    if (achado) {
        e.preventDefault();
        preencherFormProd(achado, true);
        toast('Produto encontrado na busca pelo código.');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
});

document.getElementById('formProduto').addEventListener('submit', function (e) {
    e.preventDefault();
    var db = carregar();
    var id = document.getElementById('prodId').value;
    var codigo = normalizarCodigo(document.getElementById('prodCod').value);
    var codigoPeca = normalizarCodigo(document.getElementById('prodCodPeca') && document.getElementById('prodCodPeca').value);
    if (codigo) {
        var duplicado = db.produtos.find(function (p) {
            return normalizarCodigo(p.codigo).toLowerCase() === codigo.toLowerCase() && p.id !== id;
        });
        if (duplicado) {
            toast('Já existe produto com este código de barras: ' + (duplicado.nome || ''));
            focarLeitor();
            return;
        }
    }
    if (codigoPeca) {
        var duplicadoPeca = db.produtos.find(function (p) {
            var c = (typeof codigoPecaDe === 'function' ? codigoPecaDe(p) : (p.codigoPeca || '')).toLowerCase();
            return c && c === codigoPeca.toLowerCase() && p.id !== id;
        });
        if (duplicadoPeca) {
            toast('Já existe produto com este código da peça: ' + (duplicadoPeca.nome || ''));
            var elPeca = document.getElementById('prodCodPeca');
            if (elPeca) { elPeca.focus(); elPeca.select(); }
            return;
        }
    }
    var agora = new Date().toISOString();
    var tipoCad = (document.getElementById('prodTipo') && document.getElementById('prodTipo').value) || 'produto';
    var nomeProd = textoMaiusculoSalvar(document.getElementById('prodNome').value);
    var ehServ = tipoCad === 'servico';
    var alinh = typeof textoTemAlinhamento === 'function' && textoTemAlinhamento(nomeProd);
    var controlaEst = !ehServ || alinh;
    var payload = {
        id: id || uid(),
        nome: nomeProd,
        categoria: textoMaiusculoSalvar(document.getElementById('prodCat').value),
        descricao: textoMaiusculoSalvar((document.getElementById('prodDescricao') || { value: '' }).value),
        codigo: codigo,
        codigoPeca: textoMaiusculoSalvar(codigoPeca),
        tipo: ehServ ? 'servico' : 'produto',
        custo: Number(document.getElementById('prodCusto').value) || 0,
        venda: Number(document.getElementById('prodVenda').value) || 0,
        qtd: controlaEst ? (Number(document.getElementById('prodQtd').value) || 0) : 0,
        unidade: controlaEst ? (document.getElementById('prodUn').value || 'un') : 'serv',
        atualizadoEm: agora
    };
    if (id) {
        var i = db.produtos.findIndex(function (p) { return p.id === id; });
        if (i >= 0) {
            payload.criadoEm = db.produtos[i].criadoEm || agora;
            db.produtos[i] = Object.assign({}, db.produtos[i], payload);
        } else {
            payload.criadoEm = agora;
            db.produtos.push(payload);
        }
    } else {
        payload.criadoEm = agora;
        db.produtos.push(payload);
    }
    limparExcluido(db, 'produtos', payload.id);
    salvar(db);
    limparProd();
    toast('Produto salvo (estoque unificado — vale nos dois modos).');
    renderProdutos();
    atualizarKPIs(db);
    focarLeitor(); /* pronto para o próximo bip */
});

function limparProd() {
    document.getElementById('formProduto').reset();
    document.getElementById('prodId').value = '';
    document.getElementById('tituloFormProd').textContent = 'Cadastro de Produto / Serviço';
    document.getElementById('btnCancelarProd').style.display = 'none';
    atualizarCamposTipoProd();
}

document.getElementById('btnCancelarProd').addEventListener('click', function () {
    limparProd();
    focarLeitor();
});

function editarProd(id) {
    var db = carregar();
    var p = db.produtos.find(function (x) { return x.id === id; });
    if (!p) return;
    abrirPainel('painelProdutos');
    preencherFormProd(p, false);
}

function excluirProd(id) {
    if (!confirm('Excluir produto? (some nos dois modos — estoque unificado)')) return;
    var db = carregar();
    marcarExcluido(db, 'produtos', id);
    db.produtos = db.produtos.filter(function (p) { return p.id !== id; });
    salvar(db);
    toast('Produto excluído dos dois modos.');
    renderProdutos();
    atualizarKPIs(db);
}

var ordemProdutos = { campo: 'nome', dir: 'asc' }; /* nome | qtd */

function atualizarCabecalhosOrdemProd() {
    document.querySelectorAll('th[data-ordena-prod]').forEach(function (th) {
        var campo = th.getAttribute('data-ordena-prod');
        var ativa = ordemProdutos.campo === campo;
        th.classList.toggle('ativa', ativa);
        var seta = th.querySelector('.seta-ord');
        if (seta) seta.textContent = ativa ? (ordemProdutos.dir === 'asc' ? '▲' : '▼') : '';
    });
}

function renderProdutos() {
    var db = carregar();
    var q = (document.getElementById('buscaProd').value || '').toLowerCase().trim();
    var lista = db.produtos.filter(function (p) {
        if (!q) return true;
        return [p.nome, p.codigo, (typeof codigoPecaDe === 'function' ? codigoPecaDe(p) : p.codigoPeca), p.categoria, descricaoPecaDe(p)].join(' ').toLowerCase().indexOf(q) > -1;
    });
    var dir = ordemProdutos.dir === 'desc' ? -1 : 1;
    lista.sort(function (a, b) {
        if (ordemProdutos.campo === 'qtd') {
            var qa = Number(a.qtd) || 0;
            var qb = Number(b.qtd) || 0;
            if (qa !== qb) return (qa - qb) * dir;
            return String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR');
        }
        var cmp = String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR');
        return cmp * dir;
    });
    atualizarCabecalhosOrdemProd();
    var tb = document.getElementById('tabelaProd');
    var chkAll = document.getElementById('chkTodasEtiquetas');
    if (chkAll) chkAll.checked = false;
    tb.innerHTML = '';
    var qtdBaixo = lista.filter(function (p) {
        return (typeof produtoControlaEstoque === 'function' ? produtoControlaEstoque(p) : !produtoEhServico(p)) && (Number(p.qtd) || 0) < 2;
    }).length;
    var alertaEl = document.getElementById('alertaEstoqueBaixo');
    if (alertaEl) {
        if (qtdBaixo > 0) {
            alertaEl.style.display = '';
            alertaEl.textContent = '⚠ ' + qtdBaixo + ' produto(s) com estoque abaixo de 2 — repor o quanto antes.';
        } else {
            alertaEl.style.display = 'none';
            alertaEl.textContent = '';
        }
    }
    if (!lista.length) {
        tb.innerHTML = '<tr><td colspan="8" class="muted">Nenhum produto.</td></tr>';
        return;
    }
    lista.forEach(function (p) {
        var tr = document.createElement('tr');
        var cod = normalizarCodigo(p.codigo) || '';
        var vendaNum = Number(p.venda) || 0;
        var qtdNum = Number(p.qtd) || 0;
        var ehServ = produtoEhServico(p);
        var controlaEst = typeof produtoControlaEstoque === 'function' ? produtoControlaEstoque(p) : !ehServ;
        var estoqueBaixo = controlaEst && qtdNum < 2;
        if (estoqueBaixo) tr.className = 'linha-estoque-baixo';
        var qtdTxt = controlaEst
            ? (String(p.qtd) + ' ' + rotuloUnidade(p.unidade || 'un'))
            : 'Tipo de serviço';
        tr.innerHTML =
            '<td style="text-align:center">' +
            '<input type="checkbox" class="check-etiqueta"' +
            ' data-nome="' + esc(p.nome || '') + '"' +
            ' data-codigo="' + esc(cod) + '"' +
            ' data-venda="' + esc(String(vendaNum)) + '">' +
            '</td>' +
            '<td>' + esc(p.codigo || '—') + '</td>' +
            '<td>' + esc((typeof codigoPecaDe === 'function' ? codigoPecaDe(p) : p.codigoPeca) || '—') + '</td>' +
            '<td>' + esc(p.nome) +
            (descricaoPecaDe(p) ? '<div class="muted" style="font-size:0.78rem;font-weight:700">' + esc(descricaoPecaDe(p)) + '</div>' : '') +
            (estoqueBaixo ? ' <span class="badge-estoque-baixo">ESTOQUE BAIXO</span>' : '') +
            '</td>' +
            '<td>' + esc(p.categoria || '—') + '</td>' +
            '<td class="' + (estoqueBaixo ? 'qtd-estoque-baixo' : '') + '">' +
            esc(qtdTxt) + '</td>' +
            '<td>' + moeda(p.venda) + '</td>' +
            '<td class="actions">' +
            '<button type="button" class="btn btn-secondary" data-ed="' + p.id + '">Editar</button>' +
            '<button type="button" class="btn btn-danger" data-ex="' + p.id + '">Excluir</button>' +
            '</td>';
        tb.appendChild(tr);
    });
    tb.querySelectorAll('[data-ed]').forEach(function (b) {
        b.addEventListener('click', function () { editarProd(b.getAttribute('data-ed')); });
    });
    tb.querySelectorAll('[data-ex]').forEach(function (b) {
        b.addEventListener('click', function () { excluirProd(b.getAttribute('data-ex')); });
    });
}

function toggleTodasEtiquetas(source) {
    var checkboxes = document.querySelectorAll('#tabelaProd .check-etiqueta');
    checkboxes.forEach(function (chk) { chk.checked = !!source.checked; });
}

function imprimirEtiquetasEstoque() {
    var checkboxes = document.querySelectorAll('#tabelaProd .check-etiqueta:checked');
    if (!checkboxes.length) {
        alert('Selecione pelo menos um produto marcando a caixinha na tabela para imprimir.');
        return;
    }

    var qtdCopias = prompt('Quantas cópias de CADA ETIQUETA você deseja imprimir?', '1');
    if (qtdCopias == null) return;
    qtdCopias = parseInt(qtdCopias, 10);
    if (!qtdCopias || qtdCopias <= 0 || isNaN(qtdCopias)) return;

    var htmlEtiquetas =
        '<html><head><title>Joninha Suspensões</title>' +
        '<script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"><\/script>' +
        '<style>' +
        '* { margin: 0; padding: 0; box-sizing: border-box; }' +
        '@page { size: 104mm 30mm; margin: 0mm !important; }' +
        'body { font-family: Arial, sans-serif; background: #fff; width: 104mm; height: 30mm; margin: 0; padding: 0; color: #000; overflow: hidden; }' +
        '.linha-etiquetas { display: flex; flex-direction: row; width: 104mm; height: 30mm; page-break-inside: avoid; page-break-after: always; justify-content: space-between; align-items: center; }' +
        '.etiqueta { width: 50mm; height: 30mm; padding: 1.5mm; display: flex; flex-direction: column; justify-content: center; align-items: center; overflow: hidden; }' +
        '.etq-nome { font-size: 7pt; font-weight: bold; line-height: 1.1; margin-bottom: 2px; text-align: center; width: 100%; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; text-overflow: ellipsis; }' +
        '.etq-preco { font-size: 12pt; font-weight: 900; margin-bottom: 2px; text-align: center; }' +
        '.etq-barcode-container { width: 100%; text-align: center; }' +
        '.etq-barcode-container svg { max-width: 48mm; height: 42px !important; }' +
        '@media print { .btn-imprimir { display: none !important; } }' +
        '.btn-imprimir { position: fixed; bottom: 20px; right: 20px; background: #27ae60; color: white; border: none; padding: 15px 20px; font-size: 16px; font-weight: bold; border-radius: 8px; cursor: pointer; box-shadow: 0 4px 10px rgba(0,0,0,0.3); z-index: 1000; }' +
        '</style></head><body>' +
        '<button class="btn-imprimir" onclick="window.print()">🖨️ IMPRIMIR NA ELGIN</button>';

    var arrayEtiquetas = [];
    checkboxes.forEach(function (chk) {
        var nome = chk.getAttribute('data-nome') || '';
        if (nome.length > 45) nome = nome.substring(0, 45) + '...';
        var cod = chk.getAttribute('data-codigo') || '00000000';
        if (!cod) cod = '00000000';
        var precoNum = Number(chk.getAttribute('data-venda')) || 0;
        var precoFmt = precoNum.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        var i;
        for (i = 0; i < qtdCopias; i++) {
            arrayEtiquetas.push(
                '<div class="etiqueta">' +
                '<div class="etq-nome">' + esc(nome) + '</div>' +
                '<div class="etq-preco">R$ ' + esc(precoFmt) + '</div>' +
                '<div class="etq-barcode-container">' +
                '<svg class="barcode"' +
                ' jsbarcode-value="' + esc(cod) + '"' +
                ' jsbarcode-displayvalue="true"' +
                ' jsbarcode-width="2"' +
                ' jsbarcode-height="42"' +
                ' jsbarcode-fontSize="11"' +
                ' jsbarcode-textmargin="0"' +
                ' jsbarcode-margin="0"></svg>' +
                '</div></div>'
            );
        }
    });

    var j;
    for (j = 0; j < arrayEtiquetas.length; j += 2) {
        var etq1 = arrayEtiquetas[j];
        var etq2 = arrayEtiquetas[j + 1]
            ? arrayEtiquetas[j + 1]
            : '<div class="etiqueta" style="border:none;visibility:hidden"></div>';
        htmlEtiquetas +=
            '<div class="linha-etiquetas">' + etq1 + etq2 + '</div>';
    }

    htmlEtiquetas +=
        '<script>' +
        'window.onload = function () {' +
        '  function initBc() { if (typeof JsBarcode !== "undefined") JsBarcode(".barcode").init(); }' +
        '  initBc();' +
        '  setTimeout(initBc, 400);' +
        '};' +
        '<\/script></body></html>';

    var janela = window.open('', '', 'width=800,height=600');
    if (!janela) {
        alert('Permita pop-ups neste site para abrir a impressão de etiquetas.');
        return;
    }
    janela.document.write(htmlEtiquetas);
    janela.document.close();
    inserirBarraFecharImpressao(janela);
}

document.getElementById('buscaProd').addEventListener('input', renderProdutos);
document.getElementById('chkTodasEtiquetas').addEventListener('change', function () {
    toggleTodasEtiquetas(this);
});
document.getElementById('btnImprimirEtiquetas').addEventListener('click', imprimirEtiquetasEstoque);
document.querySelectorAll('th[data-ordena-prod]').forEach(function (th) {
    th.addEventListener('click', function () {
        var campo = th.getAttribute('data-ordena-prod');
        if (ordemProdutos.campo === campo) {
            ordemProdutos.dir = ordemProdutos.dir === 'asc' ? 'desc' : 'asc';
        } else {
            ordemProdutos.campo = campo;
            ordemProdutos.dir = 'asc';
        }
        renderProdutos();
    });
});

/* ---------- Venda / Orçamento (modelo FH Control) ---------- */
var vendaEmEdicaoId = null;
var documentoVendaAtual = null;

function formaPagamentoEhDigital(formaPag) {
    var f = String(formaPag || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return f.indexOf('pix') > -1 || f.indexOf('cartao') > -1 || f.indexOf('debito') > -1 ||
        f.indexOf('credito') > -1 || f.indexOf('boleto') > -1 || f.indexOf('transfer') > -1;
}

function obterDocumentoVendaPorId(id) {
    if (!id) return null;
    function achar(db) {
        return (db.orcamentos || []).find(function (o) { return o && String(o.id) === String(id); }) || null;
    }
    var o = achar(carregar());
    if (o) return o;
    if (typeof carregarMain === 'function') {
        o = achar(carregarMain());
        if (o) return o;
    }
    if (typeof comCanalInterno === 'function') {
        try {
            comCanalInterno(function () { o = achar(carregar()); });
        } catch (e) { o = o || null; }
    }
    return o || null;
}

function htmlDocumentoVenda(db, o, vis) {
    vis = visClienteDe(vis);
    var emp = getEmpresa(db);
    var nome = o.funcionarioNome || o.clienteNome || nomeCliente(db, o.clienteId) || '—';
    var tipo = o.tipo || 'VENDA';
    var tot = totaisDocVenda(o);
    var showValor = vis.pecas || vis.mao;
    var colunas = '<th>Descrição</th><th style="text-align:center">Qtd</th>';
    if (showValor) colunas += '<th style="text-align:right">Unit.</th><th style="text-align:right">Total</th>';
    if (vis.custo) colunas += '<th style="text-align:right">Custo</th>';
    if (vis.ganho) colunas += '<th style="text-align:right">Ganho</th>';
    var nCols = 2 + (showValor ? 2 : 0) + (vis.custo ? 1 : 0) + (vis.ganho ? 1 : 0);
    var rows = (o.itens || []).map(function (it) {
        var ehMao = (it.origem || it.tipo) === 'mao' || (it.funcionarioId && it.tipoMao) || it.funcionarioNome;
        var extraMo = '';
        if (ehMao) {
            var tipoLbl = it.tipoMao
                ? ((typeof rotuloTipoMaoComissao === 'function') ? rotuloTipoMaoComissao(it.tipoMao) : it.tipoMao)
                : '';
            extraMo = '<div style="font-size:0.78rem;color:#475569">' +
                esc(it.funcionarioNome || '') +
                (tipoLbl ? ' · ' + esc(tipoLbl) : '') + '</div>';
        }
        var qtd = Number(it.qtd) || 1;
        var totLin = Number(it.total != null ? it.total : (qtd * (Number(it.venda) || 0))) || 0;
        var tds = '<td>' + esc((typeof rotuloLinhaPeca === 'function' ? rotuloLinhaPeca(it) : (it.desc || '')) || '') + extraMo + '</td>' +
            '<td style="text-align:center">' + esc(String(it.qtd != null ? it.qtd : 1)) + '</td>';
        if (showValor) {
            var mostra = ((it.origem || it.tipo) === 'mao') ? vis.mao : vis.pecas;
            tds += '<td style="text-align:right">' + (mostra ? moeda(it.venda != null ? it.venda : it.total) : '—') + '</td>' +
                '<td style="text-align:right">' + (mostra ? moeda(totLin) : '—') + '</td>';
        }
        if (vis.custo) tds += '<td style="text-align:right">' + (((it.origem || it.tipo) === 'mao') ? '—' : moeda((Number(it.custo) || 0) * qtd)) + '</td>';
        if (vis.ganho) {
            var g = Math.max(0, totLin - ((Number(it.custo) || 0) * qtd));
            tds += '<td style="text-align:right">' + (((it.origem || it.tipo) === 'mao') ? '—' : moeda(g)) + '</td>';
        }
        return '<tr>' + tds + '</tr>';
    }).join('');
    if (!rows) rows = '<tr><td colspan="' + nCols + '" style="text-align:center">Sem itens</td></tr>';
    var extras = '';
    if (o.placa) extras += '<div><b>Placa:</b> ' + esc(String(o.placa).toUpperCase()) + '</div>';
    var funcsDoc = [o.mecanicoNome, o.mecanicoNome2].filter(Boolean);
    if (funcsDoc.length) extras += '<div><b>Funcionário(s):</b> ' + esc(funcsDoc.join(' + ')) + '</div>';
    if (o.observacao) extras += '<div style="margin-top:8px"><b>Obs:</b> ' + esc(o.observacao) + '</div>';
    var sub = Number(o.subtotal != null ? o.subtotal : o.valor) || 0;
    var descR = Number(o.descontoReais) || 0;
    var descP = Number(o.descontoPerc) || 0;
    var descPercValor = Number(o.descontoPercValor);
    if (!(descPercValor > 0) && descP > 0) {
        descPercValor = +(Math.max(0, sub - descR) * descP / 100).toFixed(2);
    }
    var recs = (o.recebimentos || []).slice();
    if (!recs.length && Number(o.valorRecebido) > 0) {
        recs = [{ forma: o.formaPagamento || 'Recebido', valor: Number(o.valorRecebido) }];
    }
    var recebido = Number(o.valorRecebido) || recs.reduce(function (s, r) { return s + (Number(r.valor) || 0); }, 0);
    var aberto = o.saldoAberto != null
        ? Number(o.saldoAberto)
        : Math.max(0, (Number(o.valor) || 0) - recebido);
    var recHtml = recs.length
        ? recs.map(function (r) {
            return '<div>' + esc(r.forma || '—') + ': <strong>' + moeda(r.valor) + '</strong></div>';
        }).join('')
        : '';
    var foot = [];
    if (vis.custo) foot.push('Custo de peças: <strong>' + moeda(tot.custoPecas) + '</strong>');
    if (vis.ganho) foot.push('Ganhos por peça: <strong>' + moeda(tot.ganhoPecas) + '</strong>');
    if (vis.total && (descR > 0 || descP > 0)) {
        foot.push('Subtotal: <strong>' + moeda(sub) + '</strong>');
        if (descR > 0) foot.push('Desconto R$: <strong>− ' + moeda(descR) + '</strong>');
        if (descP > 0) foot.push('Desconto ' + esc(String(descP)) + '%: <strong>− ' + moeda(descPercValor) + '</strong>');
    }
    var blocoPgto = '';
    if (vis.total) {
        blocoPgto = (recHtml ? '<div class="nota-subtotais compacto" style="margin-top:8px"><b>Recebido</b>' + recHtml +
            '<div>Total recebido: <strong>' + moeda(recebido) + '</strong></div>' +
            (aberto > 0.009 ? '<div>Em aberto: <strong>' + moeda(aberto) + '</strong></div>' : '') +
            '</div>' : (aberto > 0.009 ? '<div class="nota-subtotais compacto">Em aberto: <strong>' + moeda(aberto) + '</strong></div>' : ''));
    }
    return '<div class="nota-espelho">' +
        htmlCabecalhoNotaEmpresa(emp) +
        '<h2 class="nota-titulo-espelho">' + esc(tipo) + ' Nº ' + esc(String(o.numero || '—')) + '</h2>' +
        '<div class="nota-registro">' + esc(fmtData(o.dataEmissao || o.criadoEm)) +
        ' · ' + esc(o.statusPagamento || '') + (o.formaPagamento ? ' / ' + esc(o.formaPagamento) : '') + '</div>' +
        '<div class="nota-bloco compacto"><div class="tit vermelho">Cliente</div>' +
        '<div class="nota-grid nota-grid-compacta"><div class="nota-campo full"><span class="nota-label">Nome</span>' +
        '<span class="nota-valor">' + esc(nome) + '</span></div></div>' + extras + '</div>' +
        '<div class="nota-bloco compacto"><div class="tit verde">Itens</div>' +
        '<table class="nota-itens compacta"><thead><tr>' + colunas + '</tr></thead><tbody>' +
        rows + '</tbody></table>' +
        (foot.length ? '<div class="nota-subtotais compacto">' + foot.join('<br>') + '</div>' : '') +
        (vis.total ? '<div class="nota-total compacto">Total: ' + moeda(o.valor) + '</div>' : '') +
        blocoPgto +
        '</div>' +
        htmlBlocoAssinaturasNota(o) +
        '</div>';
}

async function abrirDocumentoVenda(id) {
    var db = carregar();
    var o = obterDocumentoVendaPorId(id);
    if (!o) { toast('Documento de venda não encontrado.'); return; }
    if (!o.assinaturaCliente) {
        try { await sincronizarAssinaturaDaVenda(id); } catch (eAss) { /* ok */ }
        db = carregar();
        o = obterDocumentoVendaPorId(id) || o;
    }
    documentoVendaAtual = o;
    atendimentoNotaAtual = null;
    var titulo = (o.tipo || 'VENDA') + ' Nº ' + (o.numero || '—') + ' · ' + (o.clienteNome || o.funcionarioNome || '');
    var html = htmlDocumentoVenda(db, o);
    _htmlNotaImpressaoAtual = html;
    _tituloNotaImpressao = titulo;
    if (ehCelular()) {
        abrirViewerPdf(html, titulo);
        return;
    }
    var tit = document.getElementById('modalNotaTitulo');
    var corpo = document.getElementById('modalNotaCorpo');
    var exp = document.getElementById('btnNotaExportFotos');
    if (tit) tit.textContent = titulo;
    if (corpo) corpo.innerHTML = html;
    if (exp) exp.style.display = 'none';
    var modal = document.getElementById('modalNota');
    if (modal) modal.classList.add('aberto');
}

async function imprimirDocumentoVenda(id) {
    var db = carregar();
    var o = id ? obterDocumentoVendaPorId(id) : documentoVendaAtual;
    if (!o) { toast('Documento não encontrado.'); return; }
    if (o.id && !o.assinaturaCliente) {
        try { await sincronizarAssinaturaDaVenda(o.id); } catch (eAss) { /* ok */ }
        db = carregar();
        o = obterDocumentoVendaPorId(o.id) || o;
    }
    documentoVendaAtual = o;
    perguntarCamposCliente().then(function (vis) {
        if (!vis) return;
        var html = htmlDocumentoVenda(db, o, vis);
        var titulo = (o.tipo || 'VENDA') + ' Nº ' + (o.numero || '—');
        _htmlNotaImpressaoAtual = html;
        _tituloNotaImpressao = titulo;
        _htmlClientePronto = true;
        if (ehCelular()) {
            abrirViewerPdf(html, titulo);
            return;
        }
        executarImpressaoHtml(html);
    });
}

async function salvarPdfDocumentoVenda(id) {
    var db = carregar();
    var o = id ? obterDocumentoVendaPorId(id) : documentoVendaAtual;
    if (!o) { toast('Documento não encontrado.'); return; }
    if (o.id && !o.assinaturaCliente) {
        try { await sincronizarAssinaturaDaVenda(o.id); } catch (eAss) { /* ok */ }
        db = carregar();
        o = obterDocumentoVendaPorId(o.id) || o;
    }
    documentoVendaAtual = o;
    var vis = await perguntarCamposCliente();
    if (!vis) return;
    var html = htmlDocumentoVenda(db, o, vis);
    _htmlNotaImpressaoAtual = html;
    _htmlClientePronto = true;
    _tituloNotaImpressao = (o.tipo || 'VENDA') + ' Nº ' + (o.numero || '—');
    var sugestao = limparNomeArquivoPdf(
        (o.tipo || 'Venda') + '_' + (o.numero || '') + '_' + (o.clienteNome || o.funcionarioNome || 'doc')
    );
    var pNome = perguntarNomeArquivoPdfAsync();
    setTimeout(function () {
        var input = document.getElementById('inputNomePdf');
        if (input) input.value = sugestao.replace(/\.(pdf)$/i, '');
    }, 0);
    var nomeArq = await pNome;
    if (!nomeArq) return;
    toast('Gerando PDF…');
    try {
        var blob = await gerarPdfBlobDaNota(html, nomeArq);
        if (!blob || blob.size < 800) throw new Error('PDF vazio');
        var arquivo = new File([blob], nomeArq, { type: 'application/pdf' });
        if (ehCelular() && navigator.share) {
            try {
                await navigator.share({ title: nomeArq, files: [arquivo] });
                toast('PDF pronto: ' + nomeArq);
                return;
            } catch (errShare) {
                if (errShare && errShare.name === 'AbortError') return;
            }
        }
        baixarBlobComoArquivo(blob, nomeArq);
        toast('PDF salvo: ' + nomeArq);
    } catch (err) {
        console.error(err);
        toast('Falha ao gerar PDF da venda.');
    }
}

function editarDocumentoVenda(id) {
    var db = carregar();
    var o = obterDocumentoVendaPorId(id);
    if (!o) { toast('Documento não encontrado.'); return; }
    if (o.vendaFuncionario || o.funcionarioId) {
        canalVendas = 'interno';
    } else {
        canalVendas = 'normal';
    }
    atualizarBadgeCanal();
    limparVendaForm();
    vendaEmEdicaoId = o.id;
    documentoVendaAtual = o;
    document.getElementById('vdTipo').value = o.tipo || 'VENDA';
    document.getElementById('vdNumero').value = o.numero || '';
    document.getElementById('vdStatus').value = o.statusPagamento || 'PAGO';
    document.getElementById('vdForma').value = o.formaPagamento || 'Dinheiro';
    document.getElementById('vdEmissao').value = (o.dataEmissao || String(o.criadoEm || '').slice(0, 10) || hojeISO());
    document.getElementById('vdVenc').value = o.dataVencimento || hojeISO();
    document.getElementById('vdObs').value = o.observacao || '';
    document.getElementById('vdDescReais').value = o.descontoReais != null ? o.descontoReais : 0;
    document.getElementById('vdDescPerc').value = o.descontoPerc != null ? o.descontoPerc : 0;
    document.getElementById('vdRecebido').value = o.valorRecebido != null ? o.valorRecebido : '';
    if (typeof preencherRecebimentosVenda === 'function') preencherRecebimentosVenda(o.recebimentos);
    if (canalVendas === 'interno') {
        preencherSelectFuncionariosVenda();
        var selF = document.getElementById('vdFuncionarioId');
        if (selF) selF.value = o.funcionarioId || '';
        var placaInt = document.getElementById('vdPlacaInterno');
        if (placaInt) placaInt.value = o.placa || '';
    } else {
        var cVdEd = o.clienteId ? clientePorId(carregar(), o.clienteId) : null;
        document.getElementById('vdCliente').value = cVdEd ? rotuloClienteComTel(cVdEd) : (o.clienteNome || '');
        var hidVdEd = document.getElementById('vdClienteId');
        if (hidVdEd) hidVdEd.value = o.clienteId || '';
        document.getElementById('vdPlaca').value = o.placa || '';
        if (typeof preencherSelectMecanicoVenda === 'function') preencherSelectMecanicoVenda();
        var selM = document.getElementById('vdMecanicoId');
        if (selM) selM.value = o.mecanicoId || o.funcionarioId || '';
        var selM2 = document.getElementById('vdMecanicoId2');
        if (selM2) selM2.value = o.mecanicoId2 || '';
    }
    carrinhoVenda = (o.itens || []).map(function (it) {
        return Object.assign({}, it);
    });
    cancelarEdicaoItemVd();
    atualizarUIVendaPorCanal();
    renderCarrinhoVenda();
    calcTotaisVenda();
    var btnPainel = document.querySelector('.nav-btn[data-panel="painelOrcamento"][data-canal="' + canalVendas + '"]') ||
        document.querySelector('.nav-btn[data-panel="painelOrcamento"]');
    abrirPainel('painelOrcamento', btnPainel || undefined);
    toast('Editando ' + (o.tipo || 'venda') + ' Nº ' + (o.numero || '') + ' — salve de novo para gravar. Estoque não é recalculado na edição.');
}

function proximoNumeroVenda(db) {
    var max = 1000;
    (db.orcamentos || []).forEach(function (o) {
        var n = Number(o.numero) || 0;
        if (n > max) max = n;
    });
    return max + 1;
}

function prepararVendaForm() {
    var db = carregar();
    document.getElementById('vdNumero').value = proximoNumeroVenda(db);
    document.getElementById('vdEmissao').value = hojeISO();
    document.getElementById('vdVenc').value = hojeISO();
    preencherListaProdutosVenda(db);
    if (typeof preencherSelectMecanicoVenda === 'function') preencherSelectMecanicoVenda();
    atualizarUIVendaPorCanal();
}

function atualizarUIVendaPorCanal() {
    var interno = canalVendas === 'interno';
    var wrapN = document.getElementById('wrapVdClienteNormal');
    var wrapI = document.getElementById('wrapVdClienteInterno');
    var titulo = document.querySelector('#painelOrcamento .venda-form .box h2');
    var hint = document.querySelector('#painelOrcamento .venda-form .box > .hint');
    if (wrapN) wrapN.style.display = interno ? 'none' : '';
    if (wrapI) wrapI.style.display = interno ? '' : 'none';
    var wrapMec = document.getElementById('wrapVdMecanicos');
    if (wrapMec) wrapMec.style.display = interno ? 'none' : '';
    if (titulo) {
        titulo.textContent = interno
            ? '🛒 Venda interna — somente para funcionário'
            : '🛒 Venda da oficina';
    }
    if (hint) {
        hint.innerHTML = interno
            ? 'No modo interno a venda é <strong>só para funcionário cadastrado</strong>. Baixa o estoque unificado; dinheiro → caixa interno; PIX/cartão → banco interno.'
            : 'Para vender só um amortecedor (ou qualquer peça), use esta tela — <strong>não precisa abrir OS</strong>. Status <strong>PAGO</strong> entra em <strong>Entradas (pagas)</strong> do caixa, junto com as OS. Dinheiro → Balcão; PIX/Cartão → Banco; Pendente → Contas a receber.';
    }
    if (interno) preencherSelectFuncionariosVenda();
}

function listarFuncionariosOrdenados(db, soAtivos) {
    return (db.funcionarios || []).slice().filter(function (f) {
        if (!f) return false;
        if (soAtivos && f.ativo === false) return false;
        return true;
    }).sort(function (a, b) {
        return String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR');
    });
}

function preencherSelectFuncionariosVenda() {
    var sel = document.getElementById('vdFuncionarioId');
    if (!sel) return;
    var funcs = (typeof listarFuncionariosParaSelect === 'function')
        ? listarFuncionariosParaSelect(true)
        : listarFuncionariosOrdenados(carregar(), true);
    var atual = sel.value;
    sel.innerHTML = '<option value="">Selecione o funcionário...</option>' + funcs.map(function (f) {
        var extra = f.cargo ? ' · ' + f.cargo : '';
        return '<option value="' + esc(f.id) + '">' + esc(f.nome + extra) + '</option>';
    }).join('');
    if (atual && funcs.some(function (f) { return String(f.id) === String(atual); })) sel.value = atual;
}

function encontrarProdutoPorBusca(texto) {
    var db = (typeof carregarMain === 'function') ? carregarMain() : carregar();
    var t = String(texto || '').trim();
    if (!t) return null;
    var lista = (db.produtos || []).filter(function (p) { return p && p.id && String(p.nome || '').trim(); });
    var tLow = t.toLowerCase();
    var entreColchetes = '';
    var mCol = t.match(/\[([^\]]+)\]/);
    if (mCol) entreColchetes = String(mCol[1] || '').trim();
    function normCod(c) {
        return String(c || '').replace(/\s+/g, '').toLowerCase();
    }
    function soDig(c) {
        return String(c || '').replace(/\D/g, '');
    }
    if (entreColchetes) {
        var porCol = lista.find(function (p) {
            var peca = typeof codigoPecaDe === 'function' ? codigoPecaDe(p) : (p.codigoPeca || '');
            return (p.codigo && normCod(p.codigo) === normCod(entreColchetes)) ||
                (peca && normCod(peca) === normCod(entreColchetes));
        });
        if (porCol) return porCol;
    }
    var porCod = lista.find(function (p) {
        var peca = typeof codigoPecaDe === 'function' ? codigoPecaDe(p) : (p.codigoPeca || '');
        var matchBarras = p.codigo && (normCod(p.codigo) === normCod(t) || (soDig(t).length >= 4 && soDig(p.codigo) === soDig(t)));
        var matchPeca = peca && (normCod(peca) === normCod(t) || (soDig(t).length >= 4 && soDig(peca) === soDig(t)));
        return matchBarras || matchPeca;
    });
    if (porCod) return porCod;
    var nome = tLow.replace(/\s*\[.*$/, '').trim();
    var exato = lista.find(function (p) {
        return textoBuscaNormCat
            ? textoBuscaNormCat(p.nome) === textoBuscaNormCat(nome)
            : String(p.nome || '').toLowerCase() === nome;
    });
    if (exato) return exato;
    return null;
}

function atualizarTotalLinhaEstoque() {
    var qtd = parseMoeda(document.getElementById('vdProdQtd').value) || 0;
    var venda = Number(document.getElementById('vdProdVenda').value) || 0;
    document.getElementById('vdProdTotal').value = (qtd * venda).toFixed(2);
    if (typeof atualizarPreviewComissaoEstoqueVd === 'function') atualizarPreviewComissaoEstoqueVd();
}

function atualizarTotalLinhaAvulso() {
    var qtd = parseMoeda(document.getElementById('vdAvQtd').value) || 0;
    var venda = Number(document.getElementById('vdAvVenda').value) || 0;
    document.getElementById('vdAvTotal').value = (qtd * venda).toFixed(2);
    if (typeof atualizarPreviewComissaoAvulsoVd === 'function') atualizarPreviewComissaoAvulsoVd();
}

function recalcVendaDeCusto(custoId, margemId, vendaId, totalFn) {
    var custo = Number(document.getElementById(custoId).value) || 0;
    var margem = Number(document.getElementById(margemId).value) || 0;
    document.getElementById(vendaId).value = (custo * (1 + margem / 100)).toFixed(2);
    totalFn();
}

function recalcMargemDeVenda(custoId, margemId, vendaId, totalFn) {
    var custo = Number(document.getElementById(custoId).value) || 0;
    var venda = Number(document.getElementById(vendaId).value) || 0;
    if (custo > 0) document.getElementById(margemId).value = (((venda / custo) - 1) * 100).toFixed(1);
    totalFn();
}

function fmtQtdEstoque(n, un) {
    var v = Math.round((Number(n) || 0) * 1000) / 1000;
    var txt = (Math.abs(v - Math.round(v)) < 1e-9) ? String(Math.round(v)) : String(v);
    return txt + ' ' + rotuloUnidade(un);
}

function calcularDisponivelEstoqueVenda(p) {
    var cadastro = Number(p && p.qtd) || 0;
    var reservado = qtdReservadaCarrinho(p && p.id);
    var livre = Math.round((cadastro - reservado) * 1000) / 1000;
    return { cadastro: cadastro, reservado: reservado, livre: livre };
}

function qtdReservadaCarrinho(produtoId) {
    return carrinhoVenda.reduce(function (s, it, idx) {
        if (vdItemEditIdx != null && idx === vdItemEditIdx) return s;
        return s + (it.produtoId === produtoId ? (Number(it.qtd) || 0) : 0);
    }, 0);
}

function atualizarResumoEstoqueVenda() {
    var info = document.getElementById('vdEstoqueInfo');
    if (!info) return;
    var p = produtoVendaSelecionado;
    if (!p) {
        info.style.display = 'none';
        info.className = 'estoque-resumo';
        info.innerHTML = '';
        return;
    }
    if (produtoEhServico(p) && !(typeof produtoControlaEstoque === 'function' && produtoControlaEstoque(p))) {
        info.className = 'estoque-resumo';
        info.innerHTML = '<strong>Tipo de serviço</strong> ' + esc(p.nome) +
            ' — não usa unidade cadastrada e <strong>não baixa estoque</strong>.';
        info.style.display = 'block';
        return;
    }
    var tipoDoc = document.getElementById('vdTipo').value;
    var un = document.getElementById('vdProdUn').value || p.unidade || 'un';
    var disp = calcularDisponivelEstoqueVenda(p);
    var qCampo = parseMoeda(document.getElementById('vdProdQtd').value) || 0;
    var livre = Math.max(0, disp.livre);
    var html = '<strong>Estoque disponível do produto</strong> ' + esc(p.nome) +
        ': <strong style="color:#f1c40f;font-size:1.05em">' + esc(fmtQtdEstoque(livre, un)) + '</strong>';
    html += '<br><span style="opacity:0.9">No cadastro: <strong>' + esc(fmtQtdEstoque(disp.cadastro, un)) +
        '</strong> · No carrinho: <strong>' + esc(fmtQtdEstoque(disp.reservado, un)) + '</strong>';
    if (codigoPecaDe(p)) html += ' · Cód. peça: <strong>' + esc(codigoPecaDe(p)) + '</strong>';
    if (p.codigo) html += ' · Barras: <strong>' + esc(p.codigo) + '</strong>';
    html += '</span>';

    if (tipoDoc === 'ORCAMENTO') {
        info.className = 'estoque-resumo estoque-orcamento';
        html += '<br><span style="color:#d2b4de">📄 Orçamento: pode lançar qualquer quantidade (não baixa estoque).</span>';
    } else if (livre <= 0) {
        info.className = 'estoque-resumo estoque-zero';
        html += '<br><span style="color:#ff6b6b;font-weight:800">⚠ Estoque 0 — venda direta bloqueada para este produto. Use Orçamento ou reponha o estoque.</span>';
    } else {
        info.className = 'estoque-resumo';
        if (qCampo > 0) {
            var depois = livre - qCampo;
            if (depois < -1e-9) {
                html += '<br><span style="color:#e74c3c;font-weight:700">⚠ Quantidade no campo (' +
                    esc(fmtQtdEstoque(qCampo, un)) + ') passa do disponível (' +
                    esc(fmtQtdEstoque(livre, un)) + ').</span>';
            } else {
                html += '<br><span style="color:#95a5a6">Se incluir esta qtd, saldo ficaria: <strong>' +
                    esc(fmtQtdEstoque(Math.max(0, depois), un)) + '</strong>.</span>';
            }
        }
    }
    info.innerHTML = html;
    info.style.display = 'block';
}

function preencherCamposProdutoEstoque() {
    var p = encontrarProdutoPorBusca(document.getElementById('vdProdBusca').value);
    produtoVendaSelecionado = p;
    if (!p) {
        document.getElementById('vdProdCusto').value = '';
        document.getElementById('vdProdVenda').value = '';
        document.getElementById('vdProdMargem').value = '';
        document.getElementById('vdProdUn').value = '';
        document.getElementById('vdProdTotal').value = '';
        atualizarResumoEstoqueVenda();
        var q = String(document.getElementById('vdProdBusca').value || '').trim();
        if (q) toast('Esse item não está no Cadastro de Produtos. Clique numa sugestão cadastrada ou cadastre o produto.');
        return;
    }
    document.getElementById('vdProdCusto').value = p.custo || 0;
    document.getElementById('vdProdVenda').value = p.venda || 0;
    var margem = (p.custo > 0) ? (((p.venda / p.custo) - 1) * 100) : 0;
    document.getElementById('vdProdMargem').value = margem.toFixed(1);
    document.getElementById('vdProdUn').value = p.unidade || '';
    document.getElementById('vdProdQtd').value = '1';
    atualizarTotalLinhaEstoque();
    atualizarResumoEstoqueVenda();
    if (produtoEhServico(p) && !(typeof produtoControlaEstoque === 'function' && produtoControlaEstoque(p))) {
        toast('Tipo de serviço: ' + p.nome + ' — sem unidade e sem baixa de estoque.');
        return;
    }
    var disp = calcularDisponivelEstoqueVenda(p);
    var un = p.unidade || 'un';
    var tipoDoc = document.getElementById('vdTipo').value;
    if (tipoDoc === 'VENDA' && disp.livre <= 0) {
        toast('Estoque disponível do produto ' + p.nome + ': 0 ' + rotuloUnidade(un) + ' — venda bloqueada.');
    } else {
        toast('Estoque disponível do produto ' + p.nome + ': ' + fmtQtdEstoque(Math.max(0, disp.livre), un));
    }
}

function calcTotaisVenda() {
    var sub = carrinhoVenda.reduce(function (s, it) { return s + (Number(it.total) || 0); }, 0);
    var descR = Number(document.getElementById('vdDescReais') && document.getElementById('vdDescReais').value) || 0;
    var descP = Number(document.getElementById('vdDescPerc') && document.getElementById('vdDescPerc').value) || 0;
    if (descR < 0) descR = 0;
    if (descP < 0) descP = 0;
    var aposReais = Math.max(0, sub - descR);
    var descPercValor = +(aposReais * descP / 100).toFixed(2);
    var total = Math.max(0, +(aposReais - descPercValor).toFixed(2));
    var splits = lerRecebimentosVenda();
    var somaSplit = splits.reduce(function (s, r) { return s + r.valor; }, 0);
    var recEl = document.getElementById('vdRecebido');
    var recebido;
    if (somaSplit > 0) {
        recebido = somaSplit;
        window._vdRecebidoFromSplit = true;
        if (recEl && !window._vdRecalcLock) {
            window._vdRecalcLock = true;
            recEl.value = String(recebido);
            window._vdRecalcLock = false;
        }
    } else {
        if (window._vdRecebidoFromSplit) {
            window._vdRecebidoFromSplit = false;
            if (recEl && !window._vdRecalcLock) recEl.value = '';
            recebido = 0;
        } else {
            recebido = Number(recEl && recEl.value) || 0;
        }
    }
    var status = (document.getElementById('vdStatus') && document.getElementById('vdStatus').value) || 'PAGO';
    if (status === 'PENDENTE') recebido = 0;
    var aberto = Math.max(0, +(total - recebido).toFixed(2));
    var troco = Math.max(0, +(recebido - total).toFixed(2));
    if (status === 'PAGO' && aberto > 0.009 && recebido > 0) {
        /* permanece parcial se não cobriu */
    }
    var setTxt = function (id, txt) {
        var el = document.getElementById(id);
        if (el) el.textContent = txt;
    };
    setTxt('vdSubtotalTxt', moeda(sub));
    setTxt('vdDescReaisTxt', descR ? ('− ' + moeda(descR)) : moeda(0));
    setTxt('vdDescPercTxt', descP ? ('− ' + moeda(descPercValor) + ' (' + descP + '%)') : moeda(0));
    setTxt('vdTotalTxt', moeda(total));
    setTxt('vdRecebidoTxt', moeda(recebido));
    setTxt('vdAbertoTxt', moeda(aberto));
    var trocoEl = document.getElementById('vdTrocoTxt');
    if (trocoEl) trocoEl.textContent = 'Troco: ' + moeda(troco);
    var resumo = document.getElementById('vdResumoOrcamentoTxt');
    if (resumo) {
        resumo.innerHTML =
            'Itens: ' + moeda(sub) +
            (descR ? '<br>Desconto R$: − ' + moeda(descR) : '') +
            (descP ? '<br>Desconto ' + descP + '%: − ' + moeda(descPercValor) : '') +
            '<br><span style="color:#86efac">TOTAL: ' + moeda(total) + '</span>' +
            (recebido ? '<br>Recebido: ' + moeda(recebido) : '') +
            (aberto > 0.009 ? '<br><span style="color:#fbbf24">Em aberto: ' + moeda(aberto) + '</span>' : '');
    }
    return {
        subtotal: sub,
        total: total,
        troco: troco,
        descontoReais: descR,
        descontoPerc: descP,
        descontoPercValor: descPercValor,
        valorRecebido: recebido,
        saldoAberto: aberto,
        recebimentos: splits
    };
}

function lerRecebimentosVenda() {
    var campos = [
        { id: 'vdRecDinheiro', forma: 'Dinheiro' },
        { id: 'vdRecPix', forma: 'PIX' },
        { id: 'vdRecDebito', forma: 'Cartão de Débito' },
        { id: 'vdRecCredito', forma: 'Cartão de Crédito' },
        { id: 'vdRecBoleto', forma: 'Boleto' }
    ];
    var out = [];
    campos.forEach(function (c) {
        var el = document.getElementById(c.id);
        var v = Number(el && el.value) || 0;
        if (v > 0) out.push({ forma: c.forma, valor: +v.toFixed(2) });
    });
    return out;
}

function preencherRecebimentosVenda(lista) {
    var map = {
        'Dinheiro': 'vdRecDinheiro',
        'PIX': 'vdRecPix',
        'Cartão de Débito': 'vdRecDebito',
        'Cartão de Crédito': 'vdRecCredito',
        'Boleto': 'vdRecBoleto'
    };
    Object.keys(map).forEach(function (k) {
        var el = document.getElementById(map[k]);
        if (el) el.value = '';
    });
    (lista || []).forEach(function (r) {
        var id = map[r.forma];
        if (!id) return;
        var el = document.getElementById(id);
        if (el) el.value = String(r.valor || '');
    });
}

function renderCarrinhoVenda() {
    var box = document.getElementById('vdCarrinhoLista');
    if (!carrinhoVenda.length) {
        box.innerHTML = '<p class="muted">Nenhum item.</p>';
    } else {
        box.innerHTML = carrinhoVenda.map(function (it, idx) {
            var tag = it.origem === 'estoque' ? 'ESTOQUE' : (it.origem === 'mao' ? 'MÃO DE OBRA' : 'AVULSO');
            var cor = it.origem === 'mao' ? '#1e9e5a' : (it.origem === 'estoque' ? '#2563a8' : '#d23b3b');
            var extra = '';
            var temComLinha = it.origem === 'mao' || (it.funcionarioId && it.tipoMao) || Number(it.comissaoValor) > 0.009;
            if (temComLinha) {
                var tipoLbl = it.tipoMao
                    ? ((typeof rotuloTipoMaoComissao === 'function') ? rotuloTipoMaoComissao(it.tipoMao) : it.tipoMao)
                    : (it.origem === 'mao' ? 'Serviço' : '');
                extra = '<span class="vd-cart-func">' +
                    esc(it.funcionarioNome || (it.origem === 'mao' ? 'sem funcionário' : '')) +
                    (tipoLbl ? ' · ' + esc(tipoLbl) : '') +
                    (Number(it.comissaoValor) > 0.009 ? ' · ' + moeda(it.comissaoValor) : '') +
                    '</span>';
            }
            var cls = 'vd-cart-linha' + (vdItemEditIdx === idx ? ' vd-cart-editando' : '');
            var btnEd = vdItemEditIdx === idx ? 'Cancelar' : 'Editar';
            var vendaVal = (typeof fmtNumOs === 'function') ? fmtNumOs(it.venda) : String(it.venda || '');
            return '<div class="' + cls + '">' +
                '<span class="vd-cart-tag" style="color:' + cor + '">' + tag + '</span>' +
                '<span class="vd-cart-info" title="' + esc(typeof rotuloLinhaPeca === 'function' ? rotuloLinhaPeca(it) : it.desc) + '">' +
                esc(typeof rotuloLinhaPeca === 'function' ? rotuloLinhaPeca(it) : it.desc) + extra +
                ' <span class="vd-cart-qtd">(' + esc(String(it.qtd)) + ' ' + esc(rotuloUnidade(it.unidade)) + ')</span></span>' +
                '<input class="vd-cart-edit" inputmode="decimal" data-vd-valor="' + idx + '" value="' +
                esc(vendaVal) + '" title="Valor de venda / mão de obra">' +
                '<span class="vd-cart-total">' + moeda(it.total) + '</span>' +
                '<button type="button" class="btn btn-secondary vd-cart-editar" data-vd-edit="' + idx + '">' + btnEd + '</button>' +
                '<button type="button" class="btn btn-danger vd-cart-rm" data-vd-rm="' + idx + '" title="Excluir item">×</button>' +
                '</div>';
        }).join('');
        box.querySelectorAll('[data-vd-rm]').forEach(function (b) {
            b.addEventListener('click', function () {
                var i = Number(b.getAttribute('data-vd-rm'));
                if (vdItemEditIdx === i) cancelarEdicaoItemVd();
                else if (vdItemEditIdx != null && vdItemEditIdx > i) vdItemEditIdx -= 1;
                carrinhoVenda.splice(i, 1);
                renderCarrinhoVenda();
                atualizarResumoEstoqueVenda();
            });
        });
        box.querySelectorAll('[data-vd-edit]').forEach(function (b) {
            b.addEventListener('click', function () {
                iniciarEdicaoItemVd(Number(b.getAttribute('data-vd-edit')));
            });
        });
        box.querySelectorAll('[data-vd-valor]').forEach(function (inp) {
            inp.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.keyCode === 13) { e.preventDefault(); inp.blur(); }
            });
            inp.addEventListener('change', function () {
                aplicarValorCarrinhoVd(Number(inp.getAttribute('data-vd-valor')), inp.value);
            });
        });
    }
    calcTotaisVenda();
    atualizarResumoEstoqueVenda();
}

var vdItemEditIdx = null;

function rotulosBotoesAddVd() {
    var bE = document.getElementById('btnVdAddEstoque');
    var bA = document.getElementById('btnVdAddAvulso');
    var bM = document.getElementById('btnVdAddMao');
    if (bE) bE.textContent = '➕ ADD';
    if (bA) bA.textContent = '➕ ADD';
    if (bM) bM.textContent = '➕ Serv';
}

function cancelarEdicaoItemVd() {
    vdItemEditIdx = null;
    rotulosBotoesAddVd();
}

function iniciarEdicaoItemVd(idx) {
    var it = carrinhoVenda[idx];
    if (!it) return;
    if (vdItemEditIdx === idx) {
        cancelarEdicaoItemVd();
        renderCarrinhoVenda();
        return;
    }
    vdItemEditIdx = idx;
    rotulosBotoesAddVd();
    if (it.origem === 'estoque') {
        var db = carregar();
        var p = (db.produtos || []).find(function (x) { return String(x.id) === String(it.produtoId); }) || null;
        produtoVendaSelecionado = p || {
            id: it.produtoId,
            nome: it.desc,
            codigo: it.codigo || '',
            unidade: it.unidade || 'un',
            custo: it.custo,
            venda: it.venda,
            qtd: 0
        };
        document.getElementById('vdProdBusca').value = it.codigo || it.desc || '';
        document.getElementById('vdProdCusto').value = it.custo || 0;
        document.getElementById('vdProdVenda').value = it.venda || 0;
        var margem = (Number(it.custo) > 0) ? (((Number(it.venda) / Number(it.custo)) - 1) * 100) : 0;
        document.getElementById('vdProdMargem').value = margem.toFixed(1);
        document.getElementById('vdProdUn').value = it.unidade || '';
        document.getElementById('vdProdQtd').value = String(it.qtd || 1);
        var selPF = document.getElementById('vdProdFuncId');
        if (selPF) selPF.value = it.funcionarioId || '';
        var selPT = document.getElementById('vdProdTipoComissao');
        if (selPT) selPT.value = it.tipoMao || '';
        var elAplEd = document.getElementById('vdProdAplicacao');
        if (elAplEd) elAplEd.value = descricaoPecaDe(it) || descricaoPecaDe(p) || '';
        atualizarTotalLinhaEstoque();
        atualizarResumoEstoqueVenda();
        if (typeof atualizarPreviewComissaoEstoqueVd === 'function') atualizarPreviewComissaoEstoqueVd();
        document.getElementById('btnVdAddEstoque').textContent = 'Salvar';
        try {
            document.getElementById('vdProdVenda').focus();
            document.getElementById('vdProdVenda').select();
        } catch (eF) { /* ok */ }
    } else if (it.origem === 'mao') {
        document.getElementById('vdMaoDesc').value = it.desc || '';
        document.getElementById('vdMaoValor').value = (typeof fmtNumOs === 'function')
            ? fmtNumOs(it.venda || it.total)
            : String(it.venda || '');
        var selF = document.getElementById('vdMaoFuncId');
        if (selF) selF.value = it.funcionarioId || '';
        var selT = document.getElementById('vdMaoTipoComissao');
        if (selT) selT.value = it.tipoMao || 'servico';
        document.getElementById('btnVdAddMao').textContent = 'Salvar';
        if (typeof atualizarPreviewComissaoVd === 'function') atualizarPreviewComissaoVd();
        try {
            document.getElementById('vdMaoValor').focus();
            document.getElementById('vdMaoValor').select();
        } catch (eF2) { /* ok */ }
    } else {
        document.getElementById('vdAvNome').value = it.desc || '';
        document.getElementById('vdAvQtd').value = String(it.qtd || 1);
        document.getElementById('vdAvUn').value = it.unidade || 'un';
        document.getElementById('vdAvCusto').value = it.custo || 0;
        document.getElementById('vdAvMargem').value = it.margem || 0;
        document.getElementById('vdAvVenda').value = it.venda || 0;
        var selAF = document.getElementById('vdAvFuncId');
        if (selAF) selAF.value = it.funcionarioId || '';
        var selAT = document.getElementById('vdAvTipoComissao');
        if (selAT) selAT.value = it.tipoMao || '';
        document.getElementById('btnVdAddAvulso').textContent = 'Salvar';
        atualizarTotalLinhaAvulso();
        if (typeof atualizarPreviewComissaoAvulsoVd === 'function') atualizarPreviewComissaoAvulsoVd();
        try {
            document.getElementById('vdAvVenda').focus();
            document.getElementById('vdAvVenda').select();
        } catch (eF3) { /* ok */ }
    }
    toast('Altere o valor e clique em Salvar.');
    renderCarrinhoVenda();
}

function aplicarValorCarrinhoVd(idx, raw) {
    var it = carrinhoVenda[idx];
    if (!it) return;
    var n = parseMoeda(raw);
    if (n < 0) n = 0;
    it.venda = n;
    var q = Number(it.qtd) || 1;
    it.total = +(q * n).toFixed(2);
    if (it.origem === 'mao') it.valor = n;
    recalcularComissaoItemVenda(it);
    renderCarrinhoVenda();
}

function substituirItemCarrinhoSeEditando(origem, item) {
    if (vdItemEditIdx == null || !carrinhoVenda[vdItemEditIdx] || carrinhoVenda[vdItemEditIdx].origem !== origem) {
        return false;
    }
    carrinhoVenda[vdItemEditIdx] = item;
    cancelarEdicaoItemVd();
    renderCarrinhoVenda();
    atualizarResumoEstoqueVenda();
    toast('Item atualizado.');
    return true;
}

function addItemCarrinho(item) {
    carrinhoVenda.push(item);
    renderCarrinhoVenda();
}

document.getElementById('vdProdBusca').addEventListener('change', preencherCamposProdutoEstoque);
document.getElementById('vdProdBusca').addEventListener('input', function () {
    if (!produtoVendaSelecionado) return;
    var t = String(this.value || '').trim();
    var p = produtoVendaSelecionado;
    var aindaOMesmo = typeof produtoQueryEhExata === 'function'
        ? produtoQueryEhExata(t, p)
        : (t && p && (t === p.nome || (p.codigo && t.indexOf(p.codigo) >= 0)));
    if (!aindaOMesmo) {
        produtoVendaSelecionado = null;
        atualizarResumoEstoqueVenda();
    }
});
document.getElementById('vdProdBusca').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
        if (typeof window.selecionarPrimeiraSugestaoCatalogo === 'function' &&
            window.selecionarPrimeiraSugestaoCatalogo('vdProdBusca')) {
            e.preventDefault();
            e.stopPropagation();
            return;
        }
        e.preventDefault();
        e.stopPropagation();
        preencherCamposProdutoEstoque();
    }
});
if (typeof window.enterProximoCampo === 'function') {
    window.enterProximoCampo(['vdProdAplicacao', 'vdProdUn', 'vdProdQtd', 'vdProdCusto', 'vdProdMargem', 'vdProdVenda',
        'vdProdFuncId', 'vdProdTipoComissao'], 'btnVdAddEstoque');
    window.enterProximoCampo(['vdAvNome', 'vdAvUn', 'vdAvQtd', 'vdAvCusto', 'vdAvMargem', 'vdAvVenda',
        'vdAvFuncId', 'vdAvTipoComissao'], 'btnVdAddAvulso');
    window.enterProximoCampo(['vdMaoDesc', 'vdMaoFuncId', 'vdMaoTipoComissao', 'vdMaoValor'], 'btnVdAddMao');
    window.enterProximoCampo(['prodCodPeca', 'prodNome', 'prodCat', 'prodTipo', 'prodCusto', 'prodVenda', 'prodQtd',
        'prodUn', 'prodDescricao'], 'btnSalvarProd');
    window.enterProximoCampo(['cliNome', 'cliApelido', 'cliCpf', 'cliCnpj', 'cliTel', 'cliEmail', 'cliCidade',
        'cliCep', 'cliEndereco', 'cliNumero'], 'btnSalvarCli');
}
['vdProdQtd', 'vdProdVenda', 'vdProdCusto'].forEach(function (id) {
    document.getElementById(id).addEventListener('input', function () {
        atualizarTotalLinhaEstoque();
        if (id === 'vdProdQtd') atualizarResumoEstoqueVenda();
        if (typeof atualizarPreviewComissaoEstoqueVd === 'function') atualizarPreviewComissaoEstoqueVd();
    });
});
document.getElementById('vdProdUn').addEventListener('change', atualizarResumoEstoqueVenda);
document.getElementById('vdProdCusto').addEventListener('input', function () {
    recalcVendaDeCusto('vdProdCusto', 'vdProdMargem', 'vdProdVenda', atualizarTotalLinhaEstoque);
    if (typeof atualizarPreviewComissaoEstoqueVd === 'function') atualizarPreviewComissaoEstoqueVd();
});
document.getElementById('vdProdMargem').addEventListener('input', function () {
    recalcVendaDeCusto('vdProdCusto', 'vdProdMargem', 'vdProdVenda', atualizarTotalLinhaEstoque);
});
document.getElementById('vdProdVenda').addEventListener('input', function () {
    recalcMargemDeVenda('vdProdCusto', 'vdProdMargem', 'vdProdVenda', atualizarTotalLinhaEstoque);
});

document.getElementById('btnVdAddEstoque').addEventListener('click', function () {
    if (!produtoVendaSelecionado) preencherCamposProdutoEstoque();
    var p = produtoVendaSelecionado;
    if (!p || !p.id) {
        if (!String(document.getElementById('vdProdBusca').value || '').trim()) {
            toast('Selecione um produto cadastrado no estoque (clique na lista).');
        }
        return;
    }
    var listaCad = ((typeof carregarMain === 'function' ? carregarMain() : carregar()).produtos || []);
    var cadastro = listaCad.find(function (x) { return x && String(x.id) === String(p.id); });
    if (!cadastro) { toast('Esse item não está no Cadastro de Produtos.'); return; }
    p = cadastro;
    produtoVendaSelecionado = p;
    var qtd = parseMoeda(document.getElementById('vdProdQtd').value);
    var venda = Number(document.getElementById('vdProdVenda').value) || 0;
    if (qtd <= 0) { toast('Informe a quantidade.'); return; }
    var tipoDoc = document.getElementById('vdTipo').value;
    var controlaEstVd = typeof produtoControlaEstoque === 'function' ? produtoControlaEstoque(p) : !produtoEhServico(p);
    var un = controlaEstVd ? (document.getElementById('vdProdUn').value || p.unidade || 'un') : 'serv';
    var disp = calcularDisponivelEstoqueVenda(p);
    var livre = disp.livre;

    /* Venda direta: só o que tem no estoque. Serviço (exceto alinhamento) e orçamento: sem baixa. */
    if (tipoDoc === 'VENDA' && controlaEstVd) {
        if (livre <= 0) {
            toast('Estoque disponível do produto ' + p.nome + ': 0 ' + rotuloUnidade(un) + ' — venda bloqueada.');
            atualizarResumoEstoqueVenda();
            return;
        }
        if (qtd > livre + 0.0001) {
            toast('Quantidade acima do disponível. Produto: ' + p.nome +
                ' · Disponível: ' + fmtQtdEstoque(livre, un) +
                ' · Você tentou: ' + fmtQtdEstoque(qtd, un));
            atualizarResumoEstoqueVenda();
            return;
        }
    }

    var itemEstoque = {
        origem: 'estoque',
        produtoId: p.id,
        codigo: p.codigo || '',
        codigoPeca: codigoPecaDe(p),
        desc: textoMaiusculoSalvar(p.nome),
        aplicacao: textoMaiusculoSalvar(document.getElementById('vdProdAplicacao') && document.getElementById('vdProdAplicacao').value || descricaoPecaDe(p)),
        qtd: qtd,
        unidade: un,
        custo: Number(document.getElementById('vdProdCusto').value) || 0,
        margem: Number(document.getElementById('vdProdMargem').value) || 0,
        venda: venda,
        total: qtd * venda,
        baixaEstoque: tipoDoc === 'VENDA' && controlaEstVd
    };
    aplicarComissaoCamposNoItemVenda(itemEstoque, 'vdProdFuncId', 'vdProdTipoComissao', qtd);
    if (substituirItemCarrinhoSeEditando('estoque', itemEstoque)) {
        document.getElementById('vdProdBusca').value = '';
        produtoVendaSelecionado = null;
        var elAplEdit = document.getElementById('vdProdAplicacao');
        if (elAplEdit) elAplEdit.value = '';
        atualizarResumoEstoqueVenda();
        document.getElementById('vdProdQtd').value = '1';
        if (typeof atualizarPreviewComissaoEstoqueVd === 'function') atualizarPreviewComissaoEstoqueVd();
        return;
    }
    addItemCarrinho(itemEstoque);
    document.getElementById('vdProdBusca').value = '';
    produtoVendaSelecionado = null;
    var elAplVd = document.getElementById('vdProdAplicacao');
    if (elAplVd) elAplVd.value = '';
    atualizarResumoEstoqueVenda();
    document.getElementById('vdProdQtd').value = '1';
    document.getElementById('vdProdBusca').focus();
    if (typeof atualizarPreviewComissaoEstoqueVd === 'function') atualizarPreviewComissaoEstoqueVd();
    if (Number(itemEstoque.comissaoValor) > 0.009) {
        toast('Peça adicionada. Comissão ' + moeda(itemEstoque.comissaoValor) +
            ' para ' + (itemEstoque.funcionarioNome || 'funcionário') + '.');
    } else if (tipoDoc === 'VENDA') {
        toast('Item adicionado. Estoque será baixado ao finalizar a venda.');
    } else {
        toast('Item no orçamento (sem baixa de estoque).');
    }
});

document.getElementById('vdTipo').addEventListener('change', function () {
    atualizarResumoEstoqueVenda();
    var tipo = this.value;
    if (tipo === 'ORCAMENTO') {
        toast('Modo Orçamento: quantidade livre — não baixa estoque.');
    } else {
        toast('Modo Venda Direta: só vende o que tem no estoque — baixa ao finalizar.');
    }
});

['vdAvQtd', 'vdAvVenda', 'vdAvCusto'].forEach(function (id) {
    document.getElementById(id).addEventListener('input', function () {
        atualizarTotalLinhaAvulso();
        if (typeof atualizarPreviewComissaoAvulsoVd === 'function') atualizarPreviewComissaoAvulsoVd();
    });
});
document.getElementById('vdAvCusto').addEventListener('input', function () {
    recalcVendaDeCusto('vdAvCusto', 'vdAvMargem', 'vdAvVenda', atualizarTotalLinhaAvulso);
    if (typeof atualizarPreviewComissaoAvulsoVd === 'function') atualizarPreviewComissaoAvulsoVd();
});
document.getElementById('vdAvMargem').addEventListener('input', function () {
    recalcVendaDeCusto('vdAvCusto', 'vdAvMargem', 'vdAvVenda', atualizarTotalLinhaAvulso);
});

document.getElementById('btnVdAddAvulso').addEventListener('click', function () {
    var desc = document.getElementById('vdAvNome').value.trim();
    var qtd = parseMoeda(document.getElementById('vdAvQtd').value) || 0;
    var venda = Number(document.getElementById('vdAvVenda').value) || 0;
    if (!desc) { toast('Informe a descrição do item avulso.'); return; }
    if (qtd <= 0 || venda < 0) { toast('Qtd e valor de venda inválidos.'); return; }
    var itemAvulso = {
        origem: 'avulso',
        produtoId: null,
        desc: textoMaiusculoSalvar(desc),
        qtd: qtd,
        unidade: document.getElementById('vdAvUn').value || 'un',
        custo: Number(document.getElementById('vdAvCusto').value) || 0,
        margem: Number(document.getElementById('vdAvMargem').value) || 0,
        venda: venda,
        total: qtd * venda
    };
    if (typeof vincularProdutoEstoqueNoItemOs === 'function') vincularProdutoEstoqueNoItemOs(itemAvulso);
    aplicarComissaoCamposNoItemVenda(itemAvulso, 'vdAvFuncId', 'vdAvTipoComissao', qtd);
    if (substituirItemCarrinhoSeEditando('avulso', itemAvulso)) {
        document.getElementById('vdAvNome').value = '';
        document.getElementById('vdAvQtd').value = '1';
        document.getElementById('vdAvVenda').value = '';
        document.getElementById('vdAvTotal').value = '';
        if (typeof atualizarPreviewComissaoAvulsoVd === 'function') atualizarPreviewComissaoAvulsoVd();
        return;
    }
    addItemCarrinho(itemAvulso);
    document.getElementById('vdAvNome').value = '';
    document.getElementById('vdAvQtd').value = '1';
    document.getElementById('vdAvVenda').value = '';
    document.getElementById('vdAvTotal').value = '';
    document.getElementById('vdAvNome').focus();
    if (typeof atualizarPreviewComissaoAvulsoVd === 'function') atualizarPreviewComissaoAvulsoVd();
    if (Number(itemAvulso.comissaoValor) > 0.009) {
        toast('Item avulso adicionado. Comissão ' + moeda(itemAvulso.comissaoValor) +
            ' para ' + (itemAvulso.funcionarioNome || 'funcionário') + '.');
    }
});

document.getElementById('btnVdAddMao').addEventListener('click', function () {
    var desc = textoMaiusculoSalvar(document.getElementById('vdMaoDesc').value);
    var valor = parseMoeda(document.getElementById('vdMaoValor').value);
    if (!desc) { toast('Informe a descrição da mão de obra.'); return; }
    var tipoMao = (document.getElementById('vdMaoTipoComissao') && document.getElementById('vdMaoTipoComissao').value) || 'servico';
    var mecId = '';
    var mecNome = '';
    var mecSelLinha = document.getElementById('vdMaoFuncId');
    var mecSel1 = document.getElementById('vdMecanicoId');
    var mecSel2 = document.getElementById('vdMecanicoId2');
    var mecSelInt = document.getElementById('vdFuncionarioId');
    var mecSel = (mecSelLinha && mecSelLinha.value)
        ? mecSelLinha
        : ((mecSel1 && mecSel1.value) ? mecSel1 : ((mecSel2 && mecSel2.value) ? mecSel2 : mecSelInt));
    if (mecSel && mecSel.value) {
        mecId = mecSel.value;
        mecNome = (mecSel.options[mecSel.selectedIndex] && mecSel.options[mecSel.selectedIndex].text) || '';
        if (mecNome.indexOf('usar funcionário') >= 0) mecNome = '';
    }
    var dadosMo = { pct: 0, valorFixo: 0, nome: '' };
    if (mecId && typeof obterDadosComissaoFuncionario === 'function') {
        dadosMo = obterDadosComissaoFuncionario(mecId, tipoMao);
    }
    var comissaoValor = 0;
    if (typeof ehTipoMaoAmortOriginal === 'function' && ehTipoMaoAmortOriginal(tipoMao)) {
        comissaoValor = Number(dadosMo.valorFixo) || 0;
    } else if (typeof calcularValorComissaoMao === 'function') {
        comissaoValor = calcularValorComissaoMao(valor, dadosMo.pct || 0);
    } else {
        comissaoValor = +((valor * (dadosMo.pct || 0)) / 100).toFixed(2);
    }
    var itemMao = {
        origem: 'mao',
        tipo: 'mao',
        tipoMao: tipoMao,
        produtoId: null,
        desc: desc,
        qtd: 1,
        unidade: 'serv',
        custo: 0,
        margem: 0,
        venda: valor,
        total: valor,
        funcionarioId: mecId,
        funcionarioNome: mecNome || dadosMo.nome || '',
        comissaoPct: dadosMo.pct || 0,
        comissaoValor: comissaoValor
    };
    if (typeof vincularProdutoEstoqueNoItemOs === 'function') {
        vincularProdutoEstoqueNoItemOs(itemMao, typeof produtoMaoVendaSelecionado !== 'undefined' ? produtoMaoVendaSelecionado : null);
    }
    produtoMaoVendaSelecionado = null;
    if (substituirItemCarrinhoSeEditando('mao', itemMao)) {
        document.getElementById('vdMaoDesc').value = '';
        document.getElementById('vdMaoValor').value = '';
        if (typeof atualizarPreviewComissaoVd === 'function') atualizarPreviewComissaoVd();
        return;
    }
    addItemCarrinho(itemMao);
    document.getElementById('vdMaoDesc').value = '';
    document.getElementById('vdMaoValor').value = '';
    document.getElementById('vdMaoDesc').focus();
    if (typeof atualizarPreviewComissaoVd === 'function') atualizarPreviewComissaoVd();
    if (itemMao.baixaEstoque) {
        toast('Mão de obra adicionada. Baixa estoque ao finalizar a venda.');
    }
});

function aplicarComissaoCamposNoItemVenda(item, funcId, tipoId, qtd) {
    var selF = document.getElementById(funcId);
    var selT = document.getElementById(tipoId);
    var fid = selF && selF.value ? selF.value : '';
    var tipoMao = selT && selT.value ? selT.value : '';
    item.funcionarioId = '';
    item.tipoMao = '';
    item.funcionarioNome = '';
    item.comissaoPct = 0;
    item.comissaoValor = 0;
    if (!fid || !tipoMao) return item;
    item.funcionarioId = fid;
    item.tipoMao = tipoMao;
    var nomeSel = '';
    if (selF && selF.selectedIndex >= 0 && selF.options[selF.selectedIndex]) {
        nomeSel = selF.options[selF.selectedIndex].text || '';
        if (nomeSel.indexOf('sem comissão') >= 0 || nomeSel.indexOf('usar funcionário') >= 0) nomeSel = '';
    }
    var dados = { pct: 0, valorFixo: 0, nome: nomeSel };
    if (typeof obterDadosComissaoFuncionario === 'function') {
        dados = obterDadosComissaoFuncionario(fid, tipoMao);
        if (!dados.nome) dados.nome = nomeSel;
    }
    item.funcionarioNome = dados.nome || nomeSel || '';
    var q = Math.max(1, Number(qtd) || 1);
    if (typeof ehTipoMaoAmortOriginal === 'function' && ehTipoMaoAmortOriginal(tipoMao)) {
        item.comissaoPct = 0;
        item.comissaoValor = +((Number(dados.valorFixo) || 0) * q).toFixed(2);
    } else if (typeof calcularValorComissaoMao === 'function') {
        item.comissaoPct = dados.pct || 0;
        var ehMaoItem = (item.origem || item.tipo || '') === 'mao';
        if (!ehMaoItem) {
            item.comissaoSobreLucro = true;
            item.comissaoBase = typeof baseLucroPeca === 'function' ? baseLucroPeca(item) : 0;
        }
        var base = (!ehMaoItem && typeof baseItemComissao === 'function')
            ? baseItemComissao(item)
            : (Number(item.total != null ? item.total : item.venda) || 0);
        item.comissaoValor = calcularValorComissaoMao(base, item.comissaoPct);
    } else {
        item.comissaoPct = dados.pct || 0;
        var base2 = Number(item.total != null ? item.total : item.venda) || 0;
        item.comissaoValor = +((base2 * (item.comissaoPct || 0)) / 100).toFixed(2);
    }
    return item;
}

function atualizarPreviewComissaoCamposVenda(funcId, tipoId, qtdId, vendaId, previewId) {
    var el = document.getElementById(previewId);
    if (!el) return;
    var fid = document.getElementById(funcId) && document.getElementById(funcId).value;
    var tipo = document.getElementById(tipoId) && document.getElementById(tipoId).value;
    if (!fid || !tipo) {
        el.textContent = 'Sem comissão nesta peça — escolha funcionário e tipo (ex.: Amortecedor) se ele fez o serviço.';
        el.style.color = '#94a3b8';
        return;
    }
    if (typeof obterDadosComissaoFuncionario !== 'function') {
        el.textContent = '';
        return;
    }
    var dados = obterDadosComissaoFuncionario(fid, tipo);
    var tipoLbl = (typeof rotuloTipoMaoComissao === 'function') ? rotuloTipoMaoComissao(tipo) : tipo;
    var qtd = Math.max(1, parseMoeda(document.getElementById(qtdId) && document.getElementById(qtdId).value) || 1);
    if (typeof ehTipoMaoAmortOriginal === 'function' && ehTipoMaoAmortOriginal(tipo)) {
        var fixo = Number(dados.valorFixo) || 0;
        if (!(fixo > 0)) {
            el.textContent = (dados.nome || 'Funcionário') + ' — sem R$ de ' + tipoLbl.toLowerCase() + ' no cadastro.';
            el.style.color = '#ffb4b4';
            return;
        }
        el.textContent = (dados.nome || 'Funcionário') + ' · ' + tipoLbl + ': ' + moeda(fixo) +
            (qtd > 1 ? ' × ' + qtd + ' = ' + moeda(fixo * qtd) : ' (fixo)');
        el.style.color = '#8fe0b8';
        return;
    }
    var venda = Number(document.getElementById(vendaId) && document.getElementById(vendaId).value) || 0;
    var custoId = vendaId === 'vdProdVenda' ? 'vdProdCusto' : (vendaId === 'vdAvVenda' ? 'vdAvCusto' : '');
    var custo = custoId ? (Number(document.getElementById(custoId) && document.getElementById(custoId).value) || 0) : 0;
    var itemPrev = { origem: 'estoque', qtd: qtd, venda: venda, custo: custo, total: qtd * venda, comissaoSobreLucro: true };
    var base = typeof baseLucroPeca === 'function' ? baseLucroPeca(itemPrev) : Math.max(0, (venda - custo) * qtd);
    var com = (typeof calcularValorComissaoMao === 'function')
        ? calcularValorComissaoMao(base, dados.pct || 0)
        : +((base * (dados.pct || 0)) / 100).toFixed(2);
    el.textContent = typeof textoPreviewComissao === 'function'
        ? textoPreviewComissao(dados.nome, tipoLbl, base, dados.pct || 0, com, 'lucro')
        : ((dados.nome || 'Funcionário') + ' · ' + tipoLbl + ': base ' + moeda(base) +
            ' · ' + (dados.pct || 0) + '% → ' + moeda(com));
    el.style.color = '#8fe0b8';
}

function atualizarPreviewComissaoEstoqueVd() {
    if (typeof atualizarRotulosTipoMaoOriginal === 'function') atualizarRotulosTipoMaoOriginal();
    atualizarPreviewComissaoCamposVenda('vdProdFuncId', 'vdProdTipoComissao', 'vdProdQtd', 'vdProdVenda', 'vdProdComissaoPreview');
}
function atualizarPreviewComissaoAvulsoVd() {
    if (typeof atualizarRotulosTipoMaoOriginal === 'function') atualizarRotulosTipoMaoOriginal();
    atualizarPreviewComissaoCamposVenda('vdAvFuncId', 'vdAvTipoComissao', 'vdAvQtd', 'vdAvVenda', 'vdAvComissaoPreview');
}

function recalcularComissaoItemVenda(it) {
    if (!it) return;
    var ehMao = (it.origem || it.tipo || '') === 'mao';
    var tipoMao = it.tipoMao || (ehMao ? 'servico' : '');
    if (!it.funcionarioId || !tipoMao) {
        if (!ehMao) {
            it.comissaoPct = 0;
            it.comissaoValor = 0;
        }
        return;
    }
    var pctJa = it.comissaoPct != null && it.comissaoPct !== '';
    var dadosMo = { pct: pctJa ? Number(it.comissaoPct) || 0 : 0, valorFixo: 0, nome: it.funcionarioNome || '' };
    if (typeof obterDadosComissaoFuncionario === 'function') {
        var dadosCad = obterDadosComissaoFuncionario(it.funcionarioId, tipoMao);
        if (!it.funcionarioNome) it.funcionarioNome = dadosCad.nome;
        dadosMo.valorFixo = dadosCad.valorFixo;
        if (!pctJa) dadosMo.pct = dadosCad.pct || 0;
    }
    var q = Math.max(1, Number(it.qtd) || 1);
    if (!ehMao && it.comissaoSobreLucro === true && typeof baseLucroPeca === 'function') {
        it.comissaoBase = baseLucroPeca(it);
    }
    var base = (!ehMao && typeof baseItemComissao === 'function')
        ? baseItemComissao(it)
        : (Number(it.total != null ? it.total : ((Number(it.venda) || 0) * q)) || 0);
    if (typeof ehTipoMaoAmortOriginal === 'function' && ehTipoMaoAmortOriginal(tipoMao)) {
        it.comissaoPct = 0;
        it.comissaoValor = +((Number(dadosMo.valorFixo) || 0) * q).toFixed(2);
    } else if (typeof calcularValorComissaoMao === 'function') {
        it.comissaoPct = dadosMo.pct || 0;
        it.comissaoValor = calcularValorComissaoMao(base, it.comissaoPct);
    } else {
        it.comissaoPct = dadosMo.pct || 0;
        it.comissaoValor = +((base * (it.comissaoPct || 0)) / 100).toFixed(2);
    }
}

function atualizarPreviewComissaoVd() {
    if (typeof atualizarRotulosTipoMaoOriginal === 'function') atualizarRotulosTipoMaoOriginal();
    var el = document.getElementById('vdMaoComissaoPreview');
    if (!el) return;
    var fid = (document.getElementById('vdMaoFuncId') && document.getElementById('vdMaoFuncId').value) ||
        (document.getElementById('vdMecanicoId') && document.getElementById('vdMecanicoId').value) ||
        (document.getElementById('vdMecanicoId2') && document.getElementById('vdMecanicoId2').value) || '';
    var tipo = (document.getElementById('vdMaoTipoComissao') && document.getElementById('vdMaoTipoComissao').value) || 'servico';
    var valor = parseMoeda(document.getElementById('vdMaoValor') && document.getElementById('vdMaoValor').value);
    if (!fid) {
        el.textContent = 'Escolha o funcionário desta linha (ou o Funcionário 1 / 2 acima).';
        el.style.color = '#fbbf24';
        return;
    }
    if (typeof obterDadosComissaoFuncionario !== 'function') {
        el.textContent = '';
        return;
    }
    var dados = obterDadosComissaoFuncionario(fid, tipo);
    var tipoLbl = (typeof rotuloTipoMaoComissao === 'function') ? rotuloTipoMaoComissao(tipo) : tipo;
    if (typeof ehTipoMaoAmortOriginal === 'function' && ehTipoMaoAmortOriginal(tipo)) {
        if (!(dados.valorFixo > 0)) {
            el.textContent = (dados.nome || 'Funcionário') + ' — sem R$ de ' + tipoLbl.toLowerCase() + ' no cadastro.';
            el.style.color = '#ffb4b4';
            return;
        }
        el.textContent = (dados.nome || 'Funcionário') + ' · ' + tipoLbl + ': ' + moeda(dados.valorFixo) + ' (fixo)';
        el.style.color = '#8fe0b8';
        return;
    }
    var com = (typeof calcularValorComissaoMao === 'function')
        ? calcularValorComissaoMao(valor, dados.pct || 0)
        : +((valor * (dados.pct || 0)) / 100).toFixed(2);
    el.textContent = (dados.nome || 'Funcionário') + ' · ' + tipoLbl + ': ' + (dados.pct || 0) + '%' +
        (valor > 0 ? ' → ' + moeda(com) : '');
    el.style.color = '#8fe0b8';
}

['vdDescReais', 'vdDescPerc', 'vdRecebido', 'vdRecDinheiro', 'vdRecPix', 'vdRecDebito', 'vdRecCredito', 'vdRecBoleto', 'vdStatus'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('input', calcTotaisVenda);
    if (el && id === 'vdStatus') el.addEventListener('change', calcTotaisVenda);
});
['vdMaoFuncId', 'vdMaoTipoComissao', 'vdMecanicoId', 'vdMecanicoId2'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('change', atualizarPreviewComissaoVd);
});
var vdMaoValorEl = document.getElementById('vdMaoValor');
if (vdMaoValorEl) vdMaoValorEl.addEventListener('input', atualizarPreviewComissaoVd);
['vdProdFuncId', 'vdProdTipoComissao'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('change', atualizarPreviewComissaoEstoqueVd);
});
['vdAvFuncId', 'vdAvTipoComissao'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('change', atualizarPreviewComissaoAvulsoVd);
});

function limparVendaForm() {
    vendaEmEdicaoId = null;
    cancelarEdicaoItemVd();
    carrinhoVenda = [];
    produtoVendaSelecionado = null;
    document.getElementById('vdCliente').value = '';
    var hidVdLimpa = document.getElementById('vdClienteId');
    if (hidVdLimpa) hidVdLimpa.value = '';
    document.getElementById('vdPlaca').value = '';
    var placaInt = document.getElementById('vdPlacaInterno');
    if (placaInt) placaInt.value = '';
    var selFunc = document.getElementById('vdFuncionarioId');
    if (selFunc) selFunc.value = '';
    var selMec = document.getElementById('vdMecanicoId');
    if (selMec) selMec.value = '';
    var selMec2 = document.getElementById('vdMecanicoId2');
    if (selMec2) selMec2.value = '';
    var selMaoF = document.getElementById('vdMaoFuncId');
    if (selMaoF) selMaoF.value = '';
    var selPF = document.getElementById('vdProdFuncId');
    if (selPF) selPF.value = '';
    var selPT = document.getElementById('vdProdTipoComissao');
    if (selPT) selPT.value = '';
    var selAF = document.getElementById('vdAvFuncId');
    if (selAF) selAF.value = '';
    var selAT = document.getElementById('vdAvTipoComissao');
    if (selAT) selAT.value = '';
    document.getElementById('vdProdBusca').value = '';
    document.getElementById('vdObs').value = '';
    document.getElementById('vdDescReais').value = '0';
    document.getElementById('vdDescPerc').value = '0';
    document.getElementById('vdRecebido').value = '';
    if (typeof preencherRecebimentosVenda === 'function') preencherRecebimentosVenda([]);
    document.getElementById('vdTipo').value = 'VENDA';
    document.getElementById('vdStatus').value = 'PAGO';
    document.getElementById('vdForma').value = 'Dinheiro';
    prepararVendaForm();
    renderCarrinhoVenda();
    atualizarResumoEstoqueVenda();
    if (typeof atualizarPreviewComissaoVd === 'function') atualizarPreviewComissaoVd();
    if (typeof atualizarPreviewComissaoEstoqueVd === 'function') atualizarPreviewComissaoEstoqueVd();
    if (typeof atualizarPreviewComissaoAvulsoVd === 'function') atualizarPreviewComissaoAvulsoVd();
}

document.getElementById('btnVdLimpar').addEventListener('click', function () {
    limparVendaForm();
    toast('Venda limpa.');
});

document.getElementById('btnVdFinalizar').addEventListener('click', function () {
    var db = carregar();
    var interno = canalVendas === 'interno';
    var clienteNome = '';
    var resolvido = { ok: false, clienteAvulso: true, clienteId: null };
    var funcionarioId = null;
    var funcionarioNome = '';
    var placa = '';

    if (interno) {
        funcionarioId = document.getElementById('vdFuncionarioId').value;
        var func = (db.funcionarios || []).find(function (f) { return f.id === funcionarioId; });
        if (!func || func.ativo === false) {
            toast('Selecione um funcionário ativo. Cadastre em Modo interno → Cadastro de Funcionários.');
            return;
        }
        funcionarioNome = func.nome;
        clienteNome = func.nome;
        placa = (document.getElementById('vdPlacaInterno').value || '').toUpperCase().trim();
    } else {
        var textoVd = document.getElementById('vdCliente').value;
        var hidVd = document.getElementById('vdClienteId');
        var idVd = hidVd ? String(hidVd.value || '').trim() : '';
        var cVd = idVd ? clientePorId(db, idVd) : null;
        if (cVd && textoBateComCliente(cVd, textoVd)) {
            resolvido = { ok: true, clienteId: cVd.id, clienteNome: cVd.nome, clienteAvulso: false };
            clienteNome = cVd.nome;
        } else {
            resolvido = resolverClienteAtendimento(db, textoVd);
            clienteNome = (resolvido.ok && !resolvido.clienteAvulso)
                ? resolvido.clienteNome
                : nomeDigitadoSemTelefone(textoMaiusculoSalvar(textoVd));
        }
        placa = (document.getElementById('vdPlaca').value || '').toUpperCase().trim();
    }
    var mecanicoId = '';
    var mecanicoNome = '';
    var mecanicoId2 = '';
    var mecanicoNome2 = '';
    var selMecDoc = document.getElementById('vdMecanicoId');
    var selMecDoc2 = document.getElementById('vdMecanicoId2');
    if (!interno && selMecDoc && selMecDoc.value) {
        mecanicoId = selMecDoc.value;
        mecanicoNome = (selMecDoc.options[selMecDoc.selectedIndex] && selMecDoc.options[selMecDoc.selectedIndex].text) || '';
    } else if (interno) {
        mecanicoId = funcionarioId || '';
        mecanicoNome = funcionarioNome || '';
    }
    if (!interno && selMecDoc2 && selMecDoc2.value) {
        mecanicoId2 = selMecDoc2.value;
        mecanicoNome2 = (selMecDoc2.options[selMecDoc2.selectedIndex] && selMecDoc2.options[selMecDoc2.selectedIndex].text) || '';
    }
    carrinhoVenda.forEach(function (it) {
        if (!it) return;
        var ehMao = (it.origem || it.tipo || '') === 'mao';
        if (ehMao && !it.funcionarioId) {
            if (mecanicoId) {
                it.funcionarioId = mecanicoId;
                it.funcionarioNome = mecanicoNome;
            } else if (mecanicoId2) {
                it.funcionarioId = mecanicoId2;
                it.funcionarioNome = mecanicoNome2;
            }
        }
        recalcularComissaoItemVenda(it);
    });
    var tipo = document.getElementById('vdTipo').value;
    /* Orçamento (oficina/balcão): placa, itens e até cliente não bloqueiam */
    if (tipo !== 'ORCAMENTO') {
        if (!interno && !clienteNome) { toast('Informe o cliente (cadastrado ou avulso).'); return; }
        if (!carrinhoVenda.length) { toast('Adicione itens ao carrinho.'); return; }
    } else {
        if (!clienteNome) {
            clienteNome = 'Orçamento';
            resolvido = { ok: false, clienteAvulso: true, clienteId: null };
        }
    }

    var totais = calcTotaisVenda();
    var status = document.getElementById('vdStatus').value;
    var forma = document.getElementById('vdForma').value;
    var recebidoSave = Number(totais.valorRecebido) || 0;
    var abertoSave = Number(totais.saldoAberto) || 0;
    if (status === 'PENDENTE' && recebidoSave < 0.01) {
        status = 'PENDENTE';
        recebidoSave = 0;
        abertoSave = totais.total;
    } else if (abertoSave < 0.01 && recebidoSave > 0) {
        status = 'PAGO';
        abertoSave = 0;
    } else if (recebidoSave > 0.009 && abertoSave > 0.009) {
        status = 'PARCIAL';
    } else if (status === 'PARCIAL' && recebidoSave < 0.01) {
        status = 'PENDENTE';
        abertoSave = totais.total;
    } else if (status === 'PAGO' && recebidoSave < 0.01 && tipo === 'VENDA') {
        recebidoSave = totais.total;
        abertoSave = 0;
        totais.valorRecebido = recebidoSave;
        totais.saldoAberto = 0;
        if (!(totais.recebimentos && totais.recebimentos.length)) {
            totais.recebimentos = [{ forma: forma, valor: recebidoSave }];
        }
    }
    totais.valorRecebido = recebidoSave;
    totais.saldoAberto = abertoSave;
    var numero = Number(document.getElementById('vdNumero').value) || proximoNumeroVenda(db);
    var editando = !!vendaEmEdicaoId;
    var docExistente = editando
        ? (db.orcamentos || []).find(function (x) { return x && String(x.id) === String(vendaEmEdicaoId); })
        : null;
    if (editando && !docExistente) {
        toast('Documento em edição não encontrado. Abra de novo pelo botão Editar.');
        return;
    }
    if (editando && docExistente && typeof alteracaoFinanceiraVenda === 'function' &&
        alteracaoFinanceiraVenda(docExistente, {
            valor: totais.total,
            valorRecebido: totais.valorRecebido,
            descontoReais: totais.descontoReais,
            descontoPerc: totais.descontoPerc,
            itens: carrinhoVenda
        })) {
        alert('Esta venda já tem recebimento. Não dá para mudar valor, desconto ou recebimento. Estorne antes de editar.');
        return;
    }

    /* Baixa de estoque da venda: item que continua não devolve; removido devolve; novo baixa. */
    var estoqueBaixadoVenda = null;
    if (tipo === 'VENDA' && typeof aplicarEstoqueVendaRegras === 'function') {
        var docEstoque = { id: editando ? docExistente.id : 'nova', tipo: 'VENDA', itens: carrinhoVenda };
        var precisoVd = mapaNecessidadeVenda(docEstoque);
        var jaVd = editando && docExistente
            ? (docExistente.estoqueBaixado != null ? docExistente.estoqueBaixado : mapaNecessidadeVenda(docExistente))
            : {};
        var faltaVd = null;
        Object.keys(precisoVd).forEach(function (pidVd) {
            var deltaVd = (Number(precisoVd[pidVd]) || 0) - (Number(jaVd[pidVd]) || 0);
            if (!(deltaVd > 0) || faltaVd) return;
            var prodVd = (db.produtos || []).find(function (p) { return p && String(p.id) === String(pidVd); });
            var temVd = prodVd ? Number(prodVd.qtd) || 0 : 0;
            if (!prodVd || deltaVd > temVd + 0.0001) faltaVd = prodVd || { nome: pidVd, qtd: 0, unidade: 'un' };
        });
        if (faltaVd) {
            toast('Estoque disponível do produto ' + (faltaVd.nome || '') + ': ' +
                fmtQtdEstoque(Number(faltaVd.qtd) || 0, faltaVd.unidade || 'un') +
                ' — insuficiente para finalizar.');
            return;
        }
        aplicarEstoqueVendaRegras(db, docEstoque, editando ? docExistente : null);
        estoqueBaixadoVenda = docEstoque.estoqueBaixado || {};
    } else if (tipo === 'VENDA' && !editando) {
        var necessidade = {};
        for (var i = 0; i < carrinhoVenda.length; i++) {
            var it = carrinhoVenda[i];
            if (typeof vincularProdutoEstoqueNoItemOs === 'function') vincularProdutoEstoqueNoItemOs(it, null, db);
            if (!it.produtoId || it.baixaEstoque === false) continue;
            var prodCart = (db.produtos || []).find(function (p) { return p && p.id === it.produtoId; });
            if (!prodCart) continue;
            if (typeof produtoControlaEstoque === 'function' ? !produtoControlaEstoque(prodCart) : (produtoEhServico(prodCart) || it.unidade === 'serv')) continue;
            necessidade[it.produtoId] = (necessidade[it.produtoId] || 0) + (Number(it.qtd) || 1);
        }
        var ids = Object.keys(necessidade);
        for (var j = 0; j < ids.length; j++) {
            var pid = ids[j];
            var pi = db.produtos.findIndex(function (p) { return p.id === pid; });
            if (pi < 0) {
                toast('Produto do carrinho não encontrado no estoque.');
                return;
            }
            var prod = db.produtos[pi];
            var tem = Number(prod.qtd) || 0;
            var precisa = necessidade[pid];
            if (precisa > tem + 0.0001) {
                toast('Estoque disponível do produto ' + (prod.nome || '') + ': ' +
                    fmtQtdEstoque(tem, prod.unidade || 'un') +
                    ' — insuficiente para finalizar (precisa ' + fmtQtdEstoque(precisa, prod.unidade || 'un') + ').');
                return;
            }
        }
        for (var k = 0; k < ids.length; k++) {
            var pid2 = ids[k];
            var pi2 = db.produtos.findIndex(function (p) { return p.id === pid2; });
            var novo = (Number(db.produtos[pi2].qtd) || 0) - necessidade[pid2];
            db.produtos[pi2].qtd = Math.round(Math.max(0, novo) * 1000) / 1000;
            db.produtos[pi2].atualizadoEm = new Date().toISOString();
        }
    }

    var doc = {
        id: editando ? docExistente.id : uid(),
        numero: numero,
        tipo: tipo,
        clienteId: !interno && resolvido.ok && !resolvido.clienteAvulso ? resolvido.clienteId : null,
        clienteNome: clienteNome,
        clienteAvulso: interno ? false : !(resolvido.ok && !resolvido.clienteAvulso),
        vendaFuncionario: interno,
        funcionarioId: funcionarioId,
        funcionarioNome: funcionarioNome,
        mecanicoId: mecanicoId || funcionarioId || '',
        mecanicoNome: mecanicoNome || funcionarioNome || '',
        mecanicoId2: mecanicoId2 || '',
        mecanicoNome2: mecanicoNome2 || '',
        placa: placa,
        statusPagamento: status,
        formaPagamento: forma,
        dataEmissao: dataISODia(document.getElementById('vdEmissao').value)
            || dataISODia(editando && docExistente && docExistente.dataEmissao)
            || hojeISO(),
        dataVencimento: document.getElementById('vdVenc').value,
        itens: carrinhoVenda.slice(),
        subtotal: totais.subtotal,
        descontoReais: totais.descontoReais,
        descontoPerc: totais.descontoPerc,
        descontoPercValor: totais.descontoPercValor,
        valor: totais.total,
        valorRecebido: totais.valorRecebido,
        saldoAberto: totais.saldoAberto,
        recebimentos: (totais.recebimentos || []).slice(),
        troco: totais.troco,
        observacao: document.getElementById('vdObs').value.trim(),
        descricao: carrinhoVenda.map(function (x) { return x.desc; }).join(', '),
        criadoEm: isoComDataLocal(
            dataISODia(document.getElementById('vdEmissao').value)
            || dataISODia(editando && docExistente && docExistente.dataEmissao)
            || hojeISO()
        ),
        atualizadoEm: new Date().toISOString(),
        estoqueBaixado: estoqueBaixadoVenda || (editando && docExistente ? docExistente.estoqueBaixado : undefined),
        estoqueDevolvido: false
    };
    if (!db.orcamentos) db.orcamentos = [];
    if (editando) {
        var idxDoc = db.orcamentos.findIndex(function (x) { return x && String(x.id) === String(doc.id); });
        if (idxDoc >= 0) db.orcamentos[idxDoc] = doc;
        else db.orcamentos.push(doc);
    } else {
        db.orcamentos.push(doc);
    }

    function removerLancamentosVenda(vid) {
        db.caixa = (db.caixa || []).filter(function (l) { return String(l.vendaId || '') !== String(vid); });
        db.caixaBanco = (db.caixaBanco || []).filter(function (l) { return String(l.vendaId || '') !== String(vid); });
        db.pendentes = (db.pendentes || []).filter(function (l) { return String(l.vendaId || '') !== String(vid); });
    }

    /* Destino financeiro — splits, parcial e orçamento também lançam */
    var valorPend = 0;
    if (tipo === 'VENDA' || tipo === 'ORCAMENTO') {
        if (editando) removerLancamentosVenda(doc.id);
        var rotuloDoc = (tipo === 'ORCAMENTO' ? 'Orçamento' : 'Venda') + ' Nº ' + numero;
        var splitsPost = (totais.recebimentos && totais.recebimentos.length)
            ? totais.recebimentos.slice()
            : [];
        if (!splitsPost.length && status !== 'PENDENTE' && (Number(totais.valorRecebido) || 0) > 0.009) {
            splitsPost = [{ forma: forma, valor: Number(totais.valorRecebido) }];
        }
        splitsPost = splitsPost.map(function (r) {
            return {
                id: r.id || uid(),
                forma: r.forma,
                valor: r.valor,
                em: r.em || doc.criadoEm
            };
        });
        if (Number(totais.troco) > 0.009) {
            var trocoRest = Number(totais.troco);
            for (var si = 0; si < splitsPost.length; si++) {
                if (String(splitsPost[si].forma || '') === 'Dinheiro' && splitsPost[si].valor >= trocoRest) {
                    splitsPost[si].valor = +(splitsPost[si].valor - trocoRest).toFixed(2);
                    break;
                }
            }
            splitsPost = splitsPost.filter(function (r) { return (Number(r.valor) || 0) > 0.009; });
        }
        if (tipo === 'VENDA' && status === 'PAGO' && !splitsPost.length) {
            var vForceCx = (typeof numeroCampoInformado === 'function' && numeroCampoInformado(totais, 'total'))
                ? Math.max(0, Number(totais.total) || 0)
                : (Number(totais.total) || Number(totais.valorRecebido) || 0);
            if (vForceCx > 0.009) {
                splitsPost = [{ id: uid(), forma: forma || 'Dinheiro', valor: vForceCx, em: doc.criadoEm }];
            }
        }
        doc.recebimentos = splitsPost.slice();
        splitsPost.forEach(function (r) {
            var lanc = montarLancEntradaVendaOficina(doc, r);
            if (formaPagamentoEhDigital(lanc.forma)) {
                if (!db.caixaBanco) db.caixaBanco = [];
                lanc.conta = 'banco';
                db.caixaBanco.push(lanc);
            } else {
                if (!db.caixa) db.caixa = [];
                lanc.conta = 'balcao';
                db.caixa.push(lanc);
            }
        });
        if (status === 'PENDENTE') valorPend = Number(totais.total) || 0;
        else if (status === 'PARCIAL') valorPend = Number(totais.saldoAberto) || 0;
        if (valorPend > 0.009) {
            if (!db.pendentes) db.pendentes = [];
            db.pendentes.push({
                id: uid(),
                cliente: clienteNome,
                clienteId: doc.clienteId || null,
                descricao: rotuloDoc + ' — saldo em aberto',
                valor: +valorPend.toFixed(2),
                vencimento: doc.dataVencimento || hojeISO(),
                status: 'aberto',
                vendaId: doc.id,
                formaPrevista: forma,
                ehBoleto: String(forma || '').toLowerCase().indexOf('boleto') >= 0,
                criadoEm: isoComDataLocal(doc.dataEmissao)
            });
        }
    }

    salvar(db);
    if (!interno && typeof sincronizarOficinaNoCaixaEmpresa === 'function') {
        try { sincronizarOficinaNoCaixaEmpresa(); } catch (eVdCx) { /* ok */ }
    }
    var msg;
    if (editando) {
        msg = (tipo === 'ORCAMENTO' ? 'Orçamento' : 'Venda') + ' Nº ' + numero + ' atualizado(a). Estoque não foi alterado na edição.';
    } else if (tipo === 'ORCAMENTO') {
        if (status === 'PARCIAL') msg = 'Orçamento Nº ' + numero + ' salvo. Recebido parcial; saldo em Contas a receber.';
        else if (status === 'PENDENTE') msg = 'Orçamento Nº ' + numero + ' salvo. Valor em Contas a receber.';
        else msg = 'Orçamento Nº ' + numero + ' salvo (sem baixa de estoque).';
    } else if (status === 'PAGO') {
        msg = 'Venda Nº ' + numero + ' salva. Estoque baixado. Recebimento lançado no caixa.';
    } else if (status === 'PARCIAL') {
        msg = 'Venda Nº ' + numero + ' salva. Estoque baixado. Saldo em Contas a receber.';
    } else {
        msg = 'Venda Nº ' + numero + ' salva. Estoque baixado. Valor em Contas a Receber.';
    }
    toast(interno
        ? (msg + ' Funcionário: ' + funcionarioNome + '.')
        : msg);
    limparVendaForm();
    renderOrcamentos();
    renderProdutos();
    renderCaixa();
    renderCaixaBanco();
    renderPendentes();
    atualizarKPIs(db);
    if (!interno && (status === 'PARCIAL' || status === 'PENDENTE') && valorPend > 0.009) {
        irParaContasReceber();
    }
});

function renderOrcamentos() {
    ligarCliquesEngrenagemGlobal();
    var db = carregar();
    var tb = document.getElementById('tabelaOrc');
    tb.innerHTML = '';
    if (!(db.orcamentos || []).length) {
        tb.innerHTML = '<tr><td colspan="7" class="muted">Nenhum documento.</td></tr>';
        return;
    }
    db.orcamentos.slice().sort(function (a, b) {
        return String(b.dataEmissao || b.criadoEm || '').localeCompare(String(a.dataEmissao || a.criadoEm || ''));
    }).forEach(function (o) {
        var nome = o.funcionarioNome || o.clienteNome || nomeCliente(db, o.clienteId) || '—';
        var tagAvulso = o.clienteAvulso ? ' <span style="font-size:0.68rem;font-weight:700;color:#8fe0b8">AVULSO</span>' : '';
        var tagFunc = o.vendaFuncionario || o.funcionarioId
            ? ' <span style="font-size:0.68rem;font-weight:700;color:#f1c40f">FUNCIONÁRIO</span>'
            : '';
        var stPg = String(o.statusPagamento || '—').toUpperCase();
        var recsTxt = (o.recebimentos || []).map(function (r) {
            return (r.forma || '') + ' ' + moeda(r.valor);
        }).join(' + ');
        var pgto = stPg + (recsTxt ? ' · ' + recsTxt : (o.formaPagamento ? ' / ' + o.formaPagamento : ''));
        if (stPg === 'PARCIAL' && Number(o.saldoAberto) > 0) pgto += ' · aberto ' + moeda(o.saldoAberto);
        var tr = document.createElement('tr');
        tr.innerHTML =
            '<td>' + esc(o.numero || '—') + '</td>' +
            '<td>' + esc(fmtData(o.dataEmissao || o.criadoEm)) + '</td>' +
            '<td>' + esc(o.tipo || '—') + '</td>' +
            '<td>' + esc(nome) + tagFunc + tagAvulso + '</td>' +
            '<td>' + esc(pgto) + '</td>' +
            '<td>' + moeda(o.valor) + '</td>' +
            '<td class="actions cx-acoes-cell"></td>';
        var wrap = document.createElement('div');
        wrap.className = 'cx-acoes-fh';
        wrap.innerHTML =
            '<button type="button" class="btn btn-secondary" data-orc-ver="' + esc(o.id) + '">Ver</button>' +
            '<button type="button" class="btn btn-secondary" data-orc-imp="' + esc(o.id) + '">Imprimir</button>' +
            '<button type="button" class="btn btn-pdf" data-orc-pdf="' + esc(o.id) + '">PDF</button>' +
            '<button type="button" class="btn btn-secondary" data-orc-edit="' + esc(o.id) + '">Editar</button>' +
            '<button type="button" class="btn btn-danger" data-ex="' + esc(o.id) + '">Excluir</button>';
        var cellOrc = tr.querySelector('.cx-acoes-cell');
        if (typeof compactarAcoesOpcoesNota === 'function') {
            cellOrc.appendChild(compactarAcoesOpcoesNota(wrap));
        } else {
            cellOrc.appendChild(wrap);
        }
        tb.appendChild(tr);
    });
    if (!tb._orcClickLigado) {
        tb._orcClickLigado = true;
        tb.addEventListener('click', function (e) {
            var b;
            b = e.target.closest('[data-orc-ver]');
            if (b) { abrirDocumentoVenda(b.getAttribute('data-orc-ver')); return; }
            b = e.target.closest('[data-orc-imp]');
            if (b) { imprimirDocumentoVenda(b.getAttribute('data-orc-imp')); return; }
            b = e.target.closest('[data-orc-pdf]');
            if (b) { salvarPdfDocumentoVenda(b.getAttribute('data-orc-pdf')); return; }
            b = e.target.closest('[data-orc-edit]');
            if (b) { editarDocumentoVenda(b.getAttribute('data-orc-edit')); return; }
            b = e.target.closest('[data-ex]');
            if (!b) return;
            excluirDocumentoVenda(b.getAttribute('data-ex'));
        });
    }
}

/* comissoes/funcionarios: ver js/comissoes.js */

/* ---------- Config / empresa / backup ---------- */
document.getElementById('formEmpresa').addEventListener('submit', function (e) {
    e.preventDefault();
    var emp = lerEmpresaDoForm();
    salvarEmpresaObj(emp);
    var logado = _fbSessao && _fbSessao.auth && _fbSessao.auth.currentUser;
    toast(logado
        ? 'Dados salvos — enviando à nuvem…'
        : 'Dados da empresa salvos neste aparelho.');
});

document.getElementById('btnEmpPadrao').addEventListener('click', function () {
    document.getElementById('empNome').value = 'Joninha Suspensões';
    toast('Nome padrão aplicado — clique em Salvar para gravar.');
});

document.getElementById('empCep').addEventListener('input', function () {
    var v = this.value.replace(/\D/g, '').slice(0, 8);
    if (v.length > 5) v = v.slice(0, 5) + '-' + v.slice(5);
    this.value = v;
});

document.getElementById('empCnpj').addEventListener('input', function () {
    var v = this.value.replace(/\D/g, '').slice(0, 14);
    v = v.replace(/^(\d{2})(\d)/, '$1.$2')
        .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
        .replace(/\.(\d{3})(\d)/, '.$1/$2')
        .replace(/(\d{4})(\d)/, '$1-$2');
    this.value = v;
});

document.getElementById('empLogoUpload').addEventListener('change', async function () {
    var file = this.files && this.files[0];
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) {
        toast('Imagem muito grande. Use até ~2,5 MB.');
        this.value = '';
        return;
    }
    try {
        toast('Comprimindo logo…');
        var data = await comprimirImagemArquivo(file);
        var emp = lerEmpresaDoForm(data);
        salvarEmpresaObj(emp);
        document.getElementById('empLogoUrl').value = '';
        var logado = _fbSessao && _fbSessao.auth && _fbSessao.auth.currentUser;
        toast(logado ? 'Logo salva — enviando à nuvem…' : 'Logo atualizada pelo arquivo.');
    } catch (err) {
        toast('Não foi possível ler a imagem.');
    }
    this.value = '';
});

document.getElementById('btnSalvarLogoUrl').addEventListener('click', function () {
    var url = document.getElementById('empLogoUrl').value.trim();
    if (!url) { toast('Informe o link da imagem.'); return; }
    var emp = lerEmpresaDoForm(url);
    salvarEmpresaObj(emp);
    toast('Logo salva pelo link.');
});

document.getElementById('btnLogoPadrao').addEventListener('click', function () {
    var emp = lerEmpresaDoForm('');
    emp.logo = '';
    salvarEmpresaObj(emp);
    document.getElementById('empLogoUrl').value = '';
    toast('Logo padrão (logo-joninha.jpg) restaurada.');
});

document.getElementById('btnExportar').addEventListener('click', function () {
    var pack = {
        oficial: carregarMain(),
        interno: carregarInternoRaw(),
        exportadoEm: new Date().toISOString()
    };
    var blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'joninha-suspensoes-backup-' + hojeISO() + '.json';
    a.click();
    URL.revokeObjectURL(a.href);
    toast('Backup exportado (oficial + interno).');
});

document.getElementById('btnImportar').addEventListener('click', function () {
    document.getElementById('fileImport').click();
});

document.getElementById('fileImport').addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
        try {
            var data = JSON.parse(reader.result);
            if (!confirm('Substituir os dados atuais deste index pelo arquivo importado?')) return;
            if (data.oficial || data.interno) {
                salvarMain(Object.assign(estadoVazio(), data.oficial || {}));
                if (data.interno) salvarInternoRaw(Object.assign(estadoInternoVazio(), data.interno));
            } else {
                salvarMain(Object.assign(estadoVazio(), data));
            }
            toast('Backup importado.');
            renderTudo();
        } catch (err) {
            alert('Arquivo JSON inválido.');
        }
    };
    reader.readAsText(file);
    this.value = '';
});

document.getElementById('btnZerar').addEventListener('click', function () {
    if (!confirm('Apagar TODOS os dados deste index (oficial + interno)?\nOs outros sistemas NÃO serão afetados.')) return;
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(STORAGE_INTERNO);
    localStorage.removeItem(ASSIN_KEY);
    limparFormCliente();
    limparProd();
    limparAtendimento();
    toast('Dados do index apagados.');
    renderTudo();
});

/* ui esc/renderTudo: ver js/ui.js */

/* ========== JONINHA — áudios: checklist, comissão, lucro peça, fechamento, WhatsApp ========== */

function telWa(telefone) {
    var d = String(telefone || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.length === 10 || d.length === 11) d = '55' + d;
    return d;
}

function urlWhatsApp(telefone, texto) {
    var tel = telWa(telefone);
    return tel
        ? ('https://api.whatsapp.com/send?phone=' + tel + '&text=' + encodeURIComponent(texto))
        : ('https://wa.me/?text=' + encodeURIComponent(texto));
}

function fmtTelefoneWa(telefone) {
    var d = String(telefone || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
    if (d.length === 11) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
    if (d.length === 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return d;
}

/* Depois de await (gerar link, salvar) o celular bloqueia window.open sem avisar.
   No celular (ou se bloquear no PC) abre uma tela final: o toque do usuário abre o WhatsApp. */
function abrirWhatsApp(telefone, texto, fotos) {
    var url = urlWhatsApp(telefone, texto);
    if (!ehCelular()) {
        var w = window.open(url, '_blank');
        if (w) return;
    }
    abrirModalEnviarWhatsApp(telefone, texto, fotos);
}

/* Arquivos prontos antes do toque: o share precisa ser chamado direto no clique */
function fotosParaArquivosShare(fotos, prefixo) {
    var out = [];
    (fotos || []).forEach(function (f, i) {
        var d = f && f.data ? String(f.data) : '';
        var m = d.match(/^data:([^;]+);base64,(.*)$/);
        if (!m) return;
        try {
            var bin = atob(m[2]);
            var arr = new Uint8Array(bin.length);
            for (var j = 0; j < bin.length; j++) arr[j] = bin.charCodeAt(j);
            var ext = /png/i.test(m[1]) ? 'png' : 'jpg';
            out.push(new File([arr], (prefixo || 'FOTO') + ' ' + (i + 1) + '.' + ext, { type: m[1] }));
        } catch (e) { /* foto inválida: pula */ }
    });
    return out;
}

function abrirModalEnviarWhatsApp(telefone, texto, fotos) {
    var m = document.getElementById('modalEnviarWa');
    if (!m) { location.href = urlWhatsApp(telefone, texto); return; }
    var tel = telWa(telefone);
    var link = document.getElementById('btnEwaAbrir');
    link.href = urlWhatsApp(telefone, texto);
    link.textContent = tel ? '📲 Abrir conversa do cliente · ' + fmtTelefoneWa(tel) + ' (só texto)' : '📲 Abrir WhatsApp e escolher o contato (só texto)';
    document.getElementById('ewaPrevia').textContent = texto;
    m._texto = texto;
    var arquivos = fotosParaArquivosShare(fotos, 'FOTO');
    if (arquivos.length && !(navigator.canShare && navigator.canShare({ files: arquivos }))) arquivos = [];
    m._arquivos = arquivos;
    var btnSh = document.getElementById('btnEwaCompartilhar');
    btnSh.style.display = navigator.share ? '' : 'none';
    if (arquivos.length) link.parentNode.insertBefore(btnSh, link);
    else link.parentNode.insertBefore(link, btnSh);
    btnSh.textContent = arquivos.length
        ? '📤 Enviar com ' + arquivos.length + ' foto(s) — escolha WhatsApp e o contato'
        : '📤 Compartilhar (escolher o app / contato)';
    var dica = document.getElementById('ewaDicaFotos');
    if (dica) {
        dica.style.display = arquivos.length ? '' : 'none';
        dica.textContent = 'Fotos vão pelo botão azul: o celular abre o Compartilhar, você toca no WhatsApp e escolhe o cliente' +
            (tel ? ' (' + fmtTelefoneWa(tel) + ')' : '') + '. A mensagem e o link vão junto.';
    }
    m.classList.add('aberto');
}

(function ligarModalEnviarWhatsApp() {
    var m = document.getElementById('modalEnviarWa');
    if (!m) return;
    var fechar = function () { m.classList.remove('aberto'); };
    m.addEventListener('click', function (e) { if (e.target === m) fechar(); });
    document.getElementById('btnEwaCancelar').addEventListener('click', fechar);
    document.getElementById('btnEwaAbrir').addEventListener('click', function () {
        setTimeout(fechar, 400);
    });
    document.getElementById('btnEwaCompartilhar').addEventListener('click', function () {
        var dados = { text: m._texto || '' };
        if (m._arquivos && m._arquivos.length) dados.files = m._arquivos;
        navigator.share(dados).then(fechar).catch(function (e) {
            if (e && e.name === 'AbortError') return;
            /* alguns aparelhos recusam texto + arquivos juntos: manda as fotos e copia o texto */
            if (dados.files) {
                try { if (navigator.clipboard) navigator.clipboard.writeText(dados.text); } catch (eC) { /* ok */ }
                navigator.share({ files: dados.files }).then(function () {
                    toast('Fotos enviadas. A mensagem foi copiada: cole na conversa.');
                    fechar();
                }).catch(function () { /* cancelou */ });
            }
        });
    });
    document.getElementById('btnEwaCopiar').addEventListener('click', function () {
        var t = m._texto || '';
        var ok = function () { toast('Mensagem copiada. Cole no WhatsApp.'); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(t).then(ok).catch(function () { toast('Não deu para copiar.'); });
        } else {
            var ta = document.createElement('textarea');
            ta.value = t;
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); ok(); } catch (eC) { toast('Não deu para copiar.'); }
            ta.remove();
        }
    });
})();

function lerChecklistUI() {
    var out = {};
    document.querySelectorAll('#atChecklistBox input[data-chk]').forEach(function (el) {
        out[el.getAttribute('data-chk')] = !!el.checked;
    });
    return out;
}

function aplicarChecklistUI(mapa) {
    mapa = mapa || {};
    document.querySelectorAll('#atChecklistBox input[data-chk]').forEach(function (el) {
        el.checked = !!mapa[el.getAttribute('data-chk')];
    });
}

function textoChecklist(mapa, obs) {
    var linhas = [];
    Object.keys(CHECKLIST_LABELS).forEach(function (k) {
        if (mapa && mapa[k]) linhas.push('☑ ' + CHECKLIST_LABELS[k]);
    });
    if (!linhas.length) linhas.push('(nenhum item marcado)');
    var t = '*Checklist do veículo — Joninha Suspensões*\n\n' + linhas.join('\n');
    if (obs) t += '\n\n*Observações:* ' + obs;
    return t;
}

/* comissoes select MO: ver js/comissoes.js */

function itemEhMao(it) {
    if (!it) return false;
    var t = String(it.tipo || it.origem || '').toLowerCase();
    return t === 'mao';
}

function ganhoItem(it) {
    if (!it || itemEhMao(it)) return 0;
    var venda = Number(it.valor) || 0;
    var custo = Number(it.custo) || 0;
    return Math.max(0, venda - custo);
}

function totaisItens(lista) {
    var pecas = 0, custo = 0, mao = 0, ganho = 0;
    (lista || []).forEach(function (it) {
        if (!it) return;
        var v = Number(it.valor) || 0;
        if (itemEhMao(it)) mao += v;
        else {
            pecas += v;
            custo += Number(it.custo) || 0;
            ganho += ganhoItem(it);
        }
    });
    return { pecas: pecas, custoPecas: custo, ganhoPecas: ganho, mao: mao, total: pecas + mao };
}

function telefoneDoAtendimento(db, a) {
    if (!a) return '';
    if (a.telefoneWa) return a.telefoneWa;
    if (a.clienteCadastro && a.clienteCadastro.telefone) return a.clienteCadastro.telefone;
    var c = (db.clientes || []).find(function (x) { return x.id === a.clienteId; });
    return (c && c.telefone) || '';
}

function obterTelefoneWhatsAppOs() {
    var manual = (document.getElementById('atWaTel') && document.getElementById('atWaTel').value.trim()) || '';
    if (manual) return manual;
    var db = carregar();
    var id = document.getElementById('atClienteId').value;
    if (id) {
        var c = (db.clientes || []).find(function (x) { return x.id === id; });
        if (c && c.telefone) return c.telefone;
    }
    return '';
}

var _waEnvioCtx = null;

function garantirTelefoneWaEnvio(tel) {
    if (telWa(tel)) return true;
    toast('Informe o WhatsApp do cliente (obrigatório se for avulso).');
    var el = document.getElementById('atWaTel');
    if (el) {
        el.focus();
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return false;
}

function montarAtendimentoDoFormulario() {
    var db = carregar();
    var resolvido = resolverClienteDoFormularioOs(db);
    var id = document.getElementById('atId').value;
    var tots = totaisItens(itensTemp);
    var base = id ? (db.atendimentos || []).find(function (x) { return x.id === id; }) : null;
    var dataEntrada = dataISODia(document.getElementById('atEntrada').value)
        || dataISODia(base && base.entrada)
        || hojeISO();
    var a = {
        id: id || ('temp_' + Date.now()),
        clienteId: resolvido.ok ? resolvido.clienteId : '',
        clienteNome: textoMaiusculoSalvar((resolvido.ok && resolvido.clienteNome) || document.getElementById('atClienteBusca').value) || 'CLIENTE',
        clienteAvulso: resolvido.ok ? !!resolvido.clienteAvulso : true,
        clienteCadastro: resolvido.ok ? snapshotClienteCadastro(db, resolvido) : null,
        responsavel: textoMaiusculoSalvar(document.getElementById('atResponsavel').value),
        carro: textoMaiusculoSalvar(document.getElementById('atCarro').value),
        placa: (document.getElementById('atPlaca').value || '').toUpperCase().trim(),
        cidadePlaca: textoMaiusculoSalvar(document.getElementById('atCidadePlaca').value),
        cor: textoMaiusculoSalvar(document.getElementById('atCor').value),
        anoFabricacao: document.getElementById('atAnoFabricacao').value.trim(),
        anoModelo: document.getElementById('atAnoModelo').value.trim(),
        chassi: document.getElementById('atChassi').value.trim(),
        km: document.getElementById('atKm').value,
        entrada: dataEntrada,
        saida: document.getElementById('atSaida').value,
        status: document.getElementById('atStatus').value,
        agendadoPara: document.getElementById('atAgendadoPara').value || '',
        checklist: lerChecklistUI(),
        estado: textoMaiusculoSalvar(document.getElementById('atEstado').value),
        diagnostico: textoMaiusculoSalvar(document.getElementById('atDiagnostico') && document.getElementById('atDiagnostico').value),
        servicos: textoMaiusculoSalvar(document.getElementById('atServicos').value),
        itens: itensTemp.slice(),
        fotos: fotosAtuais.map(function (f) {
            return { id: f.id || uid(), data: f.data || null, url: f.url || null };
        }).filter(function (f) { return f.data || f.url; }),
        maoObra: tots.mao,
        totalPecas: tots.pecas,
        custoPecas: tots.custoPecas,
        ganhoPecas: tots.ganhoPecas,
        total: tots.total,
        tokenAssinatura: base ? base.tokenAssinatura : null,
        assinaturaCliente: base ? base.assinaturaCliente : null,
        assinadoEm: base ? base.assinadoEm : null,
        criadoEm: isoComDataLocal(dataEntrada)
    };
    if (typeof preservarFinanceiroOs === 'function') a = preservarFinanceiroOs(a, base);
    var wa = obterTelefoneWhatsAppOs();
    if (wa && a.clienteCadastro) a.clienteCadastro.telefone = wa;
    else if (wa) a.telefoneWa = wa;
    return a;
}

function obterCtxWaAtendimento() {
    var db = carregar();
    var ctx = _waEnvioCtx || {};
    if (ctx.deFormulario) {
        var formA = montarAtendimentoDoFormulario();
        return { db: db, a: formA, tel: obterTelefoneWhatsAppOs(), deFormulario: true };
    }
    if (ctx.atendimentoId) {
        var a = (db.atendimentos || []).find(function (x) { return x.id === ctx.atendimentoId; });
        if (a) return { db: db, a: a, tel: telefoneDoAtendimento(db, a), deFormulario: false };
    }
    if (atendimentoNotaAtual) {
        return {
            db: db,
            a: atendimentoNotaAtual,
            tel: telefoneDoAtendimento(db, atendimentoNotaAtual),
            deFormulario: false
        };
    }
    return null;
}

function tituloDocWa(tipo) {
    if (tipo === 'checklist') return 'CHECKLIST DE CHEGADA';
    if (tipo === 'orcamento') return 'ORÇAMENTO / DIAGNÓSTICO';
    return 'ESPELHO DE ATENDIMENTO';
}

async function abrirModalWaEnvio(ctx) {
    ctx = ctx || {};
    if (!ctx.vis) {
        var vis = await perguntarCamposCliente();
        if (!vis) return;
        ctx.vis = vis;
    }
    _waEnvioCtx = ctx;
    var tit = document.getElementById('modalWaEnvioTitulo');
    var hint = document.getElementById('modalWaEnvioHint');
    var tipo = _waEnvioCtx.tipo || 'nota';
    if (tit) {
        if (tipo === 'checklist') tit.textContent = 'Checklist no WhatsApp';
        else if (tipo === 'orcamento') tit.textContent = 'Orçamento no WhatsApp';
        else tit.textContent = 'Enviar pelo WhatsApp';
    }
    if (hint) {
        hint.textContent = 'Escolha o formato: texto, imagem JPEG, PDF ou link para o cliente ler e assinar.';
    }
    document.getElementById('modalWaEnvio').classList.add('aberto');
}

function fecharModalWaEnvio() {
    document.getElementById('modalWaEnvio').classList.remove('aberto');
}

async function prepararHtmlWaEnvio(incluirFotos) {
    var info = obterCtxWaAtendimento();
    if (!info || !info.a) {
        toast('Documento não encontrado.');
        return null;
    }
    var a = info.a;
    if (a.id && typeof sincronizarAssinaturaDoAtendimento === 'function' && !a.assinaturaCliente) {
        try { await sincronizarAssinaturaDoAtendimento(a.id); } catch (eAss) { /* ok */ }
        var dbWa = carregar();
        a = (dbWa.atendimentos || []).find(function (x) { return x && x.id === a.id; }) || a;
        info.a = a;
        info.db = dbWa;
    }
    if (incluirFotos) {
        a = await garantirFotosCarregadas(a);
    }
    var opts = {
        incluirFotos: !!incluirFotos,
        vis: visClienteDe(_waEnvioCtx && _waEnvioCtx.vis),
        tituloDoc: tituloDocWa((_waEnvioCtx && _waEnvioCtx.tipo) || 'nota')
    };
    var html = htmlNotaEspelho(info.db, a, opts);
    _htmlNotaImpressaoAtual = html;
    _htmlClientePronto = true;
    atendimentoNotaAtual = a;
    return { html: html, a: a, tel: info.tel, db: info.db };
}

async function waEnvioTexto() {
    var tipo = (_waEnvioCtx && _waEnvioCtx.tipo) || 'nota';
    var id = _waEnvioCtx && _waEnvioCtx.atendimentoId;
    fecharModalWaEnvio();
    if (tipo === 'checklist' && id) {
        enviarWaChecklistSalvo(id);
        return;
    }
    if (tipo === 'orcamento' && id) {
        enviarWaOrcamentoSalvo(id, _waEnvioCtx && _waEnvioCtx.vis);
        return;
    }
    if (tipo === 'checklist') {
        var tel = obterTelefoneWhatsAppOs();
        if (!garantirTelefoneWaEnvio(tel)) return;
        var m = montarMsgChecklistAtual();
        abrirWhatsApp(tel, m.msg);
        return;
    }
    if (tipo === 'orcamento') {
        var tel2 = obterTelefoneWhatsAppOs();
        if (!garantirTelefoneWaEnvio(tel2)) return;
        var m2 = montarMsgOrcamentoAtual(_waEnvioCtx && _waEnvioCtx.vis);
        abrirWhatsApp(tel2, m2.msg);
        return;
    }
    var info = obterCtxWaAtendimento();
    if (!info || !info.a) { toast('Abra a nota antes.'); return; }
    enviarWaOrcamentoSalvo(info.a.id, _waEnvioCtx && _waEnvioCtx.vis);
}

async function waEnvioArquivo(formato) {
    var info0 = obterCtxWaAtendimento();
    if (!info0 || !info0.a) {
        toast('Documento não encontrado.');
        return;
    }
    fecharModalWaEnvio();
    var comFotos = await perguntarEnviarComFotos(info0.a, { forcarPergunta: true });
    if (comFotos === null) return;
    var prep = await prepararHtmlWaEnvio(!!comFotos);
    if (!prep) return;
    var tel = prep.tel || obterTelefoneWhatsAppOs() || '';
    var nomeCli = nomeAtendimento(prep.db, prep.a);
    var emp = getEmpresa().nome || 'Joninha Suspensões';
    var texto = 'Olá *' + nomeCli + '*, segue o documento da *' + emp + '*.';

    if (formato === 'jpeg') {
        var nomeJpg = await perguntarNomeArquivoAsync('jpg', 'Nome do JPEG');
        if (!nomeJpg) return;
        toast('Gerando JPEG…');
        try {
            var blobJpg = await gerarJpegBlobDaNota(prep.html);
            var r1 = await compartilharArquivoCliente(blobJpg, nomeJpg, 'image/jpeg', tel, texto);
            if (r1 === 'shared') toast('JPEG pronto — escolha WhatsApp para enviar.');
            else if (r1 === 'download') toast('JPEG baixado — anexe no WhatsApp.');
        } catch (err) {
            console.error(err);
            toast('Falha ao gerar JPEG. Tente PDF.');
        }
        return;
    }

    var nomePdf = await perguntarNomeArquivoAsync('pdf', 'Nome do PDF');
    if (!nomePdf) return;
    toast('Gerando PDF…');
    try {
        var blobPdf = await gerarPdfBlobDaNota(prep.html, nomePdf);
        if (!blobPdf || blobPdf.size < 800) throw new Error('PDF vazio');
        var r2 = await compartilharArquivoCliente(blobPdf, nomePdf, 'application/pdf', tel, texto);
        if (r2 === 'shared') toast('PDF pronto — escolha WhatsApp para enviar.');
        else if (r2 === 'download') toast('PDF baixado — anexe no WhatsApp.');
    } catch (err2) {
        console.error(err2);
        toast('Falha ao gerar PDF.');
    }
}

function salvarAtendimentoRapidoParaEnvio() {
    var db = carregar();
    var resolvido = resolverClienteDoFormularioOs(db);
    if (!resolvido.ok) {
        toast('Informe o nome do cliente (cadastrado ou avulso) para enviar.');
        return null;
    }
    var st = document.getElementById('atStatus').value;
    var agData = document.getElementById('atAgendadoPara').value;
    if (st === 'Agendado' && !agData) {
        toast('Informe a data agendada antes de enviar.');
        document.getElementById('atAgendadoPara').focus();
        return null;
    }
    var id = document.getElementById('atId').value;
    var tots = totaisItens(itensTemp);
    var existenteRapido = id ? (db.atendimentos || []).find(function (a) { return a && a.id === id; }) : null;
    var dataEntradaRap = dataISODia(document.getElementById('atEntrada').value)
        || dataISODia(existenteRapido && existenteRapido.entrada)
        || hojeISO();
    var payload = {
        id: id || uid(),
        clienteId: resolvido.clienteId,
        clienteNome: resolvido.clienteNome,
        clienteAvulso: resolvido.clienteAvulso,
        clienteCadastro: snapshotClienteCadastro(db, resolvido),
        responsavel: textoMaiusculoSalvar(document.getElementById('atResponsavel').value),
        carro: textoMaiusculoSalvar(document.getElementById('atCarro').value),
        placa: (document.getElementById('atPlaca').value || '').toUpperCase().trim(),
        cidadePlaca: textoMaiusculoSalvar(document.getElementById('atCidadePlaca').value),
        cor: textoMaiusculoSalvar(document.getElementById('atCor').value),
        anoFabricacao: document.getElementById('atAnoFabricacao').value.trim(),
        anoModelo: document.getElementById('atAnoModelo').value.trim(),
        chassi: document.getElementById('atChassi').value.trim(),
        km: document.getElementById('atKm').value,
        entrada: dataEntradaRap,
        saida: document.getElementById('atSaida').value,
        status: document.getElementById('atStatus').value,
        agendadoPara: document.getElementById('atAgendadoPara').value || '',
        checklist: lerChecklistUI(),
        estado: textoMaiusculoSalvar(document.getElementById('atEstado').value),
        diagnostico: textoMaiusculoSalvar(document.getElementById('atDiagnostico') && document.getElementById('atDiagnostico').value),
        servicos: textoMaiusculoSalvar(document.getElementById('atServicos').value),
        itens: itensTemp.slice(),
        fotos: fotosAtuais.map(function (f) {
            return { id: f.id || uid(), data: f.data || null, url: f.url || null };
        }).filter(function (f) { return f.data || f.url; }),
        maoObra: tots.mao,
        totalPecas: tots.pecas,
        custoPecas: tots.custoPecas,
        ganhoPecas: tots.ganhoPecas,
        total: tots.total,
        atualizadoEm: new Date().toISOString(),
        criadoEm: isoComDataLocal(dataEntradaRap)
    };
    if (typeof preservarFinanceiroOs === 'function') payload = preservarFinanceiroOs(payload, existenteRapido);
    var wa = obterTelefoneWhatsAppOs();
    if (wa) {
        if (!payload.clienteCadastro) payload.clienteCadastro = {};
        payload.clienteCadastro.telefone = wa;
    }
    if (id) {
        var i = db.atendimentos.findIndex(function (a) { return a.id === id; });
        if (i >= 0) {
            if (db.atendimentos[i].tokenAssinatura) payload.tokenAssinatura = db.atendimentos[i].tokenAssinatura;
            if (db.atendimentos[i].assinaturaCliente) {
                payload.assinaturaCliente = db.atendimentos[i].assinaturaCliente;
                payload.assinadoEm = db.atendimentos[i].assinadoEm;
            }
            db.atendimentos[i] = Object.assign({}, db.atendimentos[i], payload);
        } else {
            db.atendimentos.push(payload);
        }
    } else {
        db.atendimentos.push(payload);
    }
    limparExcluido(db, 'atendimentos', payload.id);
    if (typeof aplicarBaixaEstoqueOs === 'function') {
        aplicarBaixaEstoqueOs(db, payload, existenteRapido);
        var ixRap = (db.atendimentos || []).findIndex(function (a) { return a && String(a.id) === String(payload.id); });
        if (ixRap >= 0) db.atendimentos[ixRap].estoqueBaixado = payload.estoqueBaixado || {};
    }
    salvar(db);
    document.getElementById('atId').value = payload.id;
    return payload;
}

async function waEnvioAssinar() {
    fecharModalWaEnvio();
    var info = obterCtxWaAtendimento();
    var id = null;

    if (info && info.deFormulario) {
        var salvo = salvarAtendimentoRapidoParaEnvio();
        if (!salvo) return;
        id = salvo.id;
    } else if (info && info.a && info.a.id && String(info.a.id).indexOf('temp_') !== 0) {
        var dbCheck = carregar();
        var existe = (dbCheck.atendimentos || []).some(function (x) { return x.id === info.a.id; });
        if (existe) {
            id = info.a.id;
        } else {
            var salvo2 = salvarAtendimentoRapidoParaEnvio();
            if (!salvo2) return;
            id = salvo2.id;
        }
    } else {
        var salvo3 = salvarAtendimentoRapidoParaEnvio();
        if (!salvo3) return;
        id = salvo3.id;
    }

    await abrirLinkAssinatura(id, _waEnvioCtx && _waEnvioCtx.vis);
}

async function enviarWhatsAppOsSalvo(id, tipo) {
    var db = carregar();
    var a = (db.atendimentos || []).find(function (x) { return x && String(x.id) === String(id); });
    if (!a) { toast('Atendimento não encontrado.'); return; }
    var tel = telefoneDoAtendimento(db, a);
    if (!telWa(tel)) {
        toast('Este cliente está sem WhatsApp. Abra a OS e informe o número.');
        if (typeof editarAtendimento === 'function') editarAtendimento(id);
        return;
    }
    toast('Gerando link e abrindo o WhatsApp…');
    var vis = await perguntarCamposCliente();
    if (!vis) return;
    var r = await prepararPackLinkAssinatura(id, { perguntarFotos: false, vis: vis, incluirFotos: true });
    if (!r || !r.link) return;
    var msg;
    if (tipo === 'checklist') {
        var emp = getEmpresa().nome || 'Joninha Suspensões';
        msg = 'Olá *' + (a.clienteNome || nomeAtendimento(db, a)) + '*, tudo bem?\n\n';
        msg += 'Segue o *checklist de chegada* do veículo na *' + emp + '*.\n';
        msg += '*Veículo:* ' + (a.carro || '—') + (a.placa ? ' · Placa ' + a.placa : '') + '\n';
        if (a.km) msg += '*Km:* ' + a.km + '\n';
        msg += '\n' + textoChecklist(a.checklist || {}, a.estado || '').replace('*Checklist do veículo — Joninha Suspensões*\n\n', '');
        msg += '\n\nQualquer dúvida, estamos à disposição.';
    } else {
        var tot = totaisItens(a.itens || []);
        var emp2 = getEmpresa().nome || 'Joninha Suspensões';
        msg = 'Olá *' + (a.clienteNome || nomeAtendimento(db, a)) + '*, tudo bem?\n\n';
        msg += 'Segue o *orçamento / diagnóstico* da *' + emp2 + '*.\n';
        msg += '*Veículo:* ' + (a.carro || '—') + (a.placa ? ' · Placa ' + a.placa : '') + '\n';
        if (a.diagnostico) msg += '\n*Diagnóstico:*\n' + a.diagnostico + '\n';
        if (a.servicos) msg += '\n*Serviços:*\n' + a.servicos + '\n';
        msg += textoItensEValoresCliente(a.itens || [], tot, vis, a.total);
        msg += '\n\nAguardamos sua aprovação. Obrigado!';
    }
    msg += '\n\n*Abra o link para ver e assinar:*\n' + r.link;
    /* Sem anexar foto: o WhatsApp usa a foto como fundo do link. Foto fica só no orçamento. */
    abrirWhatsApp(tel, msg);
}

async function enviarWhatsAppOs(tipo) {
    var tel = obterTelefoneWhatsAppOs();
    if (!garantirTelefoneWaEnvio(tel)) return;
    var vis = await perguntarCamposCliente();
    if (!vis) return;
    toast('Gerando link e abrindo o WhatsApp…');
    var salvo = salvarAtendimentoRapidoParaEnvio();
    if (!salvo) return;
    var r = await prepararPackLinkAssinatura(salvo.id, { perguntarFotos: false, vis: vis, incluirFotos: true });
    if (!r || !r.link) return;
    var m = tipo === 'checklist' ? montarMsgChecklistAtual() : montarMsgOrcamentoAtual(vis);
    var msg = (m && m.msg ? m.msg : '') + '\n\n*Abra o link para ver e assinar:*\n' + r.link;
    abrirWhatsApp(tel, msg);
}

async function copiarLinkOsEnvio() {
    var salvo = salvarAtendimentoRapidoParaEnvio();
    if (!salvo) return;
    toast('Gerando link…');
    var r = await prepararPackLinkAssinatura(salvo.id, { perguntarFotos: false, incluirFotos: true });
    if (!r || !r.link) return;
    var ok = false;
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(r.link);
            ok = true;
        }
    } catch (e1) { ok = false; }
    if (!ok) {
        var input = document.getElementById('inputLinkAssinatura');
        if (input) {
            input.value = r.link;
            input.select();
            try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
        }
    }
    if (ok) toast('Link copiado. Pode colar no WhatsApp.');
    else {
        document.getElementById('modalLinkAssinatura').classList.add('aberto');
        toast('Não deu para copiar sozinho — use Copiar link na janela.');
    }
}

async function acaoOsFormImprimir() {
    if (!(await prepararNotaOsDoFormulario())) return;
    if (typeof abrirModalImprimirNota === 'function') abrirModalImprimirNota();
    else imprimirNotaPdf(atendimentoNotaAtual && atendimentoNotaAtual.id);
}

async function acaoOsFormSalvarPdf() {
    if (!(await prepararNotaOsDoFormulario())) return;
    if (typeof abrirModalImprimirNota === 'function') abrirModalImprimirNota();
    else salvarNotaPdfArquivo();
}

async function prepararNotaOsDoFormulario() {
    var vis = await perguntarCamposCliente();
    if (!vis) return null;
    var salvo = salvarAtendimentoRapidoParaEnvio();
    if (!salvo) return null;
    if (typeof sincronizarAssinaturaDoAtendimento === 'function') {
        try { await sincronizarAssinaturaDoAtendimento(salvo.id); } catch (eAss) { /* ok */ }
    }
    var db = carregar();
    var a = (db.atendimentos || []).find(function (x) { return x && x.id === salvo.id; }) || salvo;
    atendimentoNotaAtual = a;
    if (typeof garantirFotosCarregadas === 'function') a = await garantirFotosCarregadas(a);
    var html = htmlNotaEspelho(db, a, { incluirFotos: true, tituloDoc: 'ESPELHO DE ATENDIMENTO', vis: vis });
    _htmlNotaImpressaoAtual = html;
    _htmlClientePronto = true;
    _tituloNotaImpressao = 'OS · ' + (a.placa || '') + ' · ' + (a.clienteNome || '');
    return a;
}

function acaoOsFormMandarCaixa() {
    var salvo = salvarAtendimentoRapidoParaEnvio();
    if (!salvo) return;
    finalizarEMandarAoCaixa(salvo.id);
}

function montarMsgChecklistAtual() {
    var db = carregar();
    var nome = document.getElementById('atClienteBusca').value.trim() || 'cliente';
    var carro = document.getElementById('atCarro').value.trim();
    var placa = (document.getElementById('atPlaca').value || '').toUpperCase().trim();
    var km = document.getElementById('atKm').value;
    var chk = lerChecklistUI();
    var obs = document.getElementById('atEstado').value.trim();
    var emp = getEmpresa().nome || 'Joninha Suspensões';
    var msg = 'Olá *' + nome + '*, tudo bem?\n\n';
    msg += 'Segue o *checklist de chegada* do veículo na *' + emp + '*.\n';
    if (carro || placa) msg += '\n*Veículo:* ' + (carro || '—') + (placa ? ' · Placa ' + placa : '') + '\n';
    if (km) msg += '*Km:* ' + km + '\n';
    msg += '\n' + textoChecklist(chk, obs).replace('*Checklist do veículo — Joninha Suspensões*\n\n', '');
    msg += '\n\nQualquer dúvida, estamos à disposição.';
    return { msg: msg, telefone: obterTelefoneWhatsAppOs() };
}

function textoLinhaItemCliente(it, vis) {
    vis = visClienteDe(vis);
    var ehMao = (it.tipo || 'peca') === 'mao';
    var tag = ehMao ? 'MO' : 'Peça';
    var rot = (typeof rotuloLinhaPeca === 'function' ? rotuloLinhaPeca(it) : it.desc) || '';
    var extra = [];
    if (ehMao && vis.mao) extra.push(moeda(it.valor));
    if (!ehMao && vis.pecas) extra.push(moeda(it.valor));
    if (!ehMao && vis.custo) extra.push('custo ' + moeda(it.custo));
    if (!ehMao && vis.ganho) {
        var g = typeof ganhoItem === 'function' ? ganhoItem(it) : Math.max(0, (Number(it.valor) || 0) - (Number(it.custo) || 0));
        extra.push('ganho ' + moeda(g));
    }
    return '- [' + tag + '] ' + rot + (extra.length ? ': ' + extra.join(' · ') : '');
}

function textoItensEValoresCliente(itens, tot, vis, totalAlt) {
    vis = visClienteDe(vis);
    tot = tot || { pecas: 0, mao: 0, custoPecas: 0, ganhoPecas: 0, total: 0 };
    var msg = '\n*Itens / serviços:*\n';
    if (!(itens || []).length) msg += '- (ainda sem itens)\n';
    else (itens || []).forEach(function (it) { msg += textoLinhaItemCliente(it, vis) + '\n'; });
    if (vis.pecas) msg += '\n*Peças:* ' + moeda(tot.pecas);
    if (vis.mao) msg += '\n*Mão de obra:* ' + moeda(tot.mao);
    if (vis.custo) msg += '\n*Custo de peças:* ' + moeda(tot.custoPecas);
    if (vis.ganho) msg += '\n*Ganhos por peça:* ' + moeda(tot.ganhoPecas);
    if (vis.total) msg += '\n*Total:* ' + moeda(totalAlt != null ? totalAlt : tot.total);
    return msg;
}

function montarMsgOrcamentoAtual(vis) {
    vis = visClienteDe(vis);
    var db = carregar();
    var nome = document.getElementById('atClienteBusca').value.trim() || 'cliente';
    var carro = document.getElementById('atCarro').value.trim();
    var placa = (document.getElementById('atPlaca').value || '').toUpperCase().trim();
    var diag = (document.getElementById('atDiagnostico') && document.getElementById('atDiagnostico').value.trim()) || '';
    var serv = document.getElementById('atServicos').value.trim();
    var tot = totaisItens(itensTemp);
    var emp = getEmpresa().nome || 'Joninha Suspensões';
    var msg = 'Olá *' + nome + '*, tudo bem?\n\n';
    msg += 'Segue o *orçamento / diagnóstico* da *' + emp + '*.\n';
    if (carro || placa) msg += '\n*Veículo:* ' + (carro || '—') + (placa ? ' · Placa ' + placa : '') + '\n';
    if (diag) msg += '\n*Diagnóstico:*\n' + diag + '\n';
    if (serv) msg += '\n*Serviços:*\n' + serv + '\n';
    msg += textoItensEValoresCliente(itensTemp, tot, vis, tot.total);
    msg += '\n\nAguardamos sua aprovação. Obrigado!';
    return { msg: msg, telefone: obterTelefoneWhatsAppOs() };
}

function enviarWaChecklistSalvo(id) {
    var db = carregar();
    var a = (db.atendimentos || []).find(function (x) { return x.id === id; });
    if (!a) { toast('Atendimento não encontrado.'); return; }
    var nome = a.clienteNome || nomeAtendimento(db, a);
    var emp = getEmpresa().nome || 'Joninha Suspensões';
    var msg = 'Olá *' + nome + '*, tudo bem?\n\nChecklist de chegada — *' + emp + '*.\n';
    msg += '*Veículo:* ' + (a.carro || '—') + (a.placa ? ' · ' + a.placa : '') + '\n';
    if (a.km) msg += '*Km:* ' + a.km + '\n\n';
    msg += textoChecklist(a.checklist || {}, a.estado || '').replace('*Checklist do veículo — Joninha Suspensões*\n\n', '');
    if (a.diagnostico) msg += '\n\n*Diagnóstico:* ' + a.diagnostico;
    abrirWhatsApp(telefoneDoAtendimento(db, a), msg);
}

function enviarWaOrcamentoSalvo(id, vis) {
    vis = visClienteDe(vis);
    var db = carregar();
    var a = (db.atendimentos || []).find(function (x) { return x.id === id; });
    if (!a) { toast('Atendimento não encontrado.'); return; }
    var nome = a.clienteNome || nomeAtendimento(db, a);
    var emp = getEmpresa().nome || 'Joninha Suspensões';
    var tot = totaisItens(a.itens || []);
    var msg = 'Olá *' + nome + '*, tudo bem?\n\n*Orçamento / OS* — *' + emp + '*.\n';
    msg += '*Veículo:* ' + (a.carro || '—') + (a.placa ? ' · ' + a.placa : '') + '\n';
    if (a.diagnostico) msg += '\n*Diagnóstico:*\n' + a.diagnostico + '\n';
    if (a.servicos) msg += '\n*Serviços:*\n' + a.servicos + '\n';
    msg += textoItensEValoresCliente(a.itens || [], tot, vis, a.total);
    abrirWhatsApp(telefoneDoAtendimento(db, a), msg);
}

function ultimoDiaDoMes(ym) {
    var p = String(ym || '').split('-');
    var y = Number(p[0]) || new Date().getFullYear();
    var m = Number(p[1]) || 1;
    return new Date(y, m, 0).getDate();
}

function padDiaRof(n) {
    n = Number(n) || 1;
    return (n < 10 ? '0' : '') + n;
}

function preencherSelectDiasRof() {
    ['rofDiaDe', 'rofDiaAte'].forEach(function (id) {
        var s = document.getElementById(id);
        if (!s || s.options.length) return;
        for (var i = 1; i <= 31; i++) {
            s.appendChild(new Option(padDiaRof(i), String(i)));
        }
    });
    var de = document.getElementById('rofDiaDe');
    var ate = document.getElementById('rofDiaAte');
    var hoje = hojeISO();
    if (de && !de.value) de.value = '1';
    if (ate && !ate.value) ate.value = String(Number(hoje.slice(8, 10)) || 31);
}

function atualizarCamposPeriodoOficina() {
    preencherSelectDiasRof();
    var tipo = (document.getElementById('rofPeriodo') && document.getElementById('rofPeriodo').value) || 'dia';
    var vis = function (id, on) {
        var el = document.getElementById(id);
        if (el) el.hidden = !on;
    };
    vis('wrapRofData', false);
    vis('wrapRofMes', tipo === 'mes_escolhido' || tipo === 'dia_escolhido');
    vis('wrapRofDiaDe', tipo === 'dia_escolhido');
    vis('wrapRofDiaAte', tipo === 'dia_escolhido');
    vis('rofHintDias', tipo === 'dia_escolhido');
}

function periodoOficina() {
    var tipo = (document.getElementById('rofPeriodo') && document.getElementById('rofPeriodo').value) || 'dia';
    var hoje = hojeISO();
    if (tipo === 'dia') return { inicio: hoje, fim: hoje, label: 'Dia ' + fmtData(hoje) };
    if (tipo === 'dia_escolhido') {
        var mes = (document.getElementById('rofMes') && document.getElementById('rofMes').value) || hoje.slice(0, 7);
        var ult = ultimoDiaDoMes(mes);
        var de = Math.min(ult, Math.max(1, Number(document.getElementById('rofDiaDe') && document.getElementById('rofDiaDe').value) || 1));
        var ate = Math.min(ult, Math.max(1, Number(document.getElementById('rofDiaAte') && document.getElementById('rofDiaAte').value) || ult));
        if (ate < de) { var tmp = de; de = ate; ate = tmp; }
        var inicio = mes + '-' + padDiaRof(de);
        var fim = mes + '-' + padDiaRof(ate);
        var label = de === ate
            ? ('Dia ' + fmtData(inicio))
            : ('Dias ' + padDiaRof(de) + ' a ' + padDiaRof(ate) + ' · ' + mes);
        return { inicio: inicio, fim: fim, label: label };
    }
    if (tipo === 'mes') {
        var m = hoje.slice(0, 7);
        return { inicio: m + '-01', fim: m + '-' + padDiaRof(ultimoDiaDoMes(m)), label: 'Mês ' + m };
    }
    var mesEsc = (document.getElementById('rofMes') && document.getElementById('rofMes').value) || hoje.slice(0, 7);
    return { inicio: mesEsc + '-01', fim: mesEsc + '-' + padDiaRof(ultimoDiaDoMes(mesEsc)), label: 'Mês ' + mesEsc };
}

function dataAtendimentoISO(a) {
    return String(a.entrada || a.saida || (a.criadoEm || '').slice(0, 10) || '').slice(0, 10);
}

function dataServicoOsISO(a) {
    if (!a) return '';
    return dataISODia(a.entrada) || dataISODia(a.saida) || dataISODia(a.criadoEm) ||
        String(a.entrada || a.saida || a.criadoEm || '').slice(0, 10);
}

function dataServicoVendaISO(o) {
    if (!o) return '';
    return dataISODia(o.dataEmissao) || dataISODia(o.criadoEm) ||
        String(o.dataEmissao || o.criadoEm || '').slice(0, 10);
}

function statusPagamentoDoc(doc) {
    return String((doc && doc.statusPagamento) || '').toUpperCase();
}

function docEstaPago(doc) {
    return statusPagamentoDoc(doc) === 'PAGO';
}

/** Datas de pagamento pelo caixa (entrada com atendimentoId / vendaId) */
function mapaDatasPagamentoCaixa(db) {
    var at = {};
    var vd = {};
    function sweep(lista) {
        (lista || []).forEach(function (l) {
            if (!l || l.tipo !== 'entrada') return;
            if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(l)) return;
            var d = (typeof competenciaLancamento === 'function') ? competenciaLancamento(l) : String(l.competencia || l.criadoEm || '').slice(0, 10);
            if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
            if (l.atendimentoId) {
                var ka = String(l.atendimentoId);
                if (!at[ka] || d < at[ka]) at[ka] = d;
            }
            if (l.vendaId) {
                var kv = String(l.vendaId);
                if (!vd[kv] || d < vd[kv]) vd[kv] = d;
            }
        });
    }
    sweep(db && db.caixa);
    sweep(db && db.caixaBanco);
    return { at: at, vd: vd };
}

function dataCorteOsISO(a, mapaPag) {
    if (!a) return '';
    var id = a.id != null ? String(a.id) : '';
    if (id && mapaPag && mapaPag.at && mapaPag.at[id]) return mapaPag.at[id];
    if (dataISODia(a.saida)) return dataISODia(a.saida);
    var rec = String(a.recebidoEm || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(rec)) return rec;
    return dataAtendimentoISO(a);
}

function dataCorteVendaISO(o, mapaPag) {
    if (!o) return '';
    var id = o.id != null ? String(o.id) : '';
    if (id && mapaPag && mapaPag.vd && mapaPag.vd[id]) return mapaPag.vd[id];
    var em = String(o.dataEmissao || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(em)) return em;
    return String(o.criadoEm || '').slice(0, 10);
}

function comissaoItensAtendimento(a) {
    var total = 0;
    var soMao = 0;
    var dbComissaoDoc = (typeof carregarMain === 'function') ? carregarMain() : null;
    (a && a.itens || []).forEach(function (it) {
        if (!it) return;
        var ehMao = itemEhMao(it);
        var temCom = ehMao || (it.funcionarioId && it.tipoMao) || (Number(it.comissaoValor) > 0.009);
        if (!temCom) return;
        if (!it.funcionarioId) return;
        var cheia = typeof comissaoCheiaItem === 'function' ? comissaoCheiaItem(it, a) : { valor: Number(it.comissaoValor) || 0 };
        var prop = typeof proporcaoRecebidaDoc === 'function' ? proporcaoRecebidaDoc(a, dbComissaoDoc, 'atendimentoId') : (typeof docEstaPago === 'function' && docEstaPago(a) ? 1 : 0);
        if (typeof documentoGeraComissao === 'function' && !documentoGeraComissao(a, dbComissaoDoc, 'atendimentoId')) prop = 0;
        var valor = +((Number(cheia.valor) || 0) * prop).toFixed(2);
        total += valor || 0;
        if (ehMao) soMao += valor || 0;
    });
    return { total: +total.toFixed(2), mao: +soMao.toFixed(2) };
}

function comissaoMaoAtendimento(a) {
    return comissaoItensAtendimento(a).total;
}

function totaisLucroVendaDoc(o) {
    var pecas = 0, ganho = 0, mao = 0, custo = 0;
    (o.itens || []).forEach(function (it) {
        if (!it) return;
        var tot = Number(it.total);
        if (isNaN(tot)) tot = (Number(it.qtd) || 1) * (Number(it.venda) || 0);
        var qtd = Number(it.qtd) || 1;
        var custoUnit = Number(it.custo) || 0;
        var custoLinha = +(custoUnit * qtd).toFixed(2);
        if (itemEhMao(it) || it.origem === 'mao') {
            mao += tot;
        } else {
            pecas += tot;
            custo += custoLinha;
            ganho += Math.max(0, tot - custoLinha);
        }
    });
    var sub = Number(o.subtotal);
    if (!(sub > 0)) sub = pecas + mao;
    var valorFinal = Number(o.valor);
    if (isNaN(valorFinal)) valorFinal = sub;
    var fator = (sub > 0.0001) ? (valorFinal / sub) : 1;
    if (fator < 0) fator = 0;
    return {
        pecas: +(pecas * fator).toFixed(2),
        ganhoPecas: +(ganho * fator).toFixed(2),
        custoPecas: +(custo * fator).toFixed(2),
        mao: +(mao * fator).toFixed(2),
        total: +valorFinal.toFixed(2)
    };
}

function totaisOsParaRelatorio(a) {
    var t = typeof totaisItens === 'function' ? totaisItens(a && a.itens || []) : { pecas: 0, mao: 0, ganhoPecas: 0, custoPecas: 0, total: 0 };
    if (!(a && a.itens && a.itens.length)) {
        t.pecas = Number(a && a.totalPecas) || 0;
        t.mao = Number(a && a.maoObra) || 0;
        t.ganhoPecas = Number(a && a.ganhoPecas) || 0;
        t.custoPecas = Number(a && a.custoPecas) || t.custoPecas || 0;
        t.total = Number(a && a.total) || (t.pecas + t.mao);
    } else {
        if (!(Number(t.mao) > 0) && Number(a.maoObra) > 0) t.mao = Number(a.maoObra) || 0;
        if (!(Number(t.pecas) > 0) && Number(a.totalPecas) > 0) t.pecas = Number(a.totalPecas) || 0;
    }
    t.pecas = Number(t.pecas) || 0;
    t.mao = Number(t.mao) || 0;
    t.ganhoPecas = Number(t.ganhoPecas) || 0;
    t.custoPecas = Number(t.custoPecas) || 0;
    return t;
}

function calcularRelatorioOficina(periodo) {
    /* Serviço realizado no período (data da OS/venda). Lucro da casa = só PAGO. */
    var db = (typeof carregarMain === 'function') ? carregarMain() : carregar();
    var pecas = 0, ganho = 0, mao = 0, comissao = 0, despesas = 0, custoPecas = 0;
    var pecasPago = 0, ganhoPago = 0, maoPago = 0, comissaoPago = 0, maoCasaPago = 0;
    var linhas = [];

    (db.atendimentos || []).forEach(function (a) {
        if (!a) return;
        if (String(a.status || '') === 'Agendado') return;
        var d = dataServicoOsISO(a);
        if (!d || d < periodo.inicio || d > periodo.fim) return;
        var t = totaisOsParaRelatorio(a);
        var comDet = comissaoItensAtendimento(a);
        var com = comDet.total;
        var maoCasaLinha = Math.max(0, t.mao - comDet.mao);
        var pago = docEstaPago(a);
        pecas += t.pecas;
        ganho += t.ganhoPecas;
        mao += t.mao;
        comissao += com;
        custoPecas += Number(t.custoPecas) || Math.max(0, (Number(t.pecas) || 0) - (Number(t.ganhoPecas) || 0));
        if (pago) {
            pecasPago += t.pecas;
            ganhoPago += t.ganhoPecas;
            maoPago += t.mao;
            comissaoPago += com;
            maoCasaPago += maoCasaLinha;
        }
        linhas.push({
            origem: 'OS',
            data: d,
            cliente: a.clienteNome || nomeAtendimento(db, a),
            placa: a.placa || '',
            carro: a.carro || '',
            pecas: t.pecas,
            ganho: t.ganhoPecas,
            mao: t.mao,
            comissao: com,
            maoCasa: maoCasaLinha,
            total: Number(a.total) || (t.pecas + t.mao),
            pago: pago,
            statusPagamento: statusPagamentoDoc(a) || 'EM ABERTO',
            atendimentoId: a.id
        });
    });

    (db.orcamentos || []).forEach(function (o) {
        if (!o || String(o.tipo || '').toUpperCase() !== 'VENDA') return;
        var d = dataServicoVendaISO(o);
        if (!d || d < periodo.inicio || d > periodo.fim) return;
        var t = totaisLucroVendaDoc(o);
        var comV = 0;
        var comVMao = 0;
        (o.itens || []).forEach(function (it) {
            if (!it) return;
            var ehMao = (it.origem || it.tipo || '') === 'mao';
            var temCom = ehMao || (it.funcionarioId && it.tipoMao) || (Number(it.comissaoValor) > 0.009);
            if (!temCom) return;
            var fid = it.funcionarioId || (ehMao ? (o.mecanicoId || o.funcionarioId) : '');
            if (!fid) return;
            var itemCalc = Object.assign({}, it, { funcionarioId: fid });
            var cheiaVd = typeof comissaoCheiaItem === 'function' ? comissaoCheiaItem(itemCalc, o) : { valor: Number(it.comissaoValor) || 0 };
            var propVd = typeof proporcaoRecebidaDoc === 'function' ? proporcaoRecebidaDoc(o, db, 'vendaId') : (pagoV ? 1 : 0);
            if (typeof documentoGeraComissao === 'function' && !documentoGeraComissao(o, db, 'vendaId')) propVd = 0;
            var valorLinha = +((Number(cheiaVd.valor) || 0) * propVd).toFixed(2);
            comV += valorLinha;
            if (ehMao) comVMao += valorLinha;
        });
        pecas += t.pecas;
        ganho += t.ganhoPecas;
        mao += t.mao;
        comissao += comV;
        custoPecas += Number(t.custoPecas) || Math.max(0, (Number(t.pecas) || 0) - (Number(t.ganhoPecas) || 0));
        var pagoV = typeof documentoGeraComissao === 'function' ? documentoGeraComissao(o, db, 'vendaId') : docEstaPago(o);
        var maoCasaV = Math.max(0, t.mao - comVMao);
        if (pagoV) {
            pecasPago += t.pecas;
            ganhoPago += t.ganhoPecas;
            maoPago += t.mao;
            comissaoPago += comV;
            maoCasaPago += maoCasaV;
        }
        linhas.push({
            origem: 'VENDA',
            data: d,
            cliente: o.funcionarioNome || o.clienteNome || nomeCliente(db, o.clienteId) || '—',
            placa: o.placa || '',
            pecas: t.pecas,
            ganho: t.ganhoPecas,
            mao: t.mao,
            comissao: comV,
            maoCasa: maoCasaV,
            total: t.total,
            pago: pagoV,
            statusPagamento: statusPagamentoDoc(o) || 'EM ABERTO',
            vendaId: o.id,
            numero: o.numero
        });
    });

    linhas.sort(function (a, b) {
        return String(b.data || '').localeCompare(String(a.data || ''));
    });

    function somaSaidas(lista) {
        (lista || []).forEach(function (l) {
            if (!l || l.tipo !== 'saida') return;
            if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(l)) return;
            var d = (typeof competenciaLancamento === 'function') ? competenciaLancamento(l) : String(l.competencia || l.criadoEm || '').slice(0, 10);
            if (!d || d < periodo.inicio || d > periodo.fim) return;
            despesas += Number(l.valor) || 0;
        });
    }
    try {
        var dbN = carregarMain();
        somaSaidas(dbN.caixa);
        somaSaidas(dbN.caixaBanco);
    } catch (e0) { /* ok */ }
    try {
        comCanalInterno(function () {
            var di = carregar();
            somaSaidas(di.caixa);
            somaSaidas(di.caixaBanco);
        });
    } catch (e) { /* ok */ }

    var maoCasa = Math.max(0, mao - comissao);
    var resultado = ganhoPago + maoCasaPago - despesas;
    return {
        pecas: pecas,
        ganho: ganho,
        mao: mao,
        maoPago: maoPago,
        custoPecas: custoPecas,
        comissao: comissao,
        maoCasa: maoCasa,
        maoLiq: maoCasa,
        maoCasaPago: maoCasaPago,
        despesas: despesas,
        resultado: resultado,
        linhas: linhas
    };
}

function valorDocumentoVenda(o) {
    if (!o) return 0;
    if (typeof alvoValorCaixa === 'function') {
        var itensVd = 0;
        if (!numeroCampoInformado(o, 'valorRecebido') && !numeroCampoInformado(o, 'valor') &&
            typeof totaisLucroVendaDoc === 'function') {
            itensVd = Number(totaisLucroVendaDoc(o).total) || 0;
        }
        return alvoValorCaixa(o, 'valor', itensVd);
    }
    if (numeroCampoInformado(o, 'valor')) return Math.max(0, Number(o.valor) || 0);
    var v = Number(o.valorRecebido);
    if (!(v > 0) && typeof totaisLucroVendaDoc === 'function') {
        v = Number(totaisLucroVendaDoc(o).total) || 0;
    }
    return v > 0 ? v : 0;
}

function splitsPagamentoVenda(o) {
    if (typeof recebimentosParaCaixa === 'function') {
        return recebimentosParaCaixa(o, 'vd', 'valor', 0);
    }
    var recs = (o && o.recebimentos || []).filter(function (r) {
        return r && (Number(r.valor) || 0) > 0.009;
    }).map(function (r) {
        return { id: r.id, forma: r.forma || (o && o.formaPagamento) || 'Dinheiro', valor: Number(r.valor) || 0 };
    });
    if (recs.length) return recs;
    var total = valorDocumentoVenda(o);
    if (!(total > 0.009)) return [];
    return [{ forma: (o && o.formaPagamento) || 'Dinheiro', valor: total }];
}

function montarLancEntradaVendaOficina(o, split) {
    o = o || {};
    split = split || {};
    var nome = o.clienteNome || 'Cliente';
    var numero = o.numero != null ? o.numero : '';
    var placa = String(o.placa || '').toUpperCase();
    var forma = split.forma || o.formaPagamento || 'Dinheiro';
    var valor = Number(split.valor) || 0;
    var digital = typeof formaPagamentoEhDigital === 'function' && formaPagamentoEhDigital(forma);
    var dataRef = o.dataEmissao || o.recebidoEm || o.criadoEm || (typeof hojeISO === 'function' ? hojeISO() : '');
    var ehVenda = String(o.tipo || 'VENDA').toUpperCase() === 'VENDA';
    var rotulo = ehVenda ? 'Venda da oficina' : 'Orçamento';
    return {
        id: uid(),
        tipo: 'entrada',
        descricao: rotulo + ' Nº ' + numero + ' — ' + nome + (placa ? ' · ' + placa : '') + ' (' + forma + ')',
        valor: valor,
        forma: forma,
        conta: digital ? 'banco' : 'balcao',
        vendaId: o.id,
        recebimentoId: split.id || '',
        origemVenda: ehVenda,
        clienteNome: nome,
        numDoc: String(numero),
        vendaResumo: {
            cliente: nome,
            placa: placa,
            numero: numero,
            total: Number(o.valor) || valor
        },
        competencia: (typeof dataLocalSaoPaulo === 'function' ? dataLocalSaoPaulo(dataRef) : String(dataRef || '').slice(0, 10)),
        criadoEm: new Date().toISOString()
    };
}

/** Garante que OS pagas e vendas da oficina pagas entrem no caixa da empresa (Entradas pagas) */
function sincronizarOficinaNoCaixaEmpresa() {
    if (typeof planoCaixaOs !== 'function' || typeof planoCaixaVenda !== 'function') return false;
    var main = carregarMain();
    var canalAntes = canalVendas;
    canalVendas = 'normal';
    atualizarBadgeCanal();
    var db = carregar();
    if (!db.caixa) db.caixa = [];
    if (!db.caixaBanco) db.caixaBanco = [];
    var cfg = getCaixaConfig(db);
    var bloqueadas = (cfg.osBloqueadasCaixa && typeof cfg.osBloqueadasCaixa === 'object')
        ? cfg.osBloqueadasCaixa
        : {};
    var linhas = (db.caixa || []).concat(db.caixaBanco || []);
    var mudou = false;
    (main.atendimentos || []).forEach(function (a) {
        if (!a || !a.id) return;
        if (bloqueadas[a.id] || bloqueadas[String(a.id)]) return;
        var t = typeof totaisItens === 'function' ? totaisItens(a.itens || []) : { total: 0, pecas: 0, mao: 0 };
        var plano = planoCaixaOs(a, linhas, 'oficial', Number(t.total) || 0);
        if (!plano.criar || !plano.criar.length) return;
        var nome = nomeAtendimento(main, a);
        var placa = (a.placa || '—').toUpperCase();
        var dataRef = dataISODia(a.saida)
            ? isoComDataLocal(a.saida)
            : (a.recebidoEm || a.atualizadoEm || a.entrada || a.criadoEm || new Date().toISOString());
        plano.criar.forEach(function (item) {
            var lanc = {
                id: uid(),
                recebimentoId: item.recebimentoId,
                tipo: 'entrada',
                descricao: 'Oficina / OS ' + placa + ' — ' + nome + ' (' + item.forma + ')',
                valor: item.valor,
                forma: item.forma,
                conta: item.conta,
                atendimentoId: a.id,
                origemOficina: true,
                osResumo: {
                    cliente: nome,
                    placa: placa,
                    carro: a.carro || '',
                    totalOs: plano.alvo,
                    entrada: a.entrada || a.criadoEm || '',
                    saida: dataISODia(a.saida),
                    pecas: Number(a.totalPecas) || t.pecas,
                    mao: Number(a.maoObra) || t.mao
                },
                pagoEm: dataISODia(a.recebidoEm) || dataISODia(item.em) || '',
                competencia: (typeof dataLocalSaoPaulo === 'function'
                    ? (dataLocalSaoPaulo(item.em) || dataLocalSaoPaulo(a.recebidoEm) || dataISODia(a.saida) || dataLocalSaoPaulo(dataRef))
                    : (dataISODia(item.em) || dataISODia(a.recebidoEm) || dataISODia(a.saida) || '')),
                criadoEm: new Date().toISOString()
            };
            if (item.conta === 'banco') db.caixaBanco.push(lanc);
            else db.caixa.push(lanc);
            linhas.push(lanc);
            mudou = true;
        });
    });
    (main.orcamentos || []).forEach(function (o) {
        if (!o || !o.id) return;
        if (bloqueadas[o.id] || bloqueadas[String(o.id)]) return;
        var planoVd = planoCaixaVenda(o, linhas, 0);
        if (!planoVd.criar || !planoVd.criar.length) return;
        planoVd.criar.forEach(function (item) {
            var lancVd = montarLancEntradaVendaOficina(o, item);
            lancVd.recebimentoId = item.recebimentoId;
            lancVd.valor = item.valor;
            lancVd.forma = item.forma;
            lancVd.conta = item.conta;
            if (item.conta === 'banco') db.caixaBanco.push(lancVd);
            else db.caixa.push(lancVd);
            linhas.push(lancVd);
            mudou = true;
        });
    });
    if (mudou) salvar(db);
    canalVendas = canalAntes;
    atualizarBadgeCanal();
    return mudou;
}

function totaisOficinaNoCaixaHoje(db, hoje) {
    var total = 0;
    function somar(lista) {
        (lista || []).forEach(function (l) {
            if (!l || l.tipo !== 'entrada') return;
            if (typeof lancamentoAtivoNoCaixa === 'function' && !lancamentoAtivoNoCaixa(l)) return;
            if (!l.atendimentoId && !l.origemOficina && !l.vendaId && !l.origemVenda) return;
            var d = (typeof competenciaLancamento === 'function') ? competenciaLancamento(l) : String(l.competencia || l.criadoEm || '').slice(0, 10);
            if (d !== hoje) return;
            total += Number(l.valor) || 0;
        });
    }
    somar(db.caixa);
    somar(db.caixaBanco);
    return total;
}

function resumoGeralPeriodoOficina(per, r) {
    var db = carregarMain();
    var ini = per.inicio, fim = per.fim;
    var totPer = (typeof totaisCaixaUnico === 'function')
        ? totaisCaixaUnico(db, { modo: 'periodo', inicio: ini, fim: fim, incluirAbertura: false })
        : { entradas: 0, saidas: 0 };
    var contas = (typeof totalContasReceber === 'function') ? totalContasReceber(db) : { total: 0, qtd: 0 };
    var custo = Number(r.custoPecas);
    if (!isFinite(custo) || custo <= 0) custo = Math.max(0, (Number(r.pecas) || 0) - (Number(r.ganho) || 0));
    return {
        entradas: totPer.entradas,
        saidas: totPer.saidas,
        pendentes: contas.total,
        qtdPend: contas.qtd,
        ganho: (Number(r.ganho) || 0) + (Number(r.mao) || 0),
        custo: custo
    };
}

function htmlResumoPorDiaRelatorio(linhas) {
    var por = {};
    (linhas || []).forEach(function (l) {
        var d = String(l.data || '');
        if (!d) return;
        if (!por[d]) por[d] = { data: d, q: 0, pecas: 0, ganho: 0, mao: 0, comissao: 0, maoCasa: 0 };
        var x = por[d];
        x.q += 1;
        x.pecas += Number(l.pecas) || 0;
        x.ganho += Number(l.ganho) || 0;
        x.mao += Number(l.mao) || 0;
        x.comissao += Number(l.comissao) || 0;
        x.maoCasa += Number(l.maoCasa) || 0;
    });
    var dias = Object.keys(por).sort();
    if (dias.length < 2) return '';
    var html = '<h3 style="margin:14px 0 8px">Resumo por dia</h3>';
    html += '<table><thead><tr><th>Dia</th><th>Qtd</th><th>Peças</th><th>Lucro peça</th><th>MO</th><th>Comissão</th><th>MO casa</th></tr></thead><tbody>';
    dias.forEach(function (d) {
        var x = por[d];
        html += '<tr><td>' + esc(fmtData(x.data)) + '</td><td>' + x.q + '</td><td>' + moeda(x.pecas) +
            '</td><td class="ganho-linha">' + moeda(x.ganho) + '</td><td>' + moeda(x.mao) +
            '</td><td>' + moeda(x.comissao) + '</td><td>' + moeda(x.maoCasa) + '</td></tr>';
    });
    html += '</tbody></table>';
    return html;
}

function renderRelatorioOficina() {
    var panel = document.getElementById('painelRelatorioOficina');
    if (!panel) return;
    if (typeof atualizarCamposPeriodoOficina === 'function') atualizarCamposPeriodoOficina();
    var per = periodoOficina();
    var r = calcularRelatorioOficina(per);
    var g = resumoGeralPeriodoOficina(per, r);
    var setG = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };
    setG('rofGerEntradas', moeda(g.entradas));
    setG('rofGerSaidas', moeda(g.saidas));
    setG('rofGerPend', moeda(g.pendentes));
    setG('rofGerPendQtd', g.qtdPend + ' em aberto no período');
    setG('rofGerGanho', moeda(g.ganho));
    setG('rofGerCusto', moeda(g.custo));
    if (typeof pintarResumoDescontoMes === 'function') {
        pintarResumoDescontoMes((typeof carregarMain === 'function') ? carregarMain() : {}, per, {
            bruto: 'rofGerBrutoMes',
            desconto: 'rofGerDescontoMes',
            liquido: 'rofGerLiquidoMes'
        });
    }
    document.getElementById('rofPecasBruto').textContent = moeda(r.pecas);
    document.getElementById('rofPecasLucro').textContent = moeda(r.ganho);
    document.getElementById('rofMaoBruta').textContent = moeda(r.mao);
    var elCom = document.getElementById('rofComissao');
    if (elCom) elCom.textContent = moeda(r.comissao);
    document.getElementById('rofMaoLiq').textContent = moeda(r.maoCasa);
    document.getElementById('rofDespesas').textContent = moeda(r.despesas);
    document.getElementById('rofResultado').textContent = moeda(r.resultado);
    setG('rofTotalCaixa', moeda(g.entradas));
    var qPago = r.linhas.filter(function (l) { return l.pago; }).length;
    var qAberto = r.linhas.length - qPago;
    var html = '<p><strong>' + esc(per.label) + '</strong> · serviço realizado na data da OS/venda · ' +
        r.linhas.length + ' documento(s) · ' + qPago + ' pago(s)' +
        (qAberto ? ' · ' + qAberto + ' em aberto' : '') + '</p>';
    html += '<p class="hint">Mão de obra bruta: <strong>' + moeda(r.mao) + '</strong>' +
        (r.maoPago != null && r.maoPago !== r.mao ? ' (pago ' + moeda(r.maoPago) + ')' : '') +
        ' · Lucro peças <strong class="ganho-linha">' + moeda(r.ganho) + '</strong> + MO casa <strong>' + moeda(r.maoCasa) +
        '</strong> − despesas <strong>' + moeda(r.despesas) + '</strong> · Lucro da casa (só PAGO): <strong>' + moeda(r.resultado) +
        '</strong> · Comissão: <strong>' + moeda(r.comissao) + '</strong></p>';
    html += '<p class="hint">A data da linha é a <strong>entrada da OS</strong> (serviço realizado), não a data do caixa.</p>';
    html += htmlResumoPorDiaRelatorio(r.linhas);
    if (!r.linhas.length) {
        html += '<div class="empty">Nenhuma OS/venda neste período.</div>';
    } else {
        html += '<h3 style="margin:14px 0 8px">Detalhe de cada OS / venda</h3>';
        html += '<table><thead><tr><th>Data OS</th><th>Tipo</th><th>Status</th><th>Cliente</th><th>Placa</th><th>Peças</th><th>Lucro peça</th><th>MO</th><th>Comissão</th><th>MO casa</th></tr></thead><tbody>';
        html += r.linhas.map(function (l) {
            var tipo = l.origem === 'VENDA'
                ? ('VENDA' + (l.numero != null ? ' Nº ' + l.numero : ''))
                : 'OS';
            var st = l.pago ? 'PAGO' : (l.statusPagamento || 'EM ABERTO');
            var attrs = l.atendimentoId
                ? ' class="row-click" data-abrir-os="' + esc(l.atendimentoId) + '"'
                : (l.vendaId ? ' class="row-click" data-abrir-vd="' + esc(l.vendaId) + '"' : '');
            return '<tr' + attrs + '><td>' + esc(fmtData(l.data)) + '</td><td>' + esc(tipo) + '</td><td>' + esc(st) +
                '</td><td>' + esc(l.cliente) + '</td><td>' + esc(l.placa) +
                '</td><td>' + moeda(l.pecas) + '</td><td class="ganho-linha">' + moeda(l.ganho) +
                '</td><td>' + moeda(l.mao) + '</td><td>' + moeda(l.comissao) +
                '</td><td>' + moeda(l.maoCasa) + '</td></tr>';
        }).join('');
        html += '</tbody></table>';
    }
    document.getElementById('rofDetalhe').innerHTML = html;
    var det = document.getElementById('rofDetalhe');
    if (det) {
        det.querySelectorAll('[data-abrir-os]').forEach(function (tr) {
            tr.addEventListener('click', function () { editarAtendimento(tr.getAttribute('data-abrir-os')); });
        });
        det.querySelectorAll('[data-abrir-vd]').forEach(function (tr) {
            tr.addEventListener('click', function () { editarDocumentoVenda(tr.getAttribute('data-abrir-vd')); });
        });
    }
}

function focarDetalheRelatorioOficina() {
    var box = document.getElementById('rofConteudo') || document.getElementById('rofDetalhe');
    if (!box) return;
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    box.classList.add('cx-atalho-foco');
    setTimeout(function () { box.classList.remove('cx-atalho-foco'); }, 1800);
}

function irDestinoRelatorioOficina(tipo) {
    tipo = String(tipo || '');
    if (tipo === 'comissao') {
        var mes = '';
        try { mes = String(periodoOficina().inicio || '').slice(0, 7); } catch (eM) { mes = ''; }
        var mesEl = document.getElementById('comMes');
        if (mesEl && /^\d{4}-\d{2}$/.test(mes)) mesEl.value = mes;
        abrirPainel('painelComissoes');
        if (typeof renderComissoes === 'function') renderComissoes();
        return;
    }
    if (tipo === 'despesas') {
        if (typeof irParaPastaInicio === 'function') irParaPastaInicio('saidas');
        else abrirPainel('painelCaixa');
        return;
    }
    if (tipo === 'caixa') {
        var boxEnt = document.querySelector('#painelRelatorioOficina .rof-resumo-geral') || document.getElementById('rofGerEntradas');
        if (boxEnt) {
            boxEnt.scrollIntoView({ behavior: 'smooth', block: 'start' });
            boxEnt.classList.add('cx-atalho-foco');
            setTimeout(function () { boxEnt.classList.remove('cx-atalho-foco'); }, 1800);
        }
        return;
    }
    focarDetalheRelatorioOficina();
}
window.irDestinoRelatorioOficina = irDestinoRelatorioOficina;

(function ligarCardsRelatorioOficina() {
    var wrap = document.querySelector('#painelRelatorioOficina .cards-oficina');
    if (!wrap || wrap._rofIr) return;
    wrap._rofIr = true;
    wrap.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-rof-ir]');
        if (!btn) return;
        irDestinoRelatorioOficina(btn.getAttribute('data-rof-ir'));
    });
})();

function imprimirRelatorioOficina() {
    renderRelatorioOficina();
    var per = periodoOficina();
    var r = calcularRelatorioOficina(per);
    var emp = getEmpresa();
    var corpo = document.getElementById('rofDetalhe').innerHTML;
    var html = '<html><head><title>Lucro da casa — ' + esc(per.label) + '</title><style>body{font-family:Segoe UI,sans-serif;padding:20px;color:#111} table{width:100%;border-collapse:collapse;margin-top:12px} th,td{border:1px solid #ccc;padding:6px;font-size:12px;text-align:left} h1{font-size:18px;margin:0 0 8px} .k{color:#444}</style></head><body>';
    html += '<h1>' + esc(emp.nome || 'Joninha Suspensões') + '</h1>';
    html += '<p class="k">Lucro da casa — ' + esc(per.label) + ' · gerado em ' + esc(new Date().toLocaleString('pt-BR')) + '</p>';
    var g = resumoGeralPeriodoOficina(per, r);
    html += '<p><b>Lucro peças:</b> ' + moeda(r.ganho) +
        ' &nbsp;|&nbsp; <b>MO bruta:</b> ' + moeda(r.mao) +
        ' &nbsp;|&nbsp; <b>Comissão:</b> ' + moeda(r.comissao) +
        ' &nbsp;|&nbsp; <b>MO casa:</b> ' + moeda(r.maoCasa) +
        ' &nbsp;|&nbsp; <b>Despesas:</b> ' + moeda(r.despesas) +
        ' &nbsp;|&nbsp; <b>Lucro (casa):</b> ' + moeda(r.resultado) +
        ' &nbsp;|&nbsp; <b>Total de tudo (caixa):</b> ' + moeda(g.entradas) + '</p>';
    html += '<p><b>Resumo geral:</b> Entradas ' + moeda(g.entradas) +
        ' &nbsp;|&nbsp; Saídas ' + moeda(g.saidas) +
        ' &nbsp;|&nbsp; Contas a receber ' + moeda(g.pendentes) +
        ' &nbsp;|&nbsp; Ganho nosso ' + moeda(g.ganho) +
        ' &nbsp;|&nbsp; Despesa (custo peças) ' + moeda(g.custo) + '</p>';
    html += corpo;
    html += '</body></html>';
    var w = window.open('', '_blank');
    if (!w) { toast('Permita pop-up para imprimir.'); return; }
    w.document.write(html);
    w.document.close();
    inserirBarraFecharImpressao(w);
    setTimeout(function () { try { w.print(); } catch (e) {} }, 300);
}

/* comissoes painel: ver js/comissoes.js */

/* caixa fechamento: ver js/caixa.js */

/* auth logins func: ver js/auth.js */

(function ligarExtrasJoninha() {
    var bChk = document.getElementById('btnWaChecklist');
    if (bChk) bChk.addEventListener('click', function () {
        enviarWhatsAppOs('checklist');
    });
    var bOr = document.getElementById('btnWaOrcamento');
    if (bOr) bOr.addEventListener('click', function () {
        enviarWhatsAppOs('orcamento');
    });
    var bCop = document.getElementById('btnAtCopiarLink');
    if (bCop) bCop.addEventListener('click', function () { copiarLinkOsEnvio(); });
    var bImp = document.getElementById('btnAtImprimir');
    if (bImp) bImp.addEventListener('click', function () { acaoOsFormImprimir(); });
    var bPdf = document.getElementById('btnAtSalvarPdf');
    if (bPdf) bPdf.addEventListener('click', function () { acaoOsFormSalvarPdf(); });
    var bCx = document.getElementById('btnAtMandarCaixa');
    if (bCx) bCx.addEventListener('click', function () { acaoOsFormMandarCaixa(); });
    var bFechar = document.getElementById('btnFecharCaixaDia');
    if (bFechar) bFechar.addEventListener('click', fecharCaixaDoDia);
    var bRelDia = document.getElementById('btnRelatorioDiaOficina');
    if (bRelDia) bRelDia.addEventListener('click', function () {
        var rof = document.getElementById('rofPeriodo');
        if (rof) rof.value = 'dia';
        abrirPainel('painelRelatorioOficina');
        renderRelatorioOficina();
        imprimirRelatorioOficina();
    });
    var bRof = document.getElementById('btnRofAtualizar');
    if (bRof) bRof.addEventListener('click', renderRelatorioOficina);
    var bRofPdf = document.getElementById('btnRofPdf');
    if (bRofPdf) bRofPdf.addEventListener('click', imprimirRelatorioOficina);
    var bCom = document.getElementById('btnComAtualizar');
    if (bCom) bCom.addEventListener('click', function () {
        if (typeof agendarAtualizarTelasFuncionarios === 'function') agendarAtualizarTelasFuncionarios();
        else renderComissoes();
    });
    var tabA = document.getElementById('tabLoginAdmin');
    var tabF = document.getElementById('tabLoginFunc');
    if (tabA && tabF) {
        tabA.addEventListener('click', function () {
            tabA.classList.add('active'); tabF.classList.remove('active');
            document.getElementById('loginBoxEntrar').style.display = '';
            document.getElementById('loginBoxFunc').style.display = 'none';
        });
        tabF.addEventListener('click', function () {
            tabF.classList.add('active'); tabA.classList.remove('active');
            document.getElementById('loginBoxEntrar').style.display = 'none';
            document.getElementById('loginBoxFunc').style.display = '';
            atualizarHintLoginsFuncTela();
            puxarLoginsFuncNuvem().then(function (res) {
                atualizarHintLoginsFuncTela();
                if (res && res.ok && res.logins && res.logins.length) {
                    var el = document.getElementById('loginFuncHintQtd');
                    if (el) el.textContent = 'Logins neste navegador: ' + res.logins.join(', ');
                }
            }).catch(function () { /* offline */ });
            var u = document.getElementById('loginFuncUser');
            if (u) setTimeout(function () { u.focus(); }, 50);
        });
    }

    function atualizarHintLoginsFuncTela() {
        var el = document.getElementById('loginFuncHintQtd');
        if (!el) return;
        var logins = listarLoginsFuncDisponiveis();
        if (!logins.length) {
            el.textContent = 'Nenhum login de funcionário neste navegador. Cadastre em Sistema → Acesso do funcionário.';
            return;
        }
        el.textContent = 'Logins neste navegador: ' + logins.join(', ');
    }

    var btnLF = document.getElementById('btnLoginFunc');
    if (btnLF) btnLF.addEventListener('click', async function () {
        try {
            atualizarHintLoginsFuncTela();
            var user = document.getElementById('loginFuncUser').value;
            var senha = document.getElementById('loginFuncSenha').value;
            if (!normalizarLoginFunc(user) || !normalizarSenhaFunc(senha)) {
                mostrarErroLogin('Informe o login e a senha.');
                return;
            }
            btnLF.disabled = true;
            btnLF.textContent = 'Verificando…';
            if (String(user || '').indexOf('@') >= 0 && typeof entrarFuncionarioComAuth === 'function') {
                var authOk = null;
                try { authOk = await entrarFuncionarioComAuth(String(user).trim(), senha); } catch (eAuthF) { authOk = null; }
                if (authOk) {
                    mostrarErroLogin('');
                    toast('Olá!');
                    return;
                }
            }
            var f = await autenticarFuncionarioLogin(user, senha);
            if (f && typeof funcionarioMigrado === 'function' && funcionarioMigrado(f)) f = null;
            if (f && typeof podeEntrarCaminhoAtual === 'function' && !podeEntrarCaminhoAtual(f, true)) f = null;
            if (!f) {
                mostrarErroLogin('Buscando login na nuvem…');
                var pull = null;
                try { pull = await puxarLoginsFuncNuvem(); } catch (eN) { pull = { ok: false, erro: (eN && eN.message) || 'falha' }; }
                atualizarHintLoginsFuncTela();
                f = await autenticarFuncionarioLogin(user, senha);
                if (!f && pull && !pull.ok) {
                    /* segue para mensagem abaixo com detalhe */
                }
            }
            if (!f) {
                var map = sincronizarMapaLoginsFuncLimpo();
                var uNorm = normalizarLoginFunc(user);
                var disponiveis = Object.keys(map);
                if (map[uNorm]) {
                    mostrarErroLogin('Senha incorreta para o login "' + uNorm + '".');
                } else if (!disponiveis.length) {
                    mostrarErroLogin('Nenhum login neste celular. No PC clique em “Enviar logins ao celular”. Depois aqui: “Atualizar logins da nuvem”.');
                } else {
                    mostrarErroLogin(
                        'Login "' + uNorm + '" não encontrado. Neste aparelho: ' +
                        disponiveis.join(', ') +
                        '. Ou toque em “Atualizar logins da nuvem”.'
                    );
                }
                return;
            }
            mostrarErroLogin('');
            btnLF.textContent = 'Abrindo…';
            liberarApp({ funcionarioId: f.id });
            toast('Olá, ' + (f.nome || '') + '!');
        } catch (err) {
            console.error(err);
            mostrarErroLogin('Falha ao entrar: ' + (err && err.message ? err.message : 'erro'));
        } finally {
            btnLF.disabled = false;
            btnLF.textContent = 'Entrar no painel';
        }
    });
    var btnEsqueci = document.getElementById('btnEsqueciSenhaFunc');
    if (btnEsqueci) btnEsqueci.addEventListener('click', async function () {
        var emailReset = String((document.getElementById('loginFuncUser') || {}).value || '').trim();
        if (emailReset.indexOf('@') < 0) {
            mostrarErroLogin('Informe o e-mail do login novo para redefinir a senha.');
            return;
        }
        try {
            await enviarRedefinicaoSenhaFunc(emailReset);
            mostrarErroLogin('Se o e-mail existir, o Firebase envia o link de redefinição.');
        } catch (errR) {
            mostrarErroLogin((errR && errR.message) || 'Não foi possível pedir a redefinição.');
        }
    });
    var btnPuxarLF = document.getElementById('btnPuxarLoginFuncNuvem');
    if (btnPuxarLF) btnPuxarLF.addEventListener('click', async function () {
        btnPuxarLF.disabled = true;
        btnPuxarLF.textContent = 'Buscando…';
        mostrarErroLogin('');
        try {
            var res = await puxarLoginsFuncNuvem();
            atualizarHintLoginsFuncTela();
            var logins = (res && res.logins) || listarLoginsFuncDisponiveis();
            if (res && res.ok && logins.length) {
                toast('Logins da nuvem OK: ' + logins.join(', '));
                mostrarErroLogin('Pronto! Logins: ' + logins.join(', ') + '. Agora entre com login e senha.');
            } else {
                mostrarErroLogin((res && res.erro) || 'Nuvem sem login. No PC: Acesso do funcionário → Enviar logins ao celular.');
            }
        } catch (err) {
            mostrarErroLogin('Não deu para buscar na nuvem. Verifique a internet.');
        } finally {
            btnPuxarLF.disabled = false;
            btnPuxarLF.textContent = 'Atualizar logins da nuvem';
        }
    });
    var btnSairF = document.getElementById('btnSairFuncPainel');
    if (btnSairF) btnSairF.addEventListener('click', function () { sairDoSistema(); });
    var btnSairSis = document.getElementById('btnSairSistema');
    if (btnSairSis) btnSairSis.addEventListener('click', function () { sairDoSistema(); });
    var btnSairTop = document.getElementById('btnSairTopbar');
    if (btnSairTop) btnSairTop.addEventListener('click', function () { sairDoSistema(); });
    var formLoginCfg = document.getElementById('formLoginFuncCfg');
    if (formLoginCfg) formLoginCfg.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (typeof recusarAcaoFuncionario === 'function' && recusarAcaoFuncionario('Funcionário não altera papel.')) return;
        var fid = document.getElementById('cfgLoginFuncId').value;
        var usuario = document.getElementById('cfgLoginUsuario').value;
        var senha = document.getElementById('cfgLoginSenha').value;
        var emailNovo = (document.getElementById('cfgLoginEmail') && document.getElementById('cfgLoginEmail').value) || '';
        if (!fid) { toast('Selecione o funcionário.'); return; }
        if (emailNovo) {
            if (!normalizarSenhaFunc(senha)) { toast('Informe a senha do login novo.'); return; }
            var listaN = listarFuncionariosInterno();
            var funcN = listaN.find(function (x) { return x && String(x.id) === String(fid); });
            if (!funcN) { toast('Funcionário não encontrado. Cadastre em FUNCIONÁRIO.'); return; }
            try {
                var cadN = await cadastrarAcessoFuncionarioNovo(funcN, emailNovo, senha);
                if (!cadN || !cadN.ok) { toast((cadN && cadN.erro) || 'Falha ao criar o login novo.'); return; }
                toast('Login novo criado. A senha não foi gravada no sistema.');
                document.getElementById('cfgLoginSenha').value = '';
                if (document.getElementById('cfgLoginEmail')) document.getElementById('cfgLoginEmail').value = '';
                renderLoginsFuncCfg();
                var stM = document.getElementById('statusMigracaoLogin');
                if (stM && typeof textoMigracaoLogin === 'function') stM.textContent = textoMigracaoLogin();
            } catch (errCad) {
                toast('Não criou o login novo: ' + ((errCad && errCad.message) || 'erro'));
            }
            return;
        }
        if (!normalizarLoginFunc(usuario) || !normalizarSenhaFunc(senha)) {
            toast('Informe login e senha, ou o e-mail do login novo.');
            return;
        }
        var lista = listarFuncionariosInterno();
        var i = lista.findIndex(function (x) { return x.id === fid; });
        if (i < 0) { toast('Funcionário não encontrado. Cadastre em FUNCIONÁRIO.'); return; }
        var userLow = normalizarLoginFunc(usuario);
        var conflito = lista.some(function (x) {
            return x.id !== fid && normalizarLoginFunc(x.loginUsuario) === userLow;
        });
        var mapChk = carregarMapaLoginsFunc();
        if (mapChk[userLow] && String(mapChk[userLow].funcionarioId) !== String(fid)) {
            conflito = true;
        }
        if (conflito) { toast('Este login já está em uso por outro funcionário.'); return; }
        if (!(await salvarCredencialLoginFunc(lista[i], usuario, senha))) {
            toast('Falha ao salvar login.');
            return;
        }
        var uSalvo = normalizarLoginFunc(usuario);
        var sSalvo = normalizarSenhaFunc(senha);
        var teste = await autenticarFuncionarioLogin(uSalvo, sSalvo);
        var st = document.getElementById('statusEnvioLoginFunc');
        if (!teste) {
            toast('Salvou, mas o teste falhou. Atualize a página (Ctrl+F5) e salve de novo.');
        } else {
            toast('Salvo! Agora clique em “Enviar logins ao celular”.');
            if (st) st.textContent = 'Login salvo: ' + uSalvo + '. Clique em “Enviar logins ao celular”.';
        }
        document.getElementById('cfgLoginUsuario').value = '';
        document.getElementById('cfgLoginSenha').value = '';
        document.getElementById('cfgLoginFuncId').value = '';
        renderLoginsFuncCfg();
    });
    var btnEnviarCel = document.getElementById('btnEnviarLoginsCelular');
    if (btnEnviarCel) btnEnviarCel.addEventListener('click', async function () {
        var st = document.getElementById('statusEnvioLoginFunc');
        btnEnviarCel.disabled = true;
        btnEnviarCel.textContent = 'Enviando…';
        if (st) st.textContent = 'Enviando logins para a nuvem…';
        try {
            var res = await enviarLoginsFuncNuvem();
            if (res && res.ok) {
                var msg = 'Nuvem OK (' + res.qtd + '): ' + (res.logins || []).join(', ') +
                    '. No celular: Atualizar logins da nuvem → entrar.';
                if (st) st.textContent = msg;
                toast(msg);
            } else {
                var er = (res && res.erro) || 'Falha ao enviar.';
                if (st) st.textContent = er;
                toast(er);
            }
        } catch (err) {
            var m = 'Erro: ' + ((err && (err.message || err.code)) || 'sem internet');
            if (st) st.textContent = m;
            toast(m);
        } finally {
            btnEnviarCel.disabled = false;
            btnEnviarCel.textContent = '☁ Enviar logins ao celular';
        }
    });
    var btnLimparCfg = document.getElementById('btnLimparLoginFuncCfg');
    if (btnLimparCfg) btnLimparCfg.addEventListener('click', function () {
        document.getElementById('formLoginFuncCfg').reset();
    });
    var btnVerSenhaLF = document.getElementById('btnVerSenhaLoginFunc');
    if (btnVerSenhaLF) btnVerSenhaLF.addEventListener('click', function () {
        var inp = document.getElementById('loginFuncSenha');
        if (!inp) return;
        if (inp.type === 'password') {
            inp.type = 'text';
            btnVerSenhaLF.textContent = 'Ocultar';
        } else {
            inp.type = 'password';
            btnVerSenhaLF.textContent = 'Mostrar';
        }
    });
    var loginSenhaEl = document.getElementById('loginFuncSenha');
    if (loginSenhaEl) loginSenhaEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            document.getElementById('btnLoginFunc').click();
        }
    });
    var rofP = document.getElementById('rofPeriodo');
    if (rofP) rofP.addEventListener('change', function () {
        atualizarCamposPeriodoOficina();
        renderRelatorioOficina();
    });
    var rofD = document.getElementById('rofData');
    if (rofD) { if (!rofD.value) rofD.value = hojeISO(); }
    var rofM = document.getElementById('rofMes');
    if (rofM) {
        if (!rofM.value) rofM.value = hojeISO().slice(0, 7);
        rofM.addEventListener('change', renderRelatorioOficina);
    }
    preencherSelectDiasRof();
    ['rofDiaDe', 'rofDiaAte'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.addEventListener('change', renderRelatorioOficina);
    });
    atualizarCamposPeriodoOficina();
    document.addEventListener('click', function (ev) {
        var t = ev.target;
        if (!t || !t.getAttribute) return;
        var waC = t.getAttribute('data-wa-checklist');
        if (waC) {
            enviarWhatsAppOsSalvo(waC, 'checklist');
            return;
        }
        var waO = t.getAttribute('data-wa-orc');
        if (waO) {
            enviarWhatsAppOsSalvo(waO, 'orcamento');
            return;
        }
    });

    var bWaTxt = document.getElementById('btnWaModoTexto');
    if (bWaTxt) bWaTxt.addEventListener('click', function () { waEnvioTexto(); });
    var bWaJpg = document.getElementById('btnWaModoJpeg');
    if (bWaJpg) bWaJpg.addEventListener('click', function () { waEnvioArquivo('jpeg'); });
    var bWaPdf = document.getElementById('btnWaModoPdf');
    if (bWaPdf) bWaPdf.addEventListener('click', function () { waEnvioArquivo('pdf'); });
    var bWaSig = document.getElementById('btnWaModoAssinar');
    if (bWaSig) bWaSig.addEventListener('click', function () { waEnvioAssinar(); });
    var bWaCan = document.getElementById('btnWaModoCancelar');
    if (bWaCan) bWaCan.addEventListener('click', fecharModalWaEnvio);
    var modalWa = document.getElementById('modalWaEnvio');
    if (modalWa) modalWa.addEventListener('click', function (e) {
        if (e.target.id === 'modalWaEnvio') fecharModalWaEnvio();
    });

    /* —— Blindagem / Diagnóstico —— */
    function aplicarVersaoUI() {
        var elVer = document.getElementById('loginAppVersion');
        if (elVer) elVer.textContent = typeof textoBuildApp === 'function' ? textoBuildApp() : ('Build ' + APP_VERSION);
        var badgeVer = document.getElementById('badgeAppVersion');
        if (badgeVer) badgeVer.textContent = typeof textoBuildApp === 'function' ? textoBuildApp() : ('Build ' + APP_VERSION);
        var bl = document.getElementById('blindagemVersao');
        if (bl) bl.textContent = typeof textoBuildApp === 'function' ? textoBuildApp() : ('Build ' + APP_VERSION);
    }
    aplicarVersaoUI();

    async function rodarChecklistBlindagem() {
        var ul = document.getElementById('listaBlindagem');
        if (!ul) return;
        ul.innerHTML = '<li>Rodando…</li>';
        var itens = [];
        function add(ok, titulo, detalhe) {
            itens.push({ ok: !!ok, titulo: titulo, detalhe: detalhe || '' });
        }
        add(!!APP_VERSION, 'Versão do build', APP_VERSION);
        var cfg = carregarConfigNuvem();
        add(!!(cfg && cfg.apiKey && cfg.projectId), 'Firebase configurado', cfg && cfg.projectId ? cfg.projectId : 'sem projectId');
        add(!!usuarioNuvemLogado(), 'Sessão nuvem (Admin ou Anônimo)', usuarioNuvemLogado()
            ? (usuarioNuvemEhAnonimo() ? 'anônimo (func/celular)' : 'admin')
            : 'não — ative Auth Anônimo no Firebase');
        var logins = listarLoginsFuncDisponiveis();
        add(logins.length > 0, 'Login funcionário neste aparelho', logins.length ? logins.join(', ') : 'nenhum');
        var comHash = listarFuncionariosInterno().filter(function (f) { return f && f.loginSenhaHash; }).length;
        add(comHash > 0 || !logins.length, 'Senhas com hash (blindagem)', comHash + ' funcionário(s) com hash');
        var db = carregarMain();
        var bloq = (db.caixaConfig && db.caixaConfig.osBloqueadasCaixa) || {};
        add(true, 'OS bloqueadas no caixa', Object.keys(bloq).length + ' registro(s)');
        try {
            blindarCaixaContraOsBloqueadas(db);
            add(true, 'Blindagem de caixa aplicada', 'ok');
        } catch (e) {
            add(false, 'Blindagem de caixa', (e && e.message) || 'falhou');
        }
        var pull = { ok: false, erro: 'não testado' };
        try {
            pull = await puxarLoginsFuncNuvem();
        } catch (eP) {
            pull = { ok: false, erro: (eP && eP.message) || 'erro' };
        }
        add(!!(pull && pull.ok), 'Leitura joninha_logins_func na nuvem',
            pull && pull.ok
                ? ('ok · ' + ((pull.logins || []).join(', ') || pull.qtd || ''))
                : ((pull && pull.erro) || 'falhou — atualize regras Firebase'));
        ul.innerHTML = itens.map(function (it) {
            return '<li style="color:' + (it.ok ? '#8fe0b8' : '#ff8f8f') + '">' +
                (it.ok ? '✓' : '✗') + ' <strong>' + esc(it.titulo) + '</strong> — ' +
                esc(it.detalhe) + '</li>';
        }).join('');
        var falhas = itens.filter(function (x) { return !x.ok; }).length;
        toast(falhas ? (falhas + ' item(ns) vermelho(s) — corrija antes de nova feature') : 'Checklist OK');
    }

    var btnBlind = document.getElementById('btnRodarBlindagem');
    if (btnBlind) btnBlind.addEventListener('click', function () {
        rodarChecklistBlindagem().catch(function (e) {
            toast('Falha no checklist: ' + ((e && e.message) || 'erro'));
        });
    });
    var btnEnvBl = document.getElementById('btnEnviarLoginsBlindagem');
    if (btnEnvBl) btnEnvBl.addEventListener('click', async function () {
        btnEnvBl.disabled = true;
        try {
            var res = await enviarLoginsFuncNuvem();
            toast(res && res.ok ? ('Nuvem OK: ' + (res.logins || []).join(', ')) : ((res && res.erro) || 'Falha'));
            await rodarChecklistBlindagem();
        } finally {
            btnEnvBl.disabled = false;
        }
    });
})();

/* boot */
try {
    localStorage.removeItem('joninha_suspensoes_nuvem');
    localStorage.removeItem('hm_automotivo_nuvem');
} catch (e) { /* ok */ }
migrarProdutosInternoParaEstoqueUnificado();
document.getElementById('atEntrada').value = hojeISO();
atualizarCampoAgendamentoUI();
renderItens();
atualizarPlaca();
prepararVendaForm();
renderCarrinhoVenda();
renderGaleriaFotos();
atualizarBadgeCanal();
renderTudo();
preencherFormEmpresa();
atualizarStatusNuvemUI();
atualizarStatusPastaUI();
preencherSelectMaoFunc();
preencherSelectLoginFunc();
var _rofD = document.getElementById('rofData');
if (_rofD && !_rofD.value) _rofD.value = hojeISO();
var _rofM = document.getElementById('rofMes');
if (_rofM && !_rofM.value) _rofM.value = hojeISO().slice(0, 7);
var _comM = document.getElementById('comMes');
if (_comM && !_comM.value) _comM.value = hojeISO().slice(0, 7);
iniciarLoginApp();

/* PWA — instalar como aplicativo (logo na tela inicial) */
var deferredInstallPrompt = null;
var installBanner = document.getElementById('installBanner');
window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (!localStorage.getItem('joninha_hide_install')) {
        installBanner.classList.add('show');
    }
});
document.getElementById('btnInstalarApp').addEventListener('click', function () {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    deferredInstallPrompt.userChoice.then(function () {
        deferredInstallPrompt = null;
        installBanner.classList.remove('show');
    });
});
document.getElementById('btnFecharInstall').addEventListener('click', function () {
    installBanner.classList.remove('show');
    localStorage.setItem('joninha_hide_install', '1');
});
window.addEventListener('appinstalled', function () {
    installBanner.classList.remove('show');
    toast('Joninha Suspensões instalado na tela inicial.');
});

if ('serviceWorker' in navigator) {
    var swRefreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (swRefreshing) return;
        swRefreshing = true;
        window.location.reload();
    });

    navigator.serviceWorker.register('./sw.js?v=' + encodeURIComponent(rotuloBuildApp())).then(function (reg) {
        function checarAtualizacao() {
            try { reg.update(); } catch (e) { /* ok */ }
        }
        /* Ao abrir / voltar ao app (PC ou celular), busca versão nova */
        checarAtualizacao();
        document.addEventListener('visibilitychange', function () {
            if (!document.hidden) checarAtualizacao();
        });
        window.addEventListener('focus', checarAtualizacao);
        setInterval(checarAtualizacao, 5 * 60 * 1000);

        reg.addEventListener('updatefound', function () {
            var novo = reg.installing;
            if (!novo) return;
            novo.addEventListener('statechange', function () {
                if (novo.state === 'installed' && navigator.serviceWorker.controller) {
                    toast('Nova versão disponível — atualizando…');
                }
            });
        });
    }).catch(function () {});
}
