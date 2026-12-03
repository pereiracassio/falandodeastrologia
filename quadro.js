/* Quadro: folha de papiro em tela cheia para usar em lives e atendimentos (compartilhando a tela).
   Imagens (escolher ou colar com ⌘V), textos, caneta, marca-texto, borracha e laser (risco que some sozinho).
   Tudo fica guardado até ele apagar: tabela quadros (docs/quadro.sql), linha "principal"; as imagens vão para o bucket site (quadro-...).
   Medidas guardadas em fração da folha (0 a 1), para sair igual em qualquer tela.
   Quadro.abrir({ id, voltar }): id = qual apresentação (sem id, a primeira) */
(function () {
  var P = window.portal, el = P.el, C = P.client;
  var PROPORCAO = 1.5;

  function abrir(o) {
    o = o || {};
    var COR = '#A03E25', AZUL = 'var(--azul-egipcio-claro,#1F5FA3)';
    /* telas (como slides): cada tela é uma linha da tabela quadros; a linha "indice" guarda a ordem. A primeira tela é a linha "principal". */
    /* várias apresentações: as linhas de cada uma começam com "<id>:" (a primeira de todas, "principal", não tem prefixo); a lista delas é a linha "::lista" (admin-quadro.html) */
    var PFX = o.id && o.id !== 'principal' ? o.id + ':' : '', PRIM = PFX + 'principal', IND = PFX + 'indice';
    var ordem = [PRIM], pag = 0, telas = {}, ID = PRIM;
    var dados = { itens: [], tracos: [] }, pilha = [], esperaSalvar = null, pendente = false, carregado = false, fechado = false;
    var tela = el('div');
    tela.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;height:100dvh;z-index:99990;background:#e6d3a0;display:flex;flex-direction:column;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none';
    var overflowAntes = document.body.style.overflow; document.body.style.overflow = 'hidden';
    document.body.appendChild(tela);

    function semContorno(b) { b.style.setProperty('border', '0', 'important'); b.style.setProperty('box-shadow', 'none', 'important'); b.style.setProperty('border-radius', '0', 'important'); b.style.setProperty('background', 'transparent', 'important'); b.style.setProperty('outline', '0', 'important'); b.addEventListener('click', function () { b.blur(); }); } /* sem quadro de foco: com o teclado ligado ele aparecia em volta do botão, e o espaço/setas são das telas */
    function btn(txt, fn) {
      var b = el('button', { type: 'button', class: 'portal-btn portal-btn-sec', text: txt });
      semContorno(b); b.style.cssText += ';padding:8px 9px;margin:0;font-size:13px;min-width:0;white-space:nowrap;flex:none;text-decoration:none';
      b.addEventListener('click', fn); return b;
    }
    function discreto(txt, fn) { var b = P.botaoApagar(txt); b.style.cssText += ';flex:none;white-space:nowrap;margin:0 6px'; b.style.setProperty('outline', '0', 'important'); b.addEventListener('click', function () { b.blur(); }); b.addEventListener('click', fn); return b; }
    function marcar(b, on) { b.style.setProperty('color', on ? COR : '', 'important'); b.style.textDecoration = on ? 'underline' : 'none'; }
    function barra(topo) {
      var d = el('div');
      d.style.cssText = 'display:flex;flex-wrap:nowrap;align-items:center;gap:0 4px;padding:2px 6px;background:#e6d3a0;flex:none;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;touch-action:pan-x;'
        + (topo ? 'padding-top:calc(2px + env(safe-area-inset-top));border-bottom:1px solid ' + AZUL + ';' : 'padding-bottom:calc(2px + env(safe-area-inset-bottom));border-top:1px solid ' + AZUL + ';');
      return d;
    }

    /* ---------- ferramentas ---------- */
    var ferr = 'mao', cores = { caneta: '#1A1410', marca: '#F2C230', texto: '#1A1410' };
    /* as cores do site (papiro): preto de tinta, azul egípcio escuro e claro, terracota, ocre, verde, laranja, marrom e cinza */
    var SITE = ['#1A1410', '#1034A6', '#1F5FA3', '#A03E25', '#B5852F', '#4A7C59', '#D0610F', '#734028', '#6B7780'];
    /* UMA paleta só, para tudo que tem cor (caneta, marca-texto e texto): as do site + as três claras de marca-texto */
    var TODAS = SITE.concat(['#F2C230', '#7CC47C', '#F08FB0']);
    var PALETA = { caneta: TODAS, marca: TODAS, texto: TODAS };
    var NOMES = [['mao', 'Mover'], ['caneta', 'Caneta'], ['marca', 'Marca-texto'], ['laser', 'Laser'], ['borracha', 'Borracha'], ['texto', 'Texto']];
    var botoes = {};
    var bolas = el('span'); bolas.style.cssText = 'display:inline-flex;gap:6px;align-items:center;margin:0 4px;flex:none';
    function escolher(f) { if (ferr === 'texto' || f !== ferr) pararEdicao(); ferr = f; if (f !== 'mao') selecionar(null); pintarFerr(); }
    function pintarFerr() {
      NOMES.forEach(function (n) { marcar(botoes[n[0]], ferr === n[0]); });
      camada.style.pointerEvents = (ferr === 'mao' || ferr === 'texto') ? 'auto' : 'none';
      area.style.cursor = ferr === 'mao' ? 'default' : ferr === 'texto' ? 'text' : 'crosshair';
      bolas.textContent = '';
      if (!PALETA[ferr]) return;
      PALETA[ferr].forEach(function (c) {
        var b = el('button', { type: 'button', 'aria-label': 'Cor' });
        b.style.cssText = 'width:22px;height:22px;padding:0;margin:0;border:0;border-radius:0;background:' + c + ';cursor:pointer;box-sizing:content-box;border-bottom:3px solid ' + (cores[ferr] === c ? COR : 'transparent') + ';flex:none';
        b.addEventListener('click', function () { cores[ferr] = c; pintarFerr(); });
        bolas.appendChild(b);
      });
    }
    var barraTopo = barra(true);
    barraTopo.appendChild(voltar());
    NOMES.forEach(function (n) { botoes[n[0]] = btn(n[1], function () { escolher(n[0]); }); barraTopo.appendChild(botoes[n[0]]); });
    var arquivo = el('input', { type: 'file', accept: 'image/*', multiple: 'multiple' }); arquivo.style.display = 'none';
    arquivo.addEventListener('change', function () { [].forEach.call(arquivo.files, function (f) { novaImagem(f); }); arquivo.value = ''; });
    barraTopo.appendChild(btn('Imagem', function () { arquivo.click(); }));
    barraTopo.appendChild(arquivo); barraTopo.appendChild(bolas);
    barraTopo.appendChild(btn('Desfazer', desfazer));
    tela.appendChild(barraTopo);

    var area = el('div'); area.style.cssText = 'flex:1;position:relative;overflow:hidden;touch-action:none;-webkit-tap-highlight-color:transparent;min-height:0;background:var(--papiro-fundo,#e6d3a0)';
    var folha = el('div'); folha.style.cssText = 'position:absolute;overflow:visible'; /* a folha é só a medida (3 por 2, no meio): a tela INTEIRA é papiro e pode ser usada; o que passa da medida continua valendo, só que em tela mais estreita fica para fora */
    var camada = el('div'); camada.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%';
    function lona(css) { var c = el('canvas'); c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;' + (css || ''); return c; }
    var cvMarca = lona('opacity:.55;mix-blend-mode:multiply'), cvTinta = lona(), cvLaser = lona();
    folha.appendChild(camada);
    var status = el('div', { text: 'Abrindo...' }); status.style.cssText = 'position:absolute;left:0;right:0;top:8px;text-align:center;color:var(--preto-tinta,#16233F);font-size:15px;padding:0 20px;pointer-events:none;z-index:3';
    /* a marca fica DENTRO do papiro, centralizada em cima (o topo do aparelho, acima das ferramentas, o sistema embaça): é fundo, os riscos passam por cima e o toque atravessa */
    var logo = el('img', { src: '/img/logo-menu.svg?v=3', alt: 'Falando de Astrologia Helenística' });
    logo.style.cssText = 'position:absolute;right:12px;top:8px;height:44px;width:auto;display:block;pointer-events:none;-webkit-user-drag:none';
    [logo, folha, cvMarca, cvTinta, cvLaser, status].forEach(function (x) { area.appendChild(x); }); tela.appendChild(area); /* as lonas cobrem a tela toda, não só a medida */

    var barraBaixo = barra(false), contexto = el('span'); contexto.style.cssText = 'display:inline-flex;align-items:center;gap:0 4px;flex:none';
    var folga = el('span'); folga.style.cssText = 'flex:1 1 auto;min-width:12px';
    var bAnt = btn('‹', function () { irPara(pag - 1); }), bProx = btn('›', function () { irPara(pag + 1); });
    bAnt.style.fontSize = bProx.style.fontSize = '22px';
    var contador = el('span'); contador.style.cssText = 'font-size:14px;color:var(--preto-tinta,#16233F);white-space:nowrap;flex:none;min-width:44px;text-align:center';
    barraBaixo.appendChild(voltar());
    var bMenos = btn('−', function () { zoomPor(1 / 1.4); }), bMais = btn('+', function () { zoomPor(1.4); });
    bMenos.style.fontSize = bMais.style.fontSize = '22px'; bMenos.setAttribute('aria-label', 'Diminuir o zoom'); bMais.setAttribute('aria-label', 'Aumentar o zoom');
    [bAnt, contador, bProx, btn('+ Tela', novaTela), bMenos, bMais].forEach(function (x) { barraBaixo.appendChild(x); });
    barraBaixo.appendChild(contexto); barraBaixo.appendChild(folga);
    barraBaixo.appendChild(discreto('Apagar os riscos', function () {
      if (!dados.tracos.length) return;
      if (!confirm('Apagar todos os riscos desta tela? Não dá para desfazer.')) return;
      dados.tracos = []; pilha = []; repintar(); salvar();
    }));
    barraBaixo.appendChild(discreto('Apagar tudo', function () {
      if (!dados.tracos.length && !dados.itens.length) return;
      if (!confirm('Apagar tudo desta tela (riscos, textos e imagens)? Não dá para desfazer.')) return;
      var arquivos = dados.itens.filter(function (i) { return i.tipo === 'img' && i.arq; }).map(function (i) { return i.arq; });
      dados = telas[ID] = { itens: [], tracos: [] }; pilha = []; selecionar(null); montarItens(); repintar(); salvar();
      if (arquivos.length) C.storage.from('site').remove(arquivos);
    }));
    barraBaixo.appendChild(discreto('Ajustar à tela', ajustarATela));
    barraBaixo.appendChild(discreto('Apagar esta tela', apagarTela));
    tela.appendChild(barraBaixo);

    function voltar() { var v = P.botaoVoltar(fechar); semContorno(v); v.style.setProperty('padding', '8px 9px'); v.style.flex = 'none'; v.style.whiteSpace = 'nowrap'; return v; }
    function avisar(t, fica) { status.textContent = t || ''; if (t && !fica) setTimeout(function () { if (status.textContent === t) status.textContent = ''; }, 5000); }

    /* ---------- medidas ---------- */
    var dpr = Math.max(1, window.devicePixelRatio || 1), W = 1, H = 1;
    /* zoom: dois dedos (pinça) aumentam e arrastam a folha; com zoom, um dedo arrasta (a caneta continua riscando). No teclado/trackpad: pinça do trackpad ou os botões − e +. */
    var zoom = 1, esq = 0, cima = 0;
    var AW = 1, AH = 1, K = 1, pintaMarcada = false;
    function posicionar() { /* tamanho e lugar da medida; com zoom, dá para arrastar até a beira do que a tela mostra sem zoom */
      AW = area.clientWidth; AH = area.clientHeight;
      var w0 = Math.min(AW, AH * PROPORCAO), mx = (AW - w0) / 2 * zoom, my = (AH - w0 / PROPORCAO) / 2 * zoom;
      W = w0 * zoom; H = W / PROPORCAO;
      esq = Math.min(mx, Math.max(AW - W - mx, esq)); cima = Math.min(my, Math.max(AH - H - my, cima));
      folha.style.left = esq + 'px'; folha.style.top = cima + 'px'; folha.style.width = W + 'px'; folha.style.height = H + 'px';
      dados.itens.forEach(posicionarItem);
      if (!pintaMarcada) { pintaMarcada = true; requestAnimationFrame(function () { pintaMarcada = false; repintar(); }); }
    }
    function pintarLonas() { /* as lonas têm o tamanho da tela (os riscos são redesenhados no lugar e no tamanho do zoom, sempre nítidos) */
      K = dpr;
      [cvMarca, cvTinta, cvLaser].forEach(function (c) { c.width = Math.max(1, Math.round(AW * K)); c.height = Math.max(1, Math.round(AH * K)); });
      repintar();
    }
    function PX(x) { return (esq + x * W) * K; }
    function PY(y) { return (cima + y * H) * K; }
    function medir() { posicionar(); pintarLonas(); }
    function zoomPor(k, cx, cy) {
      cx = cx == null ? AW / 2 : cx; cy = cy == null ? AH / 2 : cy;
      var u = (cx - esq) / W, v = (cy - cima) / H;
      zoom = Math.max(1, Math.min(5, zoom * k)); W = Math.min(AW, AH * PROPORCAO) * zoom; H = W / PROPORCAO; esq = cx - u * W; cima = cy - v * H;
      posicionar();
    }
    function arrastarFolha(dx, dy) { esq += dx; cima += dy; posicionar(); }
    var aoRedimensionar = function () { medir(); };
    window.addEventListener('resize', aoRedimensionar);

    /* ---------- riscos ---------- */
    function lonaDe(s) { return s.t === 'm' ? cvMarca : cvTinta; }
    function desenhar(s) {
      var g = lonaDe(s).getContext('2d'), p = s.p;
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = s.c; g.fillStyle = s.c; g.lineWidth = s.w * W * K;
      g.beginPath();
      if (p.length === 1) { g.arc(PX(p[0][0]), PY(p[0][1]), g.lineWidth / 2, 0, 7); g.fill(); }
      else { g.moveTo(PX(p[0][0]), PY(p[0][1])); for (var i = 1; i < p.length; i++) g.lineTo(PX(p[i][0]), PY(p[i][1])); g.stroke(); }
      g.restore();
    }
    function trecho(s, a, b) {
      var g = lonaDe(s).getContext('2d');
      g.save(); g.lineCap = 'round'; g.strokeStyle = s.c; g.lineWidth = s.w * W * K;
      g.beginPath(); g.moveTo(PX(a[0]), PY(a[1])); g.lineTo(PX(b[0]), PY(b[1])); g.stroke(); g.restore();
    }
    function repintar() {
      [cvMarca, cvTinta].forEach(function (c) { c.getContext('2d').clearRect(0, 0, c.width, c.height); });
      dados.tracos.forEach(desenhar);
      if (atual && atual.p && !atual.laser) desenhar(atual);
    }
    function desfazer() {
      var op = pilha.pop(); if (!op) return;
      if (op.a === 'add') dados.tracos = dados.tracos.filter(function (s) { return s !== op.s; });
      else dados.tracos = dados.tracos.concat(op.ss);
      repintar(); salvar();
    }

    /* laser: risco vermelho que some sozinho; não é guardado */
    var lasers = [], laserRodando = false, DURA = 6000, SOME = 1200;
    function quadroLaser() {
      var g = cvLaser.getContext('2d'), agora = Date.now();
      lasers = lasers.filter(function (r) { return !r.fim || agora - r.fim < DURA + SOME; });
      g.clearRect(0, 0, cvLaser.width, cvLaser.height); g.lineCap = 'round'; g.lineJoin = 'round';
      lasers.forEach(function (r) {
        var idade = r.fim ? agora - r.fim : 0;
        g.globalAlpha = idade <= DURA ? 1 : Math.max(0, 1 - (idade - DURA) / SOME);
        [[5, '#E2231A', 10], [1.6, '#FFB3A6', 0]].forEach(function (q) {
          var kl = K;
          g.lineWidth = q[0] * kl; g.strokeStyle = q[1]; g.fillStyle = q[1]; g.shadowColor = '#E2231A'; g.shadowBlur = q[2] * kl;
          g.beginPath();
          if (r.p.length === 1) { g.arc(PX(r.p[0][0]), PY(r.p[0][1]), g.lineWidth / 2, 0, 7); g.fill(); return; }
          g.moveTo(PX(r.p[0][0]), PY(r.p[0][1]));
          for (var i = 1; i < r.p.length; i++) g.lineTo(PX(r.p[i][0]), PY(r.p[i][1]));
          g.stroke();
        });
      });
      g.globalAlpha = 1; g.shadowBlur = 0;
      if (lasers.length && !fechado) requestAnimationFrame(quadroLaser); else laserRodando = false;
    }
    function animarLaser() { if (!laserRodando) { laserRodando = true; requestAnimationFrame(quadroLaser); } }

    /* ---------- imagens e textos ---------- */
    var selecionado = null, editando = null;
    function novoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
    function noDe(it) { return camada.querySelector('[data-item="' + it.id + '"]'); }
    function posicionarItem(it) {
      var n = noDe(it); if (!n) return;
      n.style.left = it.x * 100 + '%'; n.style.top = it.y * 100 + '%';
      if (it.tipo === 'img') { n.style.width = it.w * 100 + '%'; n.style.height = it.h * 100 + '%'; }
      else { n.style.fontSize = Math.max(8, it.tam * H) + 'px'; n.style.color = it.cor; }
    }
    function criarNo(it) {
      var n;
      if (it.tipo === 'img') {
        n = el('div'); var im = el('img', { src: it.url, alt: '', draggable: 'false' });
        im.style.cssText = 'width:100%;height:100%;display:block;pointer-events:none;-webkit-user-drag:none';
        n.appendChild(im);
      } else {
        n = el('div', { text: it.texto || '' });
        n.style.cssText = 'font-family:var(--fonte-mao);white-space:pre;line-height:1.3;padding:2px 6px;min-width:12px;min-height:1em;outline:0'; /* a fonte à mão do site (o quadro fica fora das páginas de papiro, então não herdava) */
      }
      n.setAttribute('data-item', it.id);
      n.style.position = 'absolute'; n.style.boxSizing = 'border-box'; n.style.touchAction = 'none';
      camada.appendChild(n); posicionarItem(it);
      return n;
    }
    function montarItens() { camada.textContent = ''; dados.itens.forEach(criarNo); pintarSelecao(); }
    function pintarSelecao() {
      [].forEach.call(camada.children, function (n) {
        var eh = selecionado && n.getAttribute('data-item') === selecionado.id;
        n.style.outline = eh && n !== editando ? '3px solid #1F5FA3' : (n === editando ? '1px solid #1F5FA3' : '0');
        var alca = n.querySelector('[data-alca]');
        if (eh && selecionado.tipo === 'img' && !alca) {
          alca = el('span', { 'data-alca': '1' });
          alca.style.cssText = 'position:absolute;right:-12px;bottom:-12px;width:24px;height:24px;border:3px solid #1F5FA3;background:transparent;box-sizing:border-box;cursor:nwse-resize;touch-action:none';
          n.appendChild(alca);
        } else if (alca && !(eh && selecionado.tipo === 'img')) alca.remove();
      });
      contexto.textContent = '';
      if (!selecionado) return;
      contexto.appendChild(btn('Menor', function () { escalar(1 / 1.15); }));
      contexto.appendChild(btn('Maior', function () { escalar(1.15); }));
      contexto.appendChild(btn('Para trás', function () { ordem(false); }));
      contexto.appendChild(btn('Para a frente', function () { ordem(true); }));
      contexto.appendChild(discreto('Apagar', function () { apagarItem(selecionado); }));
    }
    function selecionar(it) { selecionado = it; pintarSelecao(); }
    function escalar(k) {
      var it = selecionado; if (!it) return;
      if (it.tipo === 'img') {
        var cx = it.x + it.w / 2, cy = it.y + it.h / 2, w = Math.max(0.04, Math.min(3, it.w * k)), h = it.h * (w / it.w);
        it.w = w; it.h = h; it.x = cx - w / 2; it.y = cy - h / 2;
      } else it.tam = Math.max(0.015, Math.min(0.4, it.tam * k));
      posicionarItem(it); salvar();
    }
    function ordem(frente) {
      var it = selecionado; if (!it) return;
      dados.itens = dados.itens.filter(function (x) { return x !== it; });
      if (frente) dados.itens.push(it); else dados.itens.unshift(it);
      var n = noDe(it); if (frente) camada.appendChild(n); else camada.insertBefore(n, camada.firstChild);
      salvar();
    }
    function apagarItem(it) {
      if (!it) return;
      dados.itens = dados.itens.filter(function (x) { return x !== it; });
      var n = noDe(it); if (n) { if (n === editando) editando = null; n.remove(); }
      if (it.tipo === 'img' && it.arq) C.storage.from('site').remove([it.arq]);
      if (selecionado === it) selecionar(null);
      salvar();
    }

    function novaImagem(arq) {
      if (!arq || !/^image\//.test(arq.type)) return;
      avisar('Colocando a imagem...', true);
      var endereco = URL.createObjectURL(arq), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(endereco); avisar('Não consegui abrir essa imagem.'); };
      im.onload = function () {
        var k = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(endereco);
        var png = arq.type === 'image/png', tipo = png ? 'image/png' : 'image/jpeg';
        c.toBlob(function (blob) {
          if (!blob) { avisar('Não consegui preparar a imagem.'); return; }
          var caminho = 'quadro-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + (png ? '.png' : '.jpg');
          C.storage.from('site').upload(caminho, blob, { contentType: tipo, upsert: false }).then(function (r) {
            if (r.error) { avisar('Não consegui guardar a imagem: ' + P.traduzErro(r.error.message)); return; }
            var w = 0.45, h = w * (c.height / c.width) * PROPORCAO;
            if (h > 0.8) { w *= 0.8 / h; h = 0.8; }
            var it = { id: novoId(), tipo: 'img', arq: caminho, url: C.storage.from('site').getPublicUrl(caminho).data.publicUrl, x: (1 - w) / 2, y: (1 - h) / 2, w: w, h: h };
            dados.itens.push(it); criarNo(it); avisar('');
            ferr = 'mao'; pintarFerr(); selecionar(it); salvar();
          });
        }, tipo, 0.88);
      };
      im.src = endereco;
    }
    var aoColar = function (e) {
      if (editando) return;
      var its = (e.clipboardData && e.clipboardData.items) || [], achou = false;
      for (var i = 0; i < its.length; i++) if (its[i].kind === 'file' && /^image\//.test(its[i].type)) { novaImagem(its[i].getAsFile()); achou = true; }
      if (achou) e.preventDefault();
    };
    document.addEventListener('paste', aoColar);

    function editar(it) {
      pararEdicao();
      var n = noDe(it); if (!n) return;
      editando = n; selecionado = it;
      n.setAttribute('contenteditable', 'true'); n.style.webkitUserSelect = 'text'; n.style.userSelect = 'text'; n.style.cursor = 'text';
      pintarSelecao();
      n.focus({ preventScroll: true });
      var faixa = document.createRange(); faixa.selectNodeContents(n); faixa.collapse(false);
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(faixa);
      n.oninput = function () { it.texto = n.innerText.replace(/\n$/, ''); salvar(); };
    }
    function pararEdicao() {
      var n = editando; if (!n) return;
      editando = null;
      n.removeAttribute('contenteditable'); n.style.webkitUserSelect = ''; n.style.userSelect = ''; n.style.cursor = ''; n.oninput = null; n.blur();
      var it = dados.itens.filter(function (x) { return x.id === n.getAttribute('data-item'); })[0];
      if (it) { it.texto = n.innerText.replace(/\n$/, ''); if (!it.texto.trim()) { apagarItem(it); return; } n.textContent = it.texto; }
      pintarSelecao(); salvar();
    }
    function novoTexto(p) {
      var it = { id: novoId(), tipo: 'txt', texto: '', x: p[0], y: p[1], tam: 0.045, cor: cores.texto };
      dados.itens.push(it); criarNo(it); editar(it);
    }

    /* ---------- toque ---------- */
    var atual = null, apagou = null, arrasto = null, viuCaneta = false;
    function pontoDe(e) { var r = folha.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 10000) / 10000, Math.round((e.clientY - r.top) / r.height * 10000) / 10000]; }
    function itemDe(alvo) {
      var n = alvo && alvo.closest ? alvo.closest('[data-item]') : null; if (!n) return null;
      return dados.itens.filter(function (x) { return x.id === n.getAttribute('data-item'); })[0] || null;
    }
    function apagarEm(e) {
      var r = folha.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, raio = 14;
      var tira = dados.tracos.filter(function (s) {
        for (var i = 0; i < s.p.length; i++) {
          var ax = s.p[i][0] * W, ay = s.p[i][1] * H, bx = ax, by = ay;
          if (i + 1 < s.p.length) { bx = s.p[i + 1][0] * W; by = s.p[i + 1][1] * H; }
          var dx = bx - ax, dy = by - ay, t = dx || dy ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))) : 0;
          if (Math.hypot(x - (ax + t * dx), y - (ay + t * dy)) < raio + (s.t === 'm' ? s.w * W / 2 : 0)) return true;
        }
        return false;
      });
      if (!tira.length) return;
      dados.tracos = dados.tracos.filter(function (s) { return tira.indexOf(s) < 0; });
      apagou = (apagou || []).concat(tira); repintar();
    }
    area.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    /* dedos: dois = pinça (zoom e arrasto da folha); com zoom, um dedo fora de um item (ou com a caneta em uso) arrasta a folha */
    var toques = {}, pinca = null, gestoPinca = false, mao = null;
    function largarTudo() { /* o segundo dedo desceu: o que o primeiro começou não vale */
      if (atual) {
        if (atual.laser) lasers = lasers.filter(function (x) { return x !== atual; });
        else if (atual.borracha) { dados.tracos = dados.tracos.concat(apagou || []); apagou = null; }
        atual = null; repintar();
      }
      if (arrasto) { if (arrasto.mexeu) salvar(); arrasto = null; }
      mao = null;
    }
    function comecarPinca() {
      var ids = Object.keys(toques), a = toques[ids[0]], b = toques[ids[1]], ar = area.getBoundingClientRect();
      pinca = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, cx: (a.x + b.x) / 2 - ar.left, cy: (a.y + b.y) / 2 - ar.top }; gestoPinca = true;
    }
    area.addEventListener('wheel', function (e) {
      e.preventDefault();
      var ar = area.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) zoomPor(Math.exp(-e.deltaY / 120), e.clientX - ar.left, e.clientY - ar.top);
      else if (zoom > 1) arrastarFolha(-e.deltaX, -e.deltaY);
    }, { passive: false });
    area.addEventListener('pointerdown', function (e) {
      if (!carregado) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.pointerType === 'pen') viuCaneta = true;
      if (editando && editando.contains(e.target)) return; /* dentro do texto que está sendo escrito: o toque é do texto */
      e.preventDefault();
      var it = itemDe(e.target);
      if (e.pointerType === 'touch') {
        toques[e.pointerId] = { x: e.clientX, y: e.clientY };
        if (Object.keys(toques).length >= 2) { largarTudo(); comecarPinca(); return; }
        if (gestoPinca) return;
        var risca = ferr !== 'mao' && ferr !== 'texto';
        if (zoom > 1 && ((risca && viuCaneta) || (ferr === 'mao' && !it))) {
          if (ferr === 'mao') { pararEdicao(); selecionar(null); }
          mao = { id: e.pointerId, x: e.clientX, y: e.clientY };
          try { area.setPointerCapture(e.pointerId); } catch (x) { /* ok */ }
          return;
        }
      }
      if (ferr === 'texto') {
        if (it && it.tipo === 'txt') editar(it); else if (editando) pararEdicao(); else novoTexto(pontoDe(e));
        return;
      }
      if (ferr === 'mao') {
        pararEdicao();
        if (!it) { selecionar(null); return; }
        selecionar(it);
        arrasto = { id: e.pointerId, it: it, x: e.clientX, y: e.clientY, alca: !!(e.target.getAttribute && e.target.getAttribute('data-alca')), mexeu: false };
        try { area.setPointerCapture(e.pointerId); } catch (x) { /* ok */ }
        return;
      }
      if (e.pointerType === 'touch' && viuCaneta) return; /* com a caneta em uso, a mão apoiada na tela não risca */
      try { area.setPointerCapture(e.pointerId); } catch (x) { /* ok */ }
      var p = pontoDe(e);
      if (ferr === 'borracha') { apagou = []; atual = { borracha: true, id: e.pointerId }; apagarEm(e); return; }
      if (ferr === 'laser') { atual = { laser: true, id: e.pointerId, p: [p], fim: 0 }; lasers.push(atual); animarLaser(); return; }
      atual = { t: ferr === 'marca' ? 'm' : 'c', c: cores[ferr], w: ferr === 'marca' ? 0.022 : 0.0028, p: [p], id: e.pointerId };
      desenhar(atual);
    });
    area.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' && toques[e.pointerId]) {
        toques[e.pointerId].x = e.clientX; toques[e.pointerId].y = e.clientY;
        var ids = Object.keys(toques);
        if (pinca && ids.length >= 2) {
          var a = toques[ids[0]], b = toques[ids[1]], ar = area.getBoundingClientRect();
          var d = Math.hypot(a.x - b.x, a.y - b.y) || 1, cx = (a.x + b.x) / 2 - ar.left, cy = (a.y + b.y) / 2 - ar.top;
          esq += cx - pinca.cx; cima += cy - pinca.cy;
          zoomPor(d / pinca.d, cx, cy);
          pinca.d = d; pinca.cx = cx; pinca.cy = cy;
          return;
        }
      }
      if (mao && mao.id === e.pointerId) { arrastarFolha(e.clientX - mao.x, e.clientY - mao.y); mao.x = e.clientX; mao.y = e.clientY; return; }
      if (arrasto && arrasto.id === e.pointerId) {
        var it = arrasto.it, dx = (e.clientX - arrasto.x) / W, dy = (e.clientY - arrasto.y) / H;
        if (!arrasto.mexeu && Math.abs(e.clientX - arrasto.x) + Math.abs(e.clientY - arrasto.y) < 3) return;
        arrasto.mexeu = true; arrasto.x = e.clientX; arrasto.y = e.clientY;
        if (arrasto.alca) { var w = Math.max(0.04, it.w + dx); it.h = it.h * (w / it.w); it.w = w; }
        else { it.x += dx; it.y += dy; }
        posicionarItem(it); return;
      }
      if (!atual || atual.id !== e.pointerId) return;
      var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; if (!evs.length) evs = [e];
      evs.forEach(function (ev) {
        if (atual.borracha) { apagarEm(ev); return; }
        var p = pontoDe(ev), ult = atual.p[atual.p.length - 1];
        if (Math.abs(p[0] - ult[0]) < 0.0004 && Math.abs(p[1] - ult[1]) < 0.0004) return;
        atual.p.push(p); if (!atual.laser) trecho(atual, ult, p);
      });
    });
    function soltar(e) {
      if (e.pointerType === 'touch') {
        delete toques[e.pointerId];
        var resto = Object.keys(toques).length;
        if (resto < 2) pinca = null;
        if (!resto) gestoPinca = false;
      }
      if (mao && mao.id === e.pointerId) { mao = null; return; }
      if (arrasto && arrasto.id === e.pointerId) { if (arrasto.mexeu) salvar(); arrasto = null; return; }
      if (!atual || atual.id !== e.pointerId) return;
      if (atual.laser) atual.fim = Date.now();
      else if (atual.borracha) { if (apagou && apagou.length) { pilha.push({ a: 'del', ss: apagou }); salvar(); } apagou = null; }
      else { delete atual.id; dados.tracos.push(atual); pilha.push({ a: 'add', s: atual }); if (pilha.length > 100) pilha.shift(); salvar(); }
      atual = null;
    }
    area.addEventListener('pointerup', soltar);
    area.addEventListener('pointercancel', soltar);
    var aoTeclar = function (e) {
      if (editando) { if (e.key === 'Escape') pararEdicao(); return; }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selecionado) { e.preventDefault(); apagarItem(selecionado); }
      else if (e.key === 'z' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); desfazer(); }
      else if (e.key === 'ArrowRight' || e.code === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); irPara(pag + 1); }
      else if (e.key === 'ArrowLeft' || e.code === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); irPara(pag - 1); }
    };
    window.addEventListener('keydown', aoTeclar, true);
    /* o teclado (setas) só chega à página quando um campo de verdade tem o foco: um campo invisível, só de leitura e sem teclado na tela, fica com ele; não pinta nada no iPad */
    var teclado = el('input'); teclado.readOnly = true; teclado.setAttribute('inputmode', 'none'); teclado.setAttribute('aria-hidden', 'true'); teclado.tabIndex = -1;
    teclado.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;border:0;padding:0;margin:0;outline:0;pointer-events:none;caret-color:transparent';
    tela.appendChild(teclado);
    var pegarFoco = function () { var a = document.activeElement; if (fechado || editando || (a && a !== document.body && a !== teclado && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return; if (a !== teclado) teclado.focus({ preventScroll: true }); };
    window.addEventListener('pointerup', function () { setTimeout(pegarFoco, 0); });
    setTimeout(pegarFoco, 300);

    /* ---------- guardar ---------- */
    function salvar() { if (!carregado) return; pendente = true; clearTimeout(esperaSalvar); esperaSalvar = setTimeout(gravarAgora, 900); }
    function gravarAgora() {
      clearTimeout(esperaSalvar);
      if (!pendente) return Promise.resolve();
      pendente = false;
      var qual = ID;
      return C.from('quadros').upsert({ id: qual, dados: dados, atualizado_em: new Date().toISOString() }).then(function (r) {
        if (r.error) { pendente = true; avisar('Não consegui guardar o quadro: ' + P.traduzErro(r.error.message)); }
      });
    }
    function fechar() {
      pararEdicao(); gravarAgora(); fechado = true;
      window.removeEventListener('resize', aoRedimensionar); document.removeEventListener('paste', aoColar); window.removeEventListener('keydown', aoTeclar, true);
      document.body.style.overflow = overflowAntes; tela.remove();
      if (o.voltar) o.voltar();
    }
    window.addEventListener('pagehide', function () { if (!fechado) gravarAgora(); });

    /* ---------- telas ---------- */
    function pintarTelas() { contador.textContent = (pag + 1) + ' / ' + ordem.length; bAnt.style.opacity = pag > 0 ? '1' : '.3'; bProx.style.opacity = pag < ordem.length - 1 ? '1' : '.3'; }
    function mostrar() {
      ID = ordem[pag]; dados = telas[ID] || (telas[ID] = { itens: [], tracos: [] });
      pilha = []; lasers = []; atual = null; arrasto = null; selecionado = null; editando = null;
      if (zoom !== 1) { zoom = 1; medir(); }
      montarItens(); repintar(); pintarTelas();
    }
    function ajustarATela() { /* tudo o que está escrito nesta tela passa a caber inteiro nela: encolhe o texto e as distâncias na mesma proporção */
      if (!carregado) return; pararEdicao();
      var ts = dados.itens.filter(function (i) { return i.tipo === 'txt'; });
      if (!ts.length) return;
      var topo = Math.min.apply(null, ts.map(function (i) { return i.y; })), fundo = Math.max.apply(null, ts.map(function (i) { return i.y + i.tam * 1.35; })), alvo = 0.9;
      if (fundo <= alvo) { avisar('Já cabe na tela.'); setTimeout(function () { avisar(''); }, 2000); return; }
      var k = (alvo - topo) / (fundo - topo);
      ts.forEach(function (i) { i.y = topo + (i.y - topo) * k; i.tam = Math.max(0.015, i.tam * k); });
      montarItens(); salvar();
    }
    function irPara(i) {
      if (!carregado || i < 0 || i >= ordem.length || i === pag) return;
      pararEdicao(); gravarAgora();
      pag = i; mostrar();
    }
    function salvarOrdem() {
      C.from('quadros').upsert({ id: IND, dados: { ordem: ordem }, atualizado_em: new Date().toISOString() }).then(function (r) { if (r.error) avisar('Não consegui guardar as telas: ' + P.traduzErro(r.error.message)); });
    }
    function novaTela() {
      if (!carregado) return;
      pararEdicao(); gravarAgora();
      var id = PFX + 't' + novoId(); telas[id] = { itens: [], tracos: [] };
      ordem.splice(pag + 1, 0, id); pag += 1; salvarOrdem(); mostrar();
      pendente = true; gravarAgora();
    }
    function apagarTela() {
      if (!carregado) return;
      if (!confirm('Apagar esta tela inteira (a ' + (pag + 1) + ' de ' + ordem.length + ')? Não dá para desfazer.')) return;
      pararEdicao(); clearTimeout(esperaSalvar); pendente = false;
      var arquivos = dados.itens.filter(function (x) { return x.tipo === 'img' && x.arq; }).map(function (x) { return x.arq; });
      if (arquivos.length) C.storage.from('site').remove(arquivos);
      var id = ID;
      if (ordem.length === 1) { telas[id] = { itens: [], tracos: [] }; mostrar(); pendente = true; gravarAgora(); return; }
      delete telas[id]; ordem.splice(pag, 1); if (pag >= ordem.length) pag = ordem.length - 1;
      C.from('quadros').delete().eq('id', id).then(function () {});
      salvarOrdem(); mostrar();
    }

    pintarFerr(); medir(); pintarTelas();
    (PFX ? C.from('quadros').select('id,dados').like('id', PFX + '%') : C.from('quadros').select('id,dados').not('id', 'like', '%:%')).then(function (r) {
      carregado = true;
      if (r.error) { avisar('Não consegui abrir o quadro guardado: ' + P.traduzErro(r.error.message), true); return; }
      avisar('');
      var linhas = {};
      (r.data || []).forEach(function (l) { linhas[l.id] = l.dados || {}; });
      var od = linhas[IND] && linhas[IND].ordem;
      if (Array.isArray(od) && od.length) ordem = od.filter(function (id) { return id === PRIM || linhas[id]; });
      if (!ordem.length) ordem = [PRIM];
      ordem.forEach(function (id) {
        var d = linhas[id] || {};
        telas[id] = { itens: Array.isArray(d.itens) ? d.itens : [], tracos: Array.isArray(d.tracos) ? d.tracos : [] };
        telas[id].itens.forEach(function (x) { if (x.tipo === 'img' && x.url) { new Image().src = x.url; } }); /* já deixa as imagens de todas as telas prontas, para passar sem esperar */
      });
      pag = 0; mostrar();
    });
  }

  /* miniatura de uma tela (para a lista de apresentações): a mesma folha, pequena, só para olhar */
  function miniatura(d) {
    d = d || {};
    var folha = el('div'); folha.style.cssText = 'position:relative;aspect-ratio:' + PROPORCAO + ';background:var(--papiro-fundo,#e6d3a0);border:1px solid var(--azul-egipcio-claro,#1F5FA3);overflow:hidden;box-sizing:border-box';
    var textos = [];
    (Array.isArray(d.itens) ? d.itens : []).forEach(function (it) {
      var n;
      if (it.tipo === 'img') { n = el('img', { src: it.url, alt: '', loading: 'lazy' }); n.style.width = it.w * 100 + '%'; n.style.height = it.h * 100 + '%'; }
      else { n = el('div', { text: it.texto || '' }); n.style.cssText = 'font-family:var(--fonte-mao);white-space:pre;line-height:1.3;color:' + it.cor; textos.push([n, it.tam]); }
      n.style.position = 'absolute'; n.style.left = it.x * 100 + '%'; n.style.top = it.y * 100 + '%'; n.style.pointerEvents = 'none';
      folha.appendChild(n);
    });
    var cv = el('canvas'); cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none';
    folha.appendChild(cv);
    var tracos = Array.isArray(d.tracos) ? d.tracos : [];
    function pintar() {
      var w = folha.clientWidth, h = folha.clientHeight; if (!w) return;
      textos.forEach(function (t) { t[0].style.fontSize = Math.max(2, t[1] * h) + 'px'; });
      var k = Math.max(1, window.devicePixelRatio || 1); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
      var g = cv.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
      tracos.forEach(function (s) {
        g.globalAlpha = s.t === 'm' ? 0.5 : 1; g.strokeStyle = s.c; g.fillStyle = s.c; g.lineWidth = Math.max(0.6, s.w * cv.width);
        g.beginPath();
        if (s.p.length === 1) { g.arc(s.p[0][0] * cv.width, s.p[0][1] * cv.height, g.lineWidth / 2, 0, 7); g.fill(); return; }
        g.moveTo(s.p[0][0] * cv.width, s.p[0][1] * cv.height);
        for (var i = 1; i < s.p.length; i++) g.lineTo(s.p[i][0] * cv.width, s.p[i][1] * cv.height);
        g.stroke();
      });
    }
    if (window.ResizeObserver) new ResizeObserver(pintar).observe(folha); else setTimeout(pintar, 0);
    return folha;
  }

  window.Quadro = { abrir: abrir, miniatura: miniatura };
})();
