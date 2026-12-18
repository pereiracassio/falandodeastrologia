/* Transcrever falas de um vídeo: tudo no navegador (modelo Whisper), sem servidor. window.Transcricao.montar() devolve o bloco pronto. */
(function () {
  var P = window.portal, el = P.el;
    function mmss(t) { t = Math.max(0, Math.floor(t || 0)); var h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60, d = function (n) { return (n < 10 ? '0' : '') + n; }; return (h ? h + ':' : '') + d(m) + ':' + d(s); }

    var reconhecedor = null;
    function carregarModelo(aviso) {
      if (reconhecedor) return reconhecedor;
      reconhecedor = import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3').then(function (T) {
        var opcoes = { progress_callback: function (p) { if (p && p.status === 'progress' && p.total) aviso('Baixando o modelo (só na primeira vez): ' + Math.round(p.loaded * 100 / p.total) + '%'); } };
        if (navigator.gpu) opcoes.device = 'webgpu';
        return T.pipeline('automatic-speech-recognition', 'Xenova/whisper-base', opcoes);
      });
      reconhecedor.catch(function () { reconhecedor = null; });
      return reconhecedor;
    }
    /* 1ª tentativa: decodificar o arquivo todo (rápido). Se o aparelho não consegue (vídeo grande ou HEVC), 2ª: tocar o vídeo mudo e captar o áudio enquanto toca */
    function descer(dados, taxa) {
      if (taxa === 16000) return dados;
      var razao = taxa / 16000, n = Math.floor(dados.length / razao), saida = new Float32Array(n);
      for (var i = 0; i < n; i++) { var p = i * razao, a = Math.floor(p), b = Math.min(a + 1, dados.length - 1), f = p - a; saida[i] = dados[a] * (1 - f) + dados[b] * f; }
      return saida;
    }
    function lerTocando(arquivo, aviso) {
      return new Promise(function (ok, erro) {
        var Ctx = window.AudioContext || window.webkitAudioContext, ctx = new Ctx(), v = document.createElement('video');
        v.src = URL.createObjectURL(arquivo); v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
        var pedacos = [], proc = ctx.createScriptProcessor(4096, 1, 1), fonte;
        try { fonte = ctx.createMediaElementSource(v); } catch (e) { erro(e); return; }
        proc.onaudioprocess = function (e) { pedacos.push(new Float32Array(e.inputBuffer.getChannelData(0))); };
        fonte.connect(proc); proc.connect(ctx.destination); /* a saída fica em silêncio: não sai som */
        v.addEventListener('timeupdate', function () { aviso('Lendo o áudio: ' + mmss(v.currentTime) + ' de ' + mmss(v.duration || 0)); });
        v.addEventListener('ended', function () {
          proc.disconnect(); fonte.disconnect(); var total = 0; pedacos.forEach(function (p) { total += p.length; });
          var tudo = new Float32Array(total), pos = 0; pedacos.forEach(function (p) { tudo.set(p, pos); pos += p.length; });
          var taxa = ctx.sampleRate; ctx.close(); URL.revokeObjectURL(v.src); ok(descer(tudo, taxa));
        });
        v.addEventListener('error', function () { erro(new Error('o aparelho não abriu este vídeo')); });
        if (ctx.state === 'suspended') ctx.resume();
        var t = v.play(); if (t && t.catch) t.catch(function () { erro(new Error('o aparelho não deixou tocar o vídeo')); });
      });
    }
    function lerAudio(arquivo, aviso) {
      return arquivo.arrayBuffer().then(function (buf) {
        var Ctx = window.AudioContext || window.webkitAudioContext, ctx = new Ctx({ sampleRate: 16000 });
        return new Promise(function (ok, erro) { var p = ctx.decodeAudioData(buf, ok, erro); if (p && p.catch) p.catch(erro); }).then(function (a) {
          var c0 = a.getChannelData(0);
          if (a.numberOfChannels < 2) return c0;
          var c1 = a.getChannelData(1), m = new Float32Array(c0.length);
          for (var i = 0; i < m.length; i++) m[i] = (c0[i] + c1[i]) / 2;
          return m;
        });
      }).catch(function () { aviso('Lendo o áudio enquanto o vídeo toca...'); return lerTocando(arquivo, aviso); });
    }

  function montar() {
      var cartao = el('div', { class: 'portal-cartao', style: 'margin-top:12px' });
      var escolher = el('input', { type: 'file', accept: 'video/*,audio/*', style: 'display:none' });
      var botao = el('button', { type: 'button', class: 'portal-btn', text: 'Escolher o vídeo' });
      var msg = el('p', { class: 'portal-msg' });
      var saida = el('div');
      botao.addEventListener('click', function () { escolher.click(); });
      escolher.addEventListener('change', function () {
        var arq = escolher.files && escolher.files[0]; if (!arq) return;
        saida.textContent = ''; botao.disabled = true;
        var aviso = function (t) { P.mensagem(msg, t); };
        aviso('Lendo o áudio do vídeo...');
        lerAudio(arq, aviso).then(function (audio) {
          aviso('Preparando o modelo...');
          return carregarModelo(aviso).then(function (rec) {
            aviso('Transcrevendo... (a tela não pode apagar)');
            return rec(audio, { language: 'portuguese', task: 'transcribe', return_timestamps: true, chunk_length_s: 30, stride_length_s: 5 });
          });
        }).then(function (r) {
          var linhas = (r.chunks || []).map(function (c) { return mmss(c.timestamp && c.timestamp[0]) + '  ' + String(c.text || '').trim(); }).filter(function (l) { return l.length > 6; });
          var texto = linhas.join('\n');
          P.mensagem(msg, linhas.length ? '' : 'Não achei fala no vídeo.');
          if (!linhas.length) return;
          var area = el('textarea', { rows: '12' }); area.value = texto;
          var copiar = el('button', { type: 'button', class: 'portal-btn', text: 'Copiar tudo' });
          copiar.addEventListener('click', function () {
            (navigator.clipboard ? navigator.clipboard.writeText(texto) : Promise.reject()).then(function () { P.mensagem(msg, 'Copiado.', 'ok'); }, function () { area.select(); P.mensagem(msg, 'Selecionei o texto: copie.', 'ok'); });
          });
          var baixar = el('button', { type: 'button', class: 'portal-btn-sec portal-btn', text: 'Baixar .txt' });
          baixar.addEventListener('click', function () {
            var a = el('a', { href: URL.createObjectURL(new Blob([texto], { type: 'text/plain' })), download: 'falas.txt' }); document.body.appendChild(a); a.click(); a.remove();
          });
          saida.appendChild(area); saida.appendChild(el('div', { class: 'portal-topo', style: 'margin-top:12px' }, [copiar, baixar]));
        }).catch(function (e) {
          P.mensagem(msg, 'Não consegui: ' + (e && e.message ? e.message : 'o navegador não leu o áudio deste vídeo (pode ser grande demais).'), 'erro');
        }).then(function () { botao.disabled = false; escolher.value = ''; });
      });
      cartao.appendChild(botao); cartao.appendChild(escolher); cartao.appendChild(msg); cartao.appendChild(saida);
    return cartao;
  }
  window.Transcricao = { montar: montar };
})();
