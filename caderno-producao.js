/* PRODUÇÃO do CADERNO (admin-caderno.html): o código COMPLETO da tela de Produção (admin-producao.html), encaixado nas duas páginas do caderno.
   Série: informações à esquerda e vídeos à direita. Vídeo: o editor inteiro (título, capa, datas, etapas, roteiro, texto, tags, cards, blog) à esquerda e
   os cortes à direita. Corte: o editor do corte à esquerda e os cortes do vídeo à direita. CÓPIA da tela de antes: mexeu lá, mexa aqui (ou una as duas). */
window.ProducaoCaderno = function (ctx) {
    var P = ctx.P, el = P.el, C = ctx.C, app = ctx.app;
    var nomeAdmin = '', nos = null;
    var DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
    var DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    var MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    var ETAPAS = [['roteiro_ok', 'Roteiro'], ['gravado', 'Gravação'], ['editado', 'E. grossa'], ['edicao_fina', 'E. fina'], ['capa', 'Capa'], ['seo_ok', 'SEO'], ['no_ar', 'Membros'], ['publico_ok', 'Público'], ['cortes_feitos', 'Cortes'], ['blog_ok', 'Blog']];
    /* Público só existe no vídeo marcado como público; Capa se marca sozinha (tem foto = feita) */
    /* vídeo curto: roteiro, gravação, edição, capa, SEO e onde foi postado (YouTube Shorts, Instagram, TikTok) */
    var ETAPAS_CURTO = [['roteiro_ok', 'Roteiro'], ['gravado', 'Gravação'], ['editado', 'Edição'], ['capa', 'Capa'], ['seo_ok', 'SEO'], ['shorts', 'YouTube Shorts'], ['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['blog_ok', 'Blog']];
    var etapasLista = function (v) { return curtoDe(v) ? ETAPAS_CURTO : ETAPAS; };
    function etapasDoVideo(v) { if (curtoDe(v)) return ETAPAS_CURTO; return ETAPAS.filter(function (e) { return e[0] !== 'publico_ok' || (v.acesso || 'publico') !== 'membros'; }); }
    /* Público se marca sozinho: já está para os membros (link do YouTube) e chegou o dia marcado para ficar público */
    function etapaDoVideoFeita(v, k) { return k === 'capa' ? !!v.capa_url : k === 'publico_ok' ? !!(v.no_ar && v.data_publico && v.data_publico <= iso(new Date())) : !!v[k]; }
    /* a linha que separa a descrição dos capítulos no YouTube: 51 traços longos, do tamanho certinho da descrição */
    var LINHA_DESCRICAO = '———————————————————————————————————————————————————';
    /* parte fixa de todo vídeo (atendimentos e apoio ao canal), a linha, Capítulos e o 00:00. Em cima fica o espaço para o texto do vídeo. */
    var BLOCO_FIXO_DESCRICAO = '✨ Atendimentos e Consultas Astrológicas\nEstude comigo ou agende Mapa Natal Clássico, Revolução Solar, Previsões Astrológicas em https://falandodeastrologia.com.br\n\n💎 Apoie o Canal\n• Contribuição via Pix: cassiofalandodeastrologia@gmail.com\n• Torne-se Membro do Canal: confira os níveis e benefícios 👉 https://youtu.be/pNtRwLHb1us?is=r-XY9_GwyXppsACF\n';
    /* o texto fixo pode ser editado em Configurações ("Texto fixo dos vídeos", site_config.prod_texto_fixo); sem nada salvo lá vale o de cima */
    var TEXTO_FIXO = BLOCO_FIXO_DESCRICAO;
    var TEXTO_FIXO_CURTO = ''; /* texto fixo dos vídeos curtos (Configurações → Produção, site_config.prod_texto_fixo_curto) */
    function fimDescricao() { var f = String(TEXTO_FIXO || '').replace(/\s+$/, ''); return '\n\n' + (f ? f + '\n\n' : '') + LINHA_DESCRICAO + '\nCapítulos\n00:00 Início\n'; }
    /* lê uma nota do Notas da Apple (colada) e separa: título (1ª linha), roteiro em blocos ("Bloco N: ..."), texto do YouTube (depois da 1ª linha de traços até "Cards"), cards e tags */
    function lerNotaDoNotas(bruto) {
      var linhas = String(bruto || '').replace(/\r/g, '').split('\n');
      var ehTraco = function (l) { return /^\s*[—–\-─_=]{10,}\s*$/.test(l); };
      var i0 = 0; while (i0 < linhas.length && !linhas[i0].trim()) i0++;
      var titulo = (linhas[i0] || '').trim(), resto = linhas.slice(i0 + 1);
      var iSep = -1; for (var k = 0; k < resto.length; k++) if (ehTraco(resto[k])) { iSep = k; break; }
      var roteiroLinhas = iSep >= 0 ? resto.slice(0, iSep) : resto, depois = iSep >= 0 ? resto.slice(iSep + 1) : [];
      /* roteiro: cada "Bloco N: nome" começa um bloco */
      var blocos = [], atual = null, antes = [];
      roteiroLinhas.forEach(function (l) {
        if (/^\s*bloco\s*\d+\s*[:.\-–—]/i.test(l)) { atual = { nome: l.replace(/^\s*bloco\s*\d+\s*[:.\-–—]\s*/i, '').trim(), linhas: [] }; blocos.push(atual); }
        else if (atual) atual.linhas.push(l); else antes.push(l);
      });
      var limpa = function (arr) { return arr.join('\n').replace(/^\s+|\s+$/g, '').replace(/\n{3,}/g, '\n\n'); };
      var textoBloco = function (b) { var c = limpa(b.linhas); return (b.nome ? b.nome + (c ? '\n\n' : '') : '') + c; };
      var roteiro = null, roteiroBlocos = null;
      if (blocos.length) {
        var tb = blocos.map(textoBloco), pre = limpa(antes);
        if (pre) tb[0] = pre + '\n\n' + tb[0];
        if (tb.length === 1) roteiroBlocos = { gancho: tb[0], blocos: [''], conclusao: '' };
        else if (tb.length === 2) roteiroBlocos = { gancho: tb[0], blocos: [tb[1]], conclusao: '' };
        else roteiroBlocos = { gancho: tb[0], blocos: tb.slice(1, -1), conclusao: tb[tb.length - 1] };
      } else roteiro = limpa(roteiroLinhas);
      /* texto do YouTube: da linha de traços até "Cards"; cards: linhas de minutagem logo depois; tags: o parágrafo seguinte */
      var iCards = -1; for (var c = 0; c < depois.length; c++) if (/^\s*cards?\s*:?\s*$/i.test(depois[c])) { iCards = c; break; }
      var textoYT = limpa(iCards >= 0 ? depois.slice(0, iCards) : depois), cards = '', tags = '';
      if (iCards >= 0) {
        var apos = depois.slice(iCards + 1), j = 0;
        while (j < apos.length && !apos[j].trim()) j++;
        var cl = []; while (j < apos.length && apos[j].trim()) { cl.push(apos[j].trim()); j++; }
        cards = cl.join('\n');
        tags = limpa(apos.slice(j));
      } else { /* sem "Cards": as tags são o último parágrafo com várias vírgulas e sem # */
        var paras = textoYT.split(/\n\s*\n/), ult = paras[paras.length - 1] || '';
        if ((ult.match(/,/g) || []).length >= 3 && ult.indexOf('#') < 0) { tags = ult.trim(); textoYT = paras.slice(0, -1).join('\n\n').trim(); }
      }
      tags = tags.replace(/\s*\n\s*/g, ' ').replace(/[,\s]+$/, '');
      return { titulo: titulo, roteiro: roteiro, roteiroBlocos: roteiroBlocos, texto: textoYT, cards: cards, tags: tags };
    }
    /* etapas de cada corte, na ordem: cortar, legendar, SEO e, no fim, onde foi postado */
    var ETAPAS_CORTE = [['legenda_ok', 'Legenda'], ['seo_ok', 'SEO'], ['shorts', 'YouTube Shorts'], ['instagram', 'Instagram'], ['tiktok', 'TikTok']];

    var series = [], videos = [], cortes = [];
    var rolarParaFimDaLista = false; /* ao voltar de um vídeo, a lista abre no fim (onde ficam os vídeos mais novos) */
    var forcarAbaSerie = null; /* pedido direto de "abrir a lista de vídeos" (barra do vídeo): vale na próxima tela da série, sem depender de mais nada */
    var abaSerie = 'serie', abaSerieDe = null; /* dentro da série: 'serie' (informações) ou 'videos' (lista de vídeos), e de qual série */
    var corteAberto = null; /* corte que está aberto para editar (começa no último) */
    var abaVideo = 'video', abaVideoDe = null; /* dentro do vídeo: 'video' ou 'cortes' (e de qual vídeo) */
    var aba = 'hoje', serieAberta = null, videoAberto = null; /* serieAberta: id, 'soltos' ou null */
    

    /* ---------- horas planetárias: sugestão dos horários de Júpiter ----------
       Mesmo cálculo da ferramenta Horas do Astro Hellenic (nascer e pôr do sol arredondados ao minuto, 12 horas de dia e 12 de noite,
       ordem caldaica a partir do regente do dia), copiado para cá. O lugar (padrão Jacareí) é trocado em Configurações (admin-site.html, cartão "Lugar das horas planetárias"), guardado em site_config.prod_local_horas. */
    var LOCAL_HORAS = { nome: 'Jacareí', lat: -23.3053, lon: -45.9658, fuso: -3 };
    var CALDAICA = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'];
    var REGENTE_DO_DIA = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
    function solEmMinutos(ano, mes, dia) { /* minutos desde a meia-noite local: nascer e pôr do sol */
      var N = Math.floor(275 * mes / 9) - Math.floor((mes + 9) / 12) * (1 + Math.floor((ano - 4 * Math.floor(ano / 4) + 2) / 3)) + dia - 30;
      var lngHour = LOCAL_HORAS.lon / 15, rad = Math.PI / 180;
      function evento(nasce) {
        var t = nasce ? N + ((6 - lngHour) / 24) : N + ((18 - lngHour) / 24);
        var M = 0.9856 * t - 3.289;
        var L = (M + 1.916 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 282.634 + 360) % 360;
        var RA = (Math.atan(0.91764 * Math.tan(L * rad)) / rad + 360) % 360;
        RA = (RA + (Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90)) / 15;
        var sinDec = 0.39782 * Math.sin(L * rad), cosDec = Math.cos(Math.asin(sinDec));
        var cosH = (Math.cos(90.833 * rad) - sinDec * Math.sin(LOCAL_HORAS.lat * rad)) / (cosDec * Math.cos(LOCAL_HORAS.lat * rad));
        if (cosH > 1 || cosH < -1) return null;
        var H = (nasce ? 360 - Math.acos(cosH) / rad : Math.acos(cosH) / rad) / 15;
        var UT = (((H + RA - 0.06571 * t - 6.622) - lngHour) + 24) % 24;
        return Math.round((UT + LOCAL_HORAS.fuso) * 60);
      }
      return { nasce: evento(true), poe: evento(false) };
    }
    /* as horas de Júpiter do DIA PLANETÁRIO de isoD, como [início, fim] em minutos desde a meia-noite de isoD: o dia começa no nascer do sol e vai até o nascer do dia seguinte,
       então a madrugada seguinte (depois da meia-noite) é deste dia e o início passa de 1440 (hhmm mostra a hora certa) */
    function horasDeJupiter(isoD, plEn) {
      plEn = plEn || P.planetaHoras.en;
      var achadas = [], d = deIso(isoD), seg = deIso(somarDias(isoD, 1));
      var hoje_ = solEmMinutos(d.getFullYear(), d.getMonth() + 1, d.getDate()), amanha = solEmMinutos(seg.getFullYear(), seg.getMonth() + 1, seg.getDate());
      if (hoje_.nasce == null || hoje_.poe == null || amanha.nasce == null) return achadas;
      var ini = CALDAICA.indexOf(REGENTE_DO_DIA[d.getDay()]);
      var durDia = (hoje_.poe - hoje_.nasce) / 12, durNoite = (amanha.nasce + 1440 - hoje_.poe) / 12;
      for (var i = 0; i < 24; i++) {
        var dia = i < 12, j = dia ? i : i - 12;
        if (CALDAICA[(ini + i) % 7] !== plEn) continue;
        var a = dia ? hoje_.nasce + j * durDia : hoje_.poe + j * durNoite, b = a + (dia ? durDia : durNoite);
        achadas.push([Math.round(a), Math.round(b)]);
      }
      return achadas;
    }
    /* bloco azul "dd/mm/aa, horários de Júpiter" com um horário por linha; vazio se não há data */
    function jupiterAzul(caixa, isoD, avisoSemData) {
      caixa.textContent = '';
      if (!isoD) { if (avisoSemData) caixa.appendChild(el('div', { text: avisoSemData })); return; }
      var p = isoD.split('-'), h = horasDeJupiter(isoD);
      caixa.appendChild(el('div', { style: 'font-weight:700', text: p[2] + '/' + p[1] + '/' + p[0].slice(2) + ', horários de ' + P.planetaHoras.pt }));
      if (!h.length) caixa.appendChild(el('div', { text: 'sem horário de ' + P.planetaHoras.pt + ' calculado nesse dia' }));
      h.forEach(function (x) { caixa.appendChild(el('div', { text: hhmm(x[0]) + ' a ' + hhmm(x[1]) })); });
    }
    /* os horários de Júpiter do dia, um por linha, para ESCOLHER qual vale (a escolhida fica terracota com ✓; tocar de novo desfaz). Só a palavra, sem quadrado */
    function jupiterEscolha(caixa, isoD, indice, avisoSemData, aoEscolher, item, aoPlaneta) {
      /* a caixa é montada UMA vez e depois só atualizada no lugar: muda o texto do título e das horas, acrescenta ou tira só os botões que sobram.
         Cada vídeo/corte tem o SEU planeta (item.planeta_hora); sem escolha vale o padrão de Configurações. Só a palavra, sem quadrado */
      var st = caixa.__jup;
      if (!st) {
        st = caixa.__jup = { tit: el('div', { style: 'font-weight:700' }), aviso: el('div'), sem: el('div'), bots: [], plBots: [], pl: el('div', { style: 'display:flex;flex-wrap:wrap;gap:2px 18px;margin:0 0 6px' }) };
        P.PLANETAS_HORAS.forEach(function (x) {
          var b = el('button', { type: 'button', style: 'background:transparent;border:0;border-radius:0;padding:2px 0;margin:0;font:inherit;cursor:pointer;text-align:left', text: x[1] });
          b.addEventListener('click', function () {
            var novo = st.item.planeta_hora === x[0] ? null : x[0]; /* tocar no escolhido volta ao padrão */
            st.indice = null; st.aoPlaneta(novo); st.render();
          });
          st.plBots.push([x[0], b]); st.pl.appendChild(b);
        });
        caixa.appendChild(st.pl); caixa.appendChild(st.aviso); caixa.appendChild(st.tit); caixa.appendChild(st.sem);
        st.render = function () {
          if (caixa.__fonteData) st.iso = caixa.__fonteData(); /* a data vem do próprio campo na hora de desenhar (tocar num planeta antes da tela se atualizar mostrava "escolha a data") */
          var pl = P.planetaDoItem(st.item), h = st.iso ? horasDeJupiter(st.iso, pl.en) : [];
          st.plBots.forEach(function (pb) {
            var on = st.item.planeta_hora === pb[0];
            pb[1].textContent = P.PLANETAS_HORAS.filter(function (x) { return x[0] === pb[0]; })[0][1] + (on ? '  ✓' : '');
            pb[1].style.color = on ? FdaTema.cor('terracota') : FdaTema.cor('azul-egipcio-escuro'); pb[1].style.fontWeight = on ? '700' : '400';
          });
          st.aviso.textContent = st.iso ? '' : (st.avisoSemData || ''); st.aviso.style.display = st.aviso.textContent ? '' : 'none';
          st.tit.style.display = st.iso ? '' : 'none'; st.sem.style.display = st.iso && !h.length ? '' : 'none';
          if (st.iso) {
            var p = st.iso.split('-');
            st.tit.textContent = p[2] + '/' + p[1] + '/' + p[0].slice(2) + ', horários de ' + pl.pt;
            st.sem.textContent = 'sem horário de ' + pl.pt + ' calculado nesse dia';
          }
          var marcar = function () {
            st.bots.forEach(function (b, i) {
              var on = st.indice === i;
              b.textContent = hhmm(h[i][0]) + ' a ' + hhmm(h[i][1]) + (on ? '  ✓' : '');
              b.style.color = on ? FdaTema.cor('terracota') : FdaTema.cor('azul-egipcio-escuro'); b.style.fontWeight = on ? '700' : '400';
            });
          };
          h.forEach(function (x, i) {
            if (st.bots[i]) return;
            var b = el('button', { type: 'button', style: 'display:block;background:transparent;border:0;border-radius:0;padding:2px 0;margin:0;font:inherit;cursor:pointer;text-align:left' });
            b.addEventListener('click', function () { var k = st.bots.indexOf(b); st.indice = st.indice === k ? null : k; st.aoEscolher(st.indice); marcar(); });
            st.bots.push(b); caixa.appendChild(b);
          });
          while (st.bots.length > h.length) st.bots.pop().remove();
          marcar();
        };
      }
      if (!st.vigia && caixa.__fonteData) { /* o bloco SEMPRE acompanha o campo da data, de qualquer jeito que ela mude (digitada, calendário, outro aparelho) */
        var sumidos = 0; st.vigia = setInterval(function () {
          if (!caixa.isConnected) { if (++sumidos > 3) { clearInterval(st.vigia); st.vigia = null; } return; } sumidos = 0;
          if (caixa.__fonteData() !== (st.iso || '')) st.render();
        }, 500);
      }
      st.iso = isoD; st.indice = indice; st.aoEscolher = aoEscolher; st.item = item || {}; st.aoPlaneta = aoPlaneta || function () {}; st.avisoSemData = avisoSemData;
      st.render();
    }
    function hhmm(min) { var m = ((min % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
    function textoJupiter(isoD, item) {
      if (!isoD) return '';
      var pl = P.planetaDoItem(item), h = horasDeJupiter(isoD, pl.en);
      return h.length ? pl.pt + ' nesse dia: ' + h.map(function (x) { return hhmm(x[0]) + ' a ' + hhmm(x[1]); }).join(' · ') : '';
    }

    /* ---------- datas (sempre texto aaaa-mm-dd, sem fuso) ---------- */
    function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function deIso(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
    function somarDias(s, n) { var d = deIso(s); d.setDate(d.getDate() + n); return iso(d); }
    function hoje() { return iso(new Date()); }
    function curta(s) { return s ? deIso(s).getDate() + '/' + String(deIso(s).getMonth() + 1).padStart(2, '0') : ''; }
    /* início da contagem (dia em que o corte foi criado), na frente da data final: "12/11 até ter 15/12" */
    function deQuando(c) { return c.criado_em ? curta(String(c.criado_em).slice(0, 10)) + ' até ' : ''; }
    function comDia(s) { return s ? DIAS_CURTOS[deIso(s).getDay()] + ' ' + curta(s) : 'sem data'; }
    function proximoDiaDaSemana(s, dia) { var d = deIso(s); while (d.getDay() !== dia) d.setDate(d.getDate() + 1); return iso(d); }
    function proximoDiaUtil(s) { var d = deIso(s); while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1); return iso(d); }

    /* imagem da capa: mesma preparação do blog (largura máxima 1600, JPEG) e mesma pasta (bucket "site"), para o blog poder usar o mesmo endereço */
    var LARGURA = 1600;
    function prepararImagem(arquivo) {
      return new Promise(function (ok, erro) {
        var url = URL.createObjectURL(arquivo), img = new Image();
        img.onload = function () {
          var f = Math.min(1, LARGURA / img.naturalWidth), w = Math.round(img.naturalWidth * f), h = Math.round(img.naturalHeight * f);
          var c = document.createElement('canvas'); c.width = w; c.height = h;
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          c.toBlob(function (blob) { blob ? ok(blob) : erro(new Error('imagem')); }, 'image/jpeg', 0.85);
        };
        img.onerror = function () { URL.revokeObjectURL(url); erro(new Error('imagem')); };
        img.src = url;
      });
    }

    /* copia para a área de transferência (com plano B para navegadores que não deixam) */
    function copiarTexto(txt) {
      /* plano B (iPhone/iPad): textarea escondido selecionado + execCommand; só vale "não consegui" se os DOIS jeitos falharem */
      var planoB = function () {
        return new Promise(function (ok, erro) {
          var t = document.createElement('textarea'); t.value = txt; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
          document.body.appendChild(t); t.focus(); t.select(); try { t.setSelectionRange(0, t.value.length); } catch (e) { /* segue */ }
          var feito = false; try { feito = document.execCommand('copy'); } catch (e) { feito = false; }
          document.body.removeChild(t);
          feito ? ok() : erro(new Error('copiar'));
        });
      };
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(txt).catch(planoB);
      return planoB();
    }
    /* copiar sem botão escrito "Copiar": tocar no NOME do campo (ou no ícone) copia o conteúdo; o ícone vira ✓ por um instante */
    var SVG_COPIAR = '<svg viewBox="0 0 64 64" width="15" height="15" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-left:6px"><rect x="22" y="22" width="30" height="34"/><path d="M42 22V10H12v34h10"/></svg>';
    var SVG_COPIADO = '<svg viewBox="0 0 64 64" width="15" height="15" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-left:6px"><path d="M12 34l14 14 26-28"/></svg>';
    function copiarAoTocar(alvo, icone, pegar) {
      var base = icone.innerHTML; /* o que o ícone mostra em repouso (nada, no caso do nome de campo) */
      alvo.style.cursor = 'pointer'; alvo.setAttribute('role', 'button'); alvo.setAttribute('tabindex', '0');
      var fazer = function () {
        var txt = pegar();
        if (!txt) return;
        copiarTexto(txt).then(function () { avisoFlutuante('Copiado'); icone.innerHTML = SVG_COPIADO; setTimeout(function () { icone.innerHTML = base; }, 1500); }, function () { avisoFlutuante('Não consegui copiar', true); });
      };
      alvo.addEventListener('click', fazer);
      alvo.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fazer(); } });
    }
    function rotuloCopiavel(texto, pegar) {
      var icone = el('span', {}), r = el('span', { class: 'prod-rotulo prod-fixo' }, [document.createTextNode(texto), icone]);
      copiarAoTocar(r, icone, pegar); /* sem ícone em repouso: tocar no nome copia e só aí aparece o ✓ */
      return r;
    }

    /* roteiro em tela cheia para ler enquanto grava: letra grande e ajustável, rolagem automática, fundo claro ou escuro */
    function modoGravacao(titulo, itens) {
      var idx = 0, tam = 44, vel = 0, escuro = true, rodando = false, timer = null, acum = 0;
      var tela = el('div', { style: 'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column' });
      var barra = el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:10px 14px;border-bottom:1px solid var(--azul-egipcio-claro,#1F5FA3)' });
      var area = el('div', { style: 'flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:5vh 7vw 40vh' });
      var corpo = el('div', { style: 'white-space:pre-wrap;line-height:1.5;font-family:var(--fonte-mao)' });
      var cabBloco = el('div', { style: 'margin:0 0 4vh' }), cabNome = el('div', { style: 'font-family:var(--fonte-titulo);text-transform:lowercase;font-size:20px;opacity:.8' }), cabTit = el('div', { style: 'font-family:var(--fonte-titulo);text-transform:lowercase;font-weight:700;line-height:1.2' });
      cabBloco.appendChild(cabNome); cabBloco.appendChild(cabTit);
      var nomeTxt = el('span', { text: '' });
      area.appendChild(cabBloco); area.appendChild(corpo);
      function pintar() {
        tela.style.background = escuro ? '#0d1220' : 'var(--vazado,#F3E3B8)'; tela.style.color = escuro ? '#F3E3B8' : FdaTema.cor('preto-tinta');
        barra.style.background = escuro ? '#0d1220' : 'var(--vazado,#F3E3B8)';
        corpo.style.fontSize = tam + 'px';
        var corCab = escuro ? '#E3B655' : FdaTema.cor('terracota'); cabNome.style.color = corCab; cabTit.style.color = corCab; cabTit.style.fontSize = Math.round(tam * 1.15) + 'px';
        play.textContent = rodando ? 'Pausar' : 'Rolar sozinho';
        velTxt.textContent = 'velocidade ' + vel;
        [].forEach.call(barra.querySelectorAll('button'), function (b) { b.style.cssText = 'background:transparent;border:1px solid var(--azul-egipcio-claro,#1F5FA3);border-radius:0;padding:10px 14px;font-size:15px;cursor:pointer;color:' + (escuro ? '#F3E3B8' : FdaTema.cor('azul-egipcio-escuro')) + ';font-family:var(--fonte-titulo);text-transform:lowercase'; });
        velTxt.style.cssText = 'font-size:14px;font-family:var(--fonte-titulo);text-transform:lowercase';
        nomeTxt.style.cssText = 'font-size:18px;font-weight:700;font-family:var(--fonte-titulo);text-transform:lowercase;color:' + (escuro ? '#E3B655' : FdaTema.cor('terracota'));
      }
      function mostrar() {
        corpo.textContent = itens[idx].texto || (itens.length > 1 ? 'Este bloco está vazio.' : 'O roteiro está vazio.');
        cabNome.textContent = itens[idx].nome ? itens[idx].nome + (itens.length > 1 ? ' (' + (idx + 1) + ' de ' + itens.length + ')' : '') : ''; cabTit.textContent = itens[idx].titulo || ''; cabBloco.style.display = (itens[idx].nome || itens[idx].titulo) ? '' : 'none';
        nomeTxt.textContent = itens.length > 1 ? itens[idx].nome + ' (' + (idx + 1) + ' de ' + itens.length + ')' : '';
        area.scrollTop = 0; acum = 0;
      }
      function ir(d) { var n = Math.max(0, Math.min(itens.length - 1, idx + d)); if (n !== idx) { idx = n; mostrar(); } }
      function mexer(d) { return function () { tam = Math.max(20, Math.min(120, tam + d)); pintar(); }; }
      function ritmo(d) { return function () { vel = Math.max(0, Math.min(10, vel + d)); if (vel === 0) rodando = false; pintar(); }; }
      function btn(t, f) { var b = el('button', { type: 'button', text: t }); b.addEventListener('click', f); barra.appendChild(b); return b; }
      var velTxt = el('span', { text: '' });
      var fechar;
      if (itens.length > 1) { btn('Anterior', function () { ir(-1); }); barra.appendChild(nomeTxt); btn('Próximo', function () { ir(1); }); }
      btn('A−', mexer(-4)); btn('A+', mexer(4));
      btn('Devagar', ritmo(-1));
      barra.appendChild(velTxt);
      btn('Rápido', ritmo(1));
      var play = btn('Rolar sozinho', function () { if (vel === 0) vel = 3; rodando = !rodando; pintar(); });
      btn('Início', function () { area.scrollTop = 0; acum = 0; });
      btn('Claro/escuro', function () { escuro = !escuro; pintar(); });
      fechar = btn('Fechar', encerrar);
      tela.appendChild(barra); tela.appendChild(area);
      document.body.appendChild(tela);
      document.body.style.overflow = 'hidden';
      pintar(); mostrar();
      timer = setInterval(function () { if (rodando && vel > 0) { acum += vel * 0.6; if (acum >= 1) { area.scrollTop += Math.floor(acum); acum -= Math.floor(acum); } } }, 30);
      function tecla(e) { if (e.key === 'Escape') encerrar(); else if (e.key === 'ArrowRight') ir(1); else if (e.key === 'ArrowLeft') ir(-1); }
      document.addEventListener('keydown', tecla);
      if (tela.requestFullscreen) tela.requestFullscreen().catch(function () {});
      function encerrar() {
        clearInterval(timer); document.removeEventListener('keydown', tecla); document.body.style.overflow = '';
        if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
        if (tela.parentNode) tela.parentNode.removeChild(tela);
      }
      document.addEventListener('fullscreenchange', function aoSair() { if (!document.fullscreenElement) { document.removeEventListener('fullscreenchange', aoSair); if (tela.parentNode) encerrar(); } });
    }

    /* aviso fixo no pé da tela: aparece mesmo que a página esteja rolada para qualquer lugar */
    var tempoAviso = null;
    function avisoFlutuante(texto, erro) {
      var a = document.getElementById('prod-aviso');
      if (!a) { a = el('div', { id: 'prod-aviso' }); document.body.appendChild(a); }
      a.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99998;padding:12px 22px;border:3px solid var(--azul-egipcio-claro,#1F5FA3);border-radius:0;background:var(--vazado,#F3E3B8);color:' + (erro ? FdaTema.cor('terracota') : FdaTema.cor('preto-tinta')) + ';font-family:var(--fonte-titulo);text-transform:lowercase;font-size:16px;font-weight:700';
      a.textContent = texto; a.style.display = 'block';
      clearTimeout(tempoAviso); tempoAviso = setTimeout(function () { a.style.display = 'none'; }, 2200);
    }

    function limpar() { app.textContent = ''; }
    function topo() { return el('div'); }
    function guardarEstado() { return; }
    function guardarEstadoAntigo() { P.estado.gravar({ aba: aba, serie: serieAberta, video: videoAberto, vt: videoAberto && abaVideoDe === videoAberto && abaVideo !== 'video' ? abaVideo : '', corte: videoAberto && abaVideoDe === videoAberto && abaVideo === 'corte' && corteAberto ? corteAberto : '', st: serieAberta && abaSerieDe === serieAberta && abaSerie === 'videos' ? 'videos' : '' }); }

    /* o que ele viu da última vez aparece NA HORA (memória ou cache de exibição no aparelho); a leitura de verdade vem por trás e só redesenha se mudou */
    function rapido() {
      if (!series.length && !videos.length) { try { var g = JSON.parse(localStorage.getItem('fda_cad_g_prod')); if (g && Array.isArray(g.s) && Array.isArray(g.v) && Array.isArray(g.c)) { series = g.s; videos = g.v; cortes = g.c; } } catch (e) { /* sem guardado */ } }
      return series.length > 0 || videos.length > 0;
    }
    function carregar() {
      var antes = JSON.stringify([series, videos, cortes]);
      return Promise.all([
        C.from('prod_series').select('*').order('criado_em'),
        C.from('prod_videos').select('*').order('numero').order('criado_em'),
        C.from('prod_cortes').select('*').order('ordem').order('criado_em'),
        C.from('site_config').select('valor').eq('chave', 'prod_local_horas').maybeSingle(),
        C.from('site_config').select('valor').eq('chave', 'prod_texto_fixo').maybeSingle(),
        P.carregarPlanetaHoras(),
        C.from('site_config').select('valor').eq('chave', 'prod_texto_fixo_curto').maybeSingle()
      ]).then(function (r) {
        if (r[0].error || r[1].error || r[2].error) throw new Error('prod');
        series = r[0].data || []; videos = r[1].data || []; cortes = r[2].data || [];
        try { localStorage.setItem('fda_cad_g_prod', JSON.stringify({ s: series, v: videos, c: cortes })); } catch (e) { /* sem armazenamento */ }
        var mudou = JSON.stringify([series, videos, cortes]) !== antes;
        if (r[4] && r[4].data && typeof r[4].data.valor === 'string') TEXTO_FIXO = r[4].data.valor;
        if (r[6] && r[6].data && typeof r[6].data.valor === 'string') TEXTO_FIXO_CURTO = r[6].data.valor;
        try { var salvo = r[3] && r[3].data && r[3].data.valor ? JSON.parse(r[3].data.valor) : null; if (salvo && isFinite(salvo.lat) && isFinite(salvo.lon) && isFinite(salvo.fuso)) LOCAL_HORAS = { nome: String(salvo.nome || 'outro lugar'), lat: +salvo.lat, lon: +salvo.lon, fuso: +salvo.fuso }; } catch (e) { /* fica em Jacareí */ }
        return mudou;
      });
    }

    var achar = function (lista, id) { for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i]; return null; };
    var serieDe = function (v) { return v.serie_id ? achar(series, v.serie_id) : null; };
    var nomeVideo = function (v) { var s = serieDe(v); return (s ? s.nome + ' · ' : '') + (v.numero ? v.numero + '. ' : '') + (v.titulo || 'sem título'); };
    /* série de vídeos curtos: cada vídeo curto é um vídeo da série com UM corte dentro (mesmo molde do corte), mas aparece sem a palavra "corte" */
    var ehCurtos = function (s) { return !!(s && s.tipo === 'curtos'); };
    var curtoDe = function (v) { return !!v && ehCurtos(serieDe(v)); };
    var palavraCorte = function (v) { return curtoDe(v) ? 'vídeo curto' : 'corte'; };
    var cortesDe = function (vid) { return cortes.filter(function (c) { return c.video_id === vid; }); };
    var cortePendente = function (c) { return !(c.instagram && c.tiktok); };

    /* grava um campo ou vários e atualiza a cópia em memória */
    function gravar(tabela, lista, obj, campos) {
      Object.keys(campos).forEach(function (k) { obj[k] = campos[k]; });
      return C.from(tabela).update(campos).eq('id', obj.id).then(function (r) {
        if (r.error) window.alert('Não consegui salvar (' + r.error.message + ')');
        return r;
      });
    }

    function chip(texto, ligado, aoClicar, atributos) {
      var b = el('button', { type: 'button', class: 'prod-chip prod-fixo' + (ligado ? ' on' : ''), text: texto, 'aria-pressed': ligado ? 'true' : 'false' });
      Object.keys(atributos || {}).forEach(function (k) { b.setAttribute(k, atributos[k]); });
      b.addEventListener('click', function () { aoClicar(b); });
      return b;
    }
    /* marcar SEO marca também Corte e Legenda; marcar YouTube Shorts marca também Corte, Legenda e SEO (desmarcar não mexe nos outros) */
    var ANTES_NO_CORTE = { seo_ok: ['legenda_ok'], shorts: ['legenda_ok', 'seo_ok'] };
    /* etapa que se marcou SOZINHA (SEO ao preencher texto e tags, Legenda junto do SEO ou do Shorts): ganha a data de hoje, como se ele tivesse tocado nela */
    function datarMarcadasCorte(c, campos) {
      var hoje = iso(new Date()), dc = Object.assign({}, campos.datas_etapas || c.datas_etapas), mudou = false;
      ETAPAS_CORTE.forEach(function (rd) {
        var k = rd[0];
        if (campos[k] === true && !c[k]) { dc[k] = hoje; mudou = true; dataDaEtapaNaTela('[data-corte="' + c.id + '"][data-campo="' + k + '"]', hoje); }
      });
      if (mudou) campos.datas_etapas = dc;
    }
    function pintarCorte(c) {
      [].forEach.call(document.querySelectorAll('[data-corte="' + c.id + '"][data-campo]'), function (b) {
        var on = !!c[b.getAttribute('data-campo')];
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function chipsDoCorte(c, comDatas) {
      /* a mesma barra de passos dos vídeos, só com as etapas do corte */
      var botoes = ETAPAS_CORTE.map(function (rd) {
        var b = chip(rd[1], !!c[rd[0]], function () {
          var novo = !c[rd[0]], campos = {}; campos[rd[0]] = novo;
          if (novo) (ANTES_NO_CORTE[rd[0]] || []).forEach(function (k) { if (!c[k]) campos[k] = true; });
          if (novo) { var hojeC = iso(new Date()), dc = Object.assign({}, c.datas_etapas); dc[rd[0]] = hojeC; campos.datas_etapas = dc; dataDaEtapaNaTela('[data-corte="' + c.id + '"][data-campo="' + rd[0] + '"]', hojeC); } /* feita: a data passa a ser hoje */
          datarMarcadasCorte(c, campos);
          Object.keys(campos).forEach(function (k) { c[k] = campos[k]; });
          pintarCorte(c);
          gravar('prod_cortes', cortes, c, campos);
        }, { 'data-corte': c.id, 'data-campo': rd[0] });
        b.classList.add('prod-seg-item');
        return b;
      });
      if (!comDatas) return el('div', { class: 'prod-seg' }, botoes); /* as datas só aparecem dentro do corte; nas listas e no To do, não */
      var barraC = P.barraComDatas(botoes, ETAPAS_CORTE.map(function (x) { return x[0]; }), c.datas_etapas, function (o) {
        var campos = { datas_etapas: o };
        if (o.shorts && o.shorts !== (c.datas_etapas || {}).shorts) campos.data = o.shorts; /* programar a data do YouTube Shorts leva o campo Data junto (To do, Agenda, horários); marcar como feito só carimba a etapa e não passa por aqui */
        gravar('prod_cortes', cortes, c, campos);
        if (campos.data) { /* o campo Data do corte e o bloco dos horários acompanham na hora */
          var ed = barraC.closest('.prod-corte'), di = ed && ed.querySelector('.prod-corte-topo input[type=date]');
          if (di) { di.value = campos.data; di.dispatchEvent(new Event('blur')); }
        }
      });
      return barraC;
    }
    /* SEO do vídeo só pode ser marcado com todos os campos do vídeo preenchidos */
    function faltaParaSeo(v) {
      var falta = [], vazio = function (x) { return !String(x == null ? '' : x).trim(); };
      var rb = v.roteiro_blocos, temRoteiro = !vazio(v.roteiro) || !!(rb && (!vazio(rb.gancho) || !vazio(rb.conclusao) || (rb.blocos || []).some(function (b) { return !vazio(b); })));
      var t = String(v.texto_postagem || ''), k = t.indexOf('✨ Atendimentos'), corpo = (k >= 0 ? t.slice(0, k) : t).trim();
      if (vazio(v.titulo) || /^Vídeo \d+$/.test(String(v.titulo).trim())) falta.push('título');
      if (vazio(v.capa_texto)) falta.push('texto da capa');
      if (!v.numero) falta.push('número na série');
      if (!v.data_postar && !curtoDe(v)) falta.push('data para membros');
      if (!temRoteiro) falta.push('roteiro');
      if (!corpo) falta.push('texto que vai junto');
      if (vazio(v.tags)) falta.push('tags');
      /* capítulos de verdade (só existem depois da edição): Início, pelo menos um capítulo no meio (que dê corte) e Conclusão. Só o "00:00 Início" não basta. */
      if (!curtoDe(v)) { var cap = capitulosDoTexto(t);
      if (!cap.meio || !cap.conclusao) falta.push('capítulos'); } /* vídeo curto não tem capítulos */
      return falta;
    }
    function capitulosDoTexto(texto) {
      var achou = false, r = { inicio: false, meio: 0, conclusao: false };
      String(texto || '').split('\n').forEach(function (ln) {
        if (/^\s*cap[ií]tulos\s*$/i.test(ln)) { achou = true; return; }
        var m = achou && ln.match(/^\s*(?:\d{1,2}:)?\d{1,2}:\d{2}\s+(.+?)\s*$/); if (!m) return;
        if (/^in[ií]cio$/i.test(m[1])) r.inicio = true; else if (/^conclus[aã]o$/i.test(m[1])) r.conclusao = true; else r.meio++;
      });
      return r;
    }
    /* repinta todos os botões de etapa deste vídeo que estiverem na tela (o do roteiro lá embaixo e os de cima) */
    function pintarEtapas(v) {
      [].forEach.call(document.querySelectorAll('[data-video="' + v.id + '"][data-etapa]'), function (b) {
        var on = etapaDoVideoFeita(v, b.getAttribute('data-etapa'));
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    /* marcar "No YouTube" marca também o que vem antes (roteiro, gravado, as duas edições, SEO); desmarcar não mexe nos outros.
       "Cortes feitos" e "No blog" ficam de fora: cortes é você que marca, e o blog pode sair antes do vídeo. */
    var ANTES_DO_YOUTUBE = ['roteiro_ok', 'gravado', 'editado', 'edicao_fina', 'seo_ok'];
    /* se a barra com datas está na tela, o campo de data em cima da etapa mostra a nova data (sem disparar nada) */
    function dataDaEtapaNaTela(seletor, data) {
      [].forEach.call(document.querySelectorAll(seletor), function (b) {
        var cel = b.previousElementSibling;
        if (cel && cel.classList.contains('prod-data-cel')) { var inp = cel.querySelector('input[type="date"]'); if (inp) inp.value = data; }
      });
    }
    function marcarEtapa(v, campo, valor) {
      var campos = {}; campos[campo] = valor;
      if (campo === 'seo_ok' && valor) {
        var falta = faltaParaSeo(v);
        if (falta.length) { avisoFlutuante('Falta preencher: ' + falta.join(', '), true); pintarEtapas(v); return Promise.resolve({ error: null }); }
      }
      if (((campo === 'no_ar' || campo === 'publico_ok') || (campo === 'shorts' && curtoDe(v))) && valor) ANTES_DO_YOUTUBE.forEach(function (c) { if (c === 'edicao_fina' && curtoDe(v)) return; if (!v[c]) campos[c] = true; }); /* no vídeo curto o Shorts faz o papel do YouTube: marca o que vem antes */
      /* marcou como feita: a data da etapa passa a ser hoje (Público e Capa se marcam sozinhas e ficam de fora) */
      var hoje = iso(new Date());
      if (valor && ['publico_ok', 'capa'].indexOf(campo) < 0) {
        var COL = { gravado: 'data_gravar', no_ar: 'data_postar', cortes_feitos: 'data_cortes', blog_ok: 'data_blog' };
        if (COL[campo]) campos[COL[campo]] = hoje; else { var de = Object.assign({}, v.datas_etapas); de[campo] = hoje; campos.datas_etapas = de; }
        dataDaEtapaNaTela('[data-video="' + v.id + '"][data-etapa="' + campo + '"]', hoje);
      }
      /* as etapas anteriores que se marcaram sozinhas (ao marcar Membros ou Público) também ganham a data de hoje, se ainda não tinham */
      ANTES_DO_YOUTUBE.forEach(function (k) {
        if (campos[k] !== true || v[k] || k === campo) return;
        var COL2 = { gravado: 'data_gravar' };
        if (COL2[k]) campos[COL2[k]] = hoje;
        else { var de2 = Object.assign({}, campos.datas_etapas || v.datas_etapas); de2[k] = hoje; campos.datas_etapas = de2; }
        dataDaEtapaNaTela('[data-video="' + v.id + '"][data-etapa="' + k + '"]', hoje);
      });
      Object.keys(campos).forEach(function (k) { v[k] = campos[k]; });
      pintarEtapas(v);
      return gravar('prod_videos', videos, v, campos);
    }
    function chipsDaEtapa(v, aoMudar, aoSairData, comDatas) {
      /* uma barra só dividida em passos: o passo marcado fica azul, com o nome vazado; acima de cada etapa, a data (opcional) */
      var lista = comDatas ? etapasLista(v).slice() : etapasDoVideo(v); /* na barra com datas o passo Público sempre existe: nos vídeos de membros só fica escondido */
      var botoes = lista.map(function (et) {
        var b = chip(et[1], etapaDoVideoFeita(v, et[0]), function () {
          if (et[0] === 'capa' || et[0] === 'no_ar' || et[0] === 'publico_ok') return; /* se marcam sozinhas: Capa (tem foto), Membros (tem o link do YouTube) e Público (chegou a data de ficar público) */
          marcarEtapa(v, et[0], !v[et[0]]).then(function () { if (aoMudar) aoMudar(); });
        }, { 'data-video': v.id, 'data-etapa': et[0] });
        b.classList.add('prod-seg-item');
        return b;
      });
      if (!comDatas) return el('div', { class: 'prod-seg' }, botoes); /* as datas só aparecem dentro do vídeo; nas listas e no To do, não */
      /* as datas que já existiam são as mesmas, só mudaram de lugar: gravado = data_gravar, membros = data_postar, público = data_publico, cortes = data_cortes, blog = data_blog */
      var curtoV = curtoDe(v), atual = Object.assign({}, v.datas_etapas);
      if (v.data_gravar) atual.gravado = v.data_gravar; if (v.data_postar) atual.no_ar = v.data_postar; if (v.data_publico) atual.publico_ok = v.data_publico; if (v.data_cortes) atual.cortes_feitos = v.data_cortes; if (v.data_blog) atual.blog_ok = v.data_blog;
      var barraDatas = P.barraComDatas(botoes, lista.map(function (x) { return x[0]; }), atual, function (o) {
        if (curtoV) { var rc = Object.assign({}, o); delete rc.gravado; delete rc.blog_ok; gravar('prod_videos', videos, v, { datas_etapas: rc, data_gravar: o.gravado || null, data_blog: o.blog_ok || null }); return; }
        var rest = Object.assign({}, o); ['gravado', 'no_ar', 'publico_ok', 'cortes_feitos', 'blog_ok'].forEach(function (k) { delete rest[k]; });
        gravar('prod_videos', videos, v, { datas_etapas: rest, data_gravar: o.gravado || null, data_postar: o.no_ar || null, data_publico: o.publico_ok || null, data_cortes: o.cortes_feitos || null, data_blog: o.blog_ok || null });
      }, aoSairData);
      ajustarPublico(v, barraDatas);
      return barraDatas;
    }
    function ajustarPublico(v, raiz) {
      var membros = (v.acesso || 'publico') === 'membros';
      [].forEach.call((raiz || document).querySelectorAll('[data-video="' + v.id + '"][data-etapa="publico_ok"]'), function (b) {
        var cel = b.previousElementSibling; if (!cel || !cel.classList.contains('prod-data-cel')) return; /* só a barra com datas */
        b.style.display = cel.style.display = membros ? 'none' : '';
      });
    }
    function botao(texto, aoClicar, sec) {
      var b = el('button', { type: 'button', class: 'portal-btn' + (sec === false ? '' : ' portal-btn-sec'), text: texto });
      b.addEventListener('click', aoClicar); return b;
    }
    /* uma fileira de campos que nunca quebra para a linha de baixo (só no celular bem estreito): cols = largura relativa de cada um */
    function fila(cols, campos, fixa) {
      var f = el('div', { class: 'prod-fila' + (fixa ? ' prod-fila-fixa' : '') }, campos);
      f.style.gridTemplateColumns = cols.map(function (c) { return 'minmax(0,' + c + 'fr)'; }).join(' ');
      return f;
    }
    /* público ou de membros: dois botões de escolha única; guarda na hora que toca */
    var rotuloAcesso = function (v) { return (v && v.acesso) === 'membros' ? 'membros' : 'público'; };
    /* barra do TEMPO: do dia em que o vídeo/corte foi criado até a data final; azul no começo, ocre na metade, terracota no fim */
    function corDoTempo(f) {
      var A = [31, 95, 163], O = [181, 133, 47], T = [160, 62, 37];
      var de = f < 0.5 ? A : O, para = f < 0.5 ? O : T, t = f < 0.5 ? f / 0.5 : (f - 0.5) / 0.5;
      return 'rgb(' + de.map(function (c, k) { return Math.round(c + (para[k] - c) * t); }).join(',') + ')';
    }
    /* vídeo público: termina no dia em que fica público; só para membros: no dia em que fica disponível para os membros */
    function fimDoVideo(v) { if (curtoDe(v)) { var dd = Object.keys(v.datas_etapas || {}).map(function (k) { return v.datas_etapas[k]; }).concat(v.data_gravar || [], v.data_blog || [], v.data_postar || []).filter(Boolean).sort(); return dd.length ? dd[dd.length - 1] : null; } return (rotuloAcesso(v) === 'público' && v.data_publico) || v.data_postar || null; }
    function cortePostado(c) { return !!(c.shorts && c.instagram && c.tiktok); }
    /* a barra do tempo é a mesma em todo lugar: "62% [barra] 12/23 dias" (a barra fica sempre, mesmo com o item pronto) */
    function barraTempo(criado, fimISO, pronto) {
      var t = tempoProx(criado, fimISO);
      return t ? barraProx(t.pct, t.cor, t.texto, true) : null;
    }
    function escolhaAcesso(atual, aoEscolher) {
      var valor = atual === 'membros' ? 'membros' : 'publico', botoes = [];
      var caixa = el('div', { class: 'prod-chips', style: 'margin:0 0 14px' });
      [['publico', 'Público'], ['membros', 'Membros']].forEach(function (o) {
        var b = chip(o[1], valor === o[0], function () {
          valor = o[0];
          botoes.forEach(function (x) { var on = x.cod === valor; x.b.classList.toggle('on', on); x.b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
          aoEscolher(valor);
        });
        botoes.push({ cod: o[0], b: b }); caixa.appendChild(b);
      });
      return caixa;
    }
    /* "← voltar" em terracota (em cima e embaixo da tela do vídeo): guarda o que estiver digitando e abre a lista no fim */
    function botaoVoltar(aoClicar) {
      var b = el('button', { type: 'button', class: 'portal-btn portal-btn-sec', text: '← Voltar' });
      b.style.cssText = 'color:var(--terracota,#A03E25)!important;font-weight:700';
      b.addEventListener('click', function () { if (aoClicar) aoClicar(); else if (voltarDoVideo) voltarDoVideo(); });
      return b;
    }
    var voltarDoVideo = null;
    function nomeCurto(t, n) { t = String(t || '').trim(); return t.length > (n || 20) ? t.slice(0, (n || 20) - 1).trim() + '…' : t; }
    /* barra única dos níveis, numa linha: ← Voltar, Séries › série › vídeo e, depois, as abas do nível (Série/Vídeos, Vídeo/Cortes) */
    /* os níveis (série, vídeos, vídeo, cortes, corte) não têm mais linha própria: entram na MESMA linha de abas de "próximos | séries" e a linha corre para o lado.
       A primeira parte ("Séries") é a própria aba Séries, então não se repete: só guarda o que ela deve fazer ao ser tocada (salvar antes de sair, no vídeo). */
    var barraPrincipal = null, ganchoSeries = null;
    function barraNivel() { return el('div'); }
    function campo(rotulo, entrada, pegar) {
      if (!pegar) return el('div', {}, [el('span', { class: 'prod-rotulo prod-fixo', text: rotulo }), entrada]);
      /* campo SEMPRE editável (tocar no texto só edita; tudo que se escreve já salva sozinho); o "Copiar" ao lado do nome é o único lugar que copia */
      var icone = el('span', {}), cp = P.botaoApagar('Copiar'); cp.style.marginLeft = '12px'; /* mesmo botão discreto de Apagar: Cinzel, sublinhado */
      var r = el('span', { class: 'prod-rotulo prod-fixo' }, [document.createTextNode(rotulo), icone, cp]);
      var copiar = function () {
        var txt = pegar(); if (!txt) return;
        copiarTexto(txt).then(function () { avisoFlutuante('Copiado'); icone.innerHTML = SVG_COPIADO; setTimeout(function () { icone.innerHTML = ''; }, 1500); }, function () { avisoFlutuante('Não consegui copiar', true); });
      };
      cp.addEventListener('click', copiar);
      return el('div', {}, [r, entrada]);
    }
    function irPara(a, s, v) { aba = a; serieAberta = s || null; videoAberto = v || null; if (!(v)) { abaVideo = 'video'; abaVideoDe = null; } ctx.entrar(tela); }

    /* ---------- estrutura: abas ---------- */
    function tela() { telaDesenhar(); if (ctx.sincronizar) ctx.sincronizar(); } /* depois de desenhar, o caderno guarda o lugar exato (série, vídeo, corte): é por ele que o app reabre no mesmo corte */
    function telaDesenhar() { /* desenha esquerda e direita conforme o nível */
      var esq = ctx.esq, dir = ctx.dir; esq.textContent = ''; dir.textContent = ''; nos = null;
      var oculto = el('div'), nivel;
      if (aba === 'hoje') { telaHoje(esq); telaSeries(dir); ctx.rotulos('próximos', 'séries'); return; }
      if (videoAberto && achar(videos, videoAberto)) {
        var v = achar(videos, videoAberto), emCorte = !curtoDe(v) && abaVideoDe === v.id && (abaVideo === 'corte' || abaVideo === 'cortes');
        if (!emCorte) { abaVideo = 'video'; abaVideoDe = v.id; }
        telaVideo(oculto, v);
        if (!nos) return;
        nos.cartao.style.display = nos.info.style.display = nos.blocoApagar.style.display = '';
        if (emCorte) { /* CORTES: a lista à esquerda (de onde vim), o corte aberto à direita (o mais para dentro) */
          var ultimoC = cortesDe(v.id).slice(-1)[0];
          if (ultimoC && !cortesDe(v.id).some(function (x) { return x.id === corteAberto; })) corteAberto = ultimoC.id;
          nos.cc.style.display = ''; nos.ce.style.display = nos.temCortes ? '' : 'none';
          nos.info.style.display = nos.cartao.style.display = nos.blocoApagar.style.display = 'none';
          esq.appendChild(nos.cc); dir.appendChild(nos.ce); ctx.rotulos('cortes', 'corte');
          Object.keys(nos.editores).forEach(function (id) { nos.editores[id].style.display = id === String(corteAberto) ? '' : 'none'; });
        } else { /* VÍDEO: informações à esquerda, roteiro e o resto à direita */
          esq.appendChild(nos.info); esq.appendChild(nos.blocoApagar); dir.appendChild(nos.cartao); ctx.rotulos('vídeo', 'roteiro');
        }
        return;
      }
      if (serieAberta) {
        abaSerie = 'serie'; abaSerieDe = serieAberta; forcarAbaSerie = null;
        telaSerie(oculto, serieAberta); if (!nos) { return; }
        nos.vc.style.display = ''; nos.cab.style.display = ''; nos.blocoApagar.style.display = '';
        esq.appendChild(nos.cab); esq.appendChild(nos.blocoApagar); dir.appendChild(nos.vc); ctx.rotulos('série', 'vídeos'); return;
      }
      telaHoje(esq); telaSeries(dir); ctx.rotulos('próximos', 'séries');
    }

    /* ---------- HOJE ---------- */
    function linhaCorte(c, mostrarData) {
      var v = achar(videos, c.video_id);
      var linha = el('div', { class: 'prod-linha', style: v ? 'cursor:pointer' : '' }, [
        el('div', {}, [
          el('span', { class: 'prod-titulo', text: c.titulo || 'Corte sem título' }),
          el('span', { class: 'prod-sub', text: (mostrarData ? comDia(c.data) + ' · ' : '') + (v ? nomeVideo(v) : '') }),
          c.data ? el('span', { class: 'prod-jup', style: 'margin:2px 0 0', text: textoJupiter(c.data, c) }) : null,
          barraTempo(c.criado_em, c.data, cortePostado(c))
        ]),
        chipsDoCorte(c)
      ]);
      /* tocar na linha abre o corte (no vídeo dele, já na aba Corte); tocar numa etapa só marca/desmarca */
      if (v) linha.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('button, input, label, a')) return;
        corteAberto = c.id; abaVideo = 'corte'; abaVideoDe = v.id;
        irPara('series', v.serie_id || 'soltos', v.id);
      });
      return linha;
    }
    /* PRÓXIMOS: o que ainda não terminou, numa lista só. Vídeo sai quando está no YouTube; corte sai quando está no Instagram e no TikTok.
       Por data (a mais perto primeiro); sem data, depois, do mais pronto para o menos pronto. Tocar na linha abre o lugar certo. */
    function barraProx(pct, cor, fim, tempo) {
      return el('div', { style: 'display:flex;align-items:center;gap:10px;margin-top:8px;color:var(--preto-tinta,#16233F);font-size:15px' }, [
        el('span', { text: pct + '%', class: 'tempo-pct', style: 'flex:none;min-width:38px' }),
        el('div', { class: 'prox-barra' + (tempo ? ' tempo-trilho' : ''), style: 'flex:1' }, [tempo ? P.tempoNoPreenchimento(el('i', { style: 'width:' + pct + '%' }), pct) : el('i', { class: 'preench', style: 'width:' + pct + '%' + (cor ? ';background:' + cor : '') })]),
        el('span', { text: fim, class: tempo ? 'tempo-fim' : 'tempo-pct', style: 'flex:none;min-width:84px;text-align:right' })
      ]);
    }
    function tempoProx(criado, fimISO) {
      if (!fimISO || !criado) return null;
      var fim = new Date(String(fimISO).slice(0, 10) + 'T23:59:59'), ini = new Date(String(criado).slice(0, 10) + 'T00:00:00'), agora = new Date();
      var f = fim > ini ? Math.min(1, Math.max(0, (agora - ini) / (fim - ini))) : 1;
      var total = Math.max(1, Math.ceil((fim - ini) / 86400000)), passou = Math.max(0, Math.min(total, Math.floor((agora - ini) / 86400000) + 1));
      return { pct: Math.floor(f * 100), cor: corDoTempo(f), texto: passou + '/' + total + ' dias' };
    }
    function telaHoje(area) {
      var cartao = el('div', { class: 'portal-cartao' });
      area.appendChild(cartao);
      var itens = [];
      videos.forEach(function (v) {
        var curtoPronto = curtoDe(v) && v.shorts && v.instagram && v.tiktok; /* o blog fica na Fila do blog, como no vídeo longo */
        if (curtoDe(v) ? curtoPronto : v.no_ar) return;
        var EL = etapasLista(v), feitas = EL.filter(function (e) { return etapaDoVideoFeita(v, e[0]); }).length, fim = fimDoVideo(v);
        if (!fim) return; /* entra tudo que tem data, tenha etapa marcada ou não */
        itens.push({ video: v, data: fim, pct: Math.floor(feitas * 100 / EL.length), rotulo: feitas + '/' + EL.length, nome: (v.numero ? v.numero + '. ' : '') + (v.titulo || 'sem título'), sub: (serieDe(v) ? serieDe(v).nome : 'Vídeo solto'), tempo: tempoProx(v.criado_em, fim),
          abrir: function () { irPara('series', v.serie_id || 'soltos', v.id); } });
      });
      cortes.forEach(function (c) {
        if (!cortePendente(c)) return;
        var v = achar(videos, c.video_id), feitas = ETAPAS_CORTE.filter(function (e) { return c[e[0]]; }).length;
        if (!v || !c.data) return;
        itens.push({ corte: c, data: c.data, pct: Math.floor(feitas * 100 / ETAPAS_CORTE.length), rotulo: feitas + '/' + ETAPAS_CORTE.length, nome: c.titulo || 'Corte sem título', sub: 'corte · ' + nomeVideo(v), tempo: tempoProx(c.criado_em, c.data),
          abrir: function () { corteAberto = c.id; abaVideo = 'corte'; abaVideoDe = v.id; irPara('series', v.serie_id || 'soltos', v.id); } });
      });
      itens.sort(function (x, y) {
        if (x.data && y.data) return x.data < y.data ? -1 : x.data > y.data ? 1 : 0;
        if (x.data || y.data) return x.data ? -1 : 1;
        return y.pct - x.pct;
      });
      if (!itens.length) cartao.appendChild(el('p', { class: 'prod-vazio', text: 'Nada em andamento.' }));
      itens.forEach(function (it) {
        var linha = el('div', { class: 'prod-linha', role: 'button', tabindex: '0', style: 'display:block;cursor:pointer' }, [
          el('span', { class: 'prod-titulo' }, [document.createTextNode(it.nome), el('span', { class: 'prod-data', text: ' · ' + comDia(it.data) })]), /* a data prevista de ir ao ar, logo depois do título */
          el('span', { class: 'prod-sub', text: it.sub }),
          it.corte ? chipsDoCorte(it.corte) : it.video ? chipsDaEtapa(it.video) : barraProx(it.pct, null, it.rotulo)
        ]);
        if (it.tempo) linha.appendChild(barraProx(it.tempo.pct, it.tempo.cor, it.tempo.texto, true));
        linha.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('button')) return; it.abrir(); });
        linha.addEventListener('keydown', function (e) { if (e.target === linha && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); it.abrir(); } });
        cartao.appendChild(linha);
      });

      /* fila do blog: já foi ao ar e ainda não virou postagem */
      var fila = videos.filter(function (v) { return (v.no_ar || (curtoDe(v) && v.shorts && v.instagram && v.tiktok)) && !v.blog_ok; });
      cartao.appendChild(el('hr', { class: 'prod-divisa' }));
      cartao.appendChild(el('p', { class: 'prod-grupo', text: 'Fila do blog' }));
      var vazioFila = el('p', { class: 'prod-vazio', text: 'Nada esperando para virar postagem.' }); vazioFila.style.display = fila.length ? 'none' : ''; cartao.appendChild(vazioFila);
      var naFila = fila.length;
      var porSerie = {};
      fila.forEach(function (v) { var k = v.serie_id || 'soltos'; (porSerie[k] = porSerie[k] || []).push(v); });
      Object.keys(porSerie).forEach(function (k) {
        var s = achar(series, k);
        var rotSerie = el('span', { class: 'prod-sub', text: s ? s.nome + (s.assunto ? ' (assunto: ' + s.assunto + ')' : '') : 'Vídeos soltos' }), restantes = porSerie[k].length;
        cartao.appendChild(rotSerie);
        porSerie[k].forEach(function (v) {
          var linha = el('div', { class: 'prod-linha' }, [el('span', { class: 'prod-titulo', text: (v.numero ? v.numero + '. ' : '') + (v.titulo || 'sem título') })]);
          linha.appendChild(chipsDaEtapa(v, function () { /* marcou "No blog": só ESTA linha sai da fila (e o nome da série, se foi a última); o resto da tela não se mexe */
            if (!v.blog_ok) return;
            linha.remove(); if (--restantes <= 0) rotSerie.remove(); if (--naFila <= 0) vazioFila.style.display = '';
          })); var tBlog = barraTempo(v.criado_em, v.data_blog, false); if (tBlog) linha.appendChild(tBlog);
          cartao.appendChild(linha);
        });
      });
    }

    /* ---------- SÉRIES ---------- */
    function resumoSerie(lista) {
      var n = lista.length;
      var conta = function (campo) { return lista.filter(function (v) { return v[campo]; }).length; };
      return n ? conta('roteiro_ok') + ' roteiros · ' + conta('gravado') + ' gravados · ' + conta('no_ar') + ' no ar · ' + conta('blog_ok') + ' no blog' : 'Nenhum vídeo ainda';
    }
    function telaSeries(area) {
      var cartao = el('div', { class: 'portal-cartao' }, [el('h2', { text: 'Séries' })]);
      area.appendChild(cartao);
      var blocoTranscricao = el('div');
      cartao.appendChild(el('div', { class: 'prod-acoes-topo' }, [botao('Nova série', function () { novaSerie(); }, false), botao('Nova série de vídeos curtos', function () { novaSerie('curtos'); }, false), botao('Transcrever falas', function () { if (blocoTranscricao.firstChild) blocoTranscricao.textContent = ''; else blocoTranscricao.appendChild(window.Transcricao.montar()); }, false)]));
      cartao.appendChild(blocoTranscricao);
      series.forEach(function (s) {
        var lista = videos.filter(function (v) { return v.serie_id === s.id; });
        var previstos = Math.max(s.total || 0, lista.length);
        var pct = previstos ? Math.round(100 * lista.filter(function (v) { return v.no_ar; }).length / previstos) : 0;
        var datasSerie = lista.map(function (v) { return v.data_postar; }).filter(Boolean).sort();
        var periodo = datasSerie.length ? P.dataBR(datasSerie[0]) + (datasSerie.length > 1 && datasSerie[datasSerie.length - 1] !== datasSerie[0] ? ' até ' + P.dataBR(datasSerie[datasSerie.length - 1]) : '') : '';
        var corpo = el('div', {}, [
          el('span', { class: 'prod-nome', text: s.nome }),
          periodo ? el('span', { class: 'prod-data', style: 'display:block', text: periodo }) : null,
          el('span', { class: 'prod-info', style: 'display:block', text: (ehCurtos(s) ? 'vídeos curtos · ' + lista.length + (lista.length === 1 ? ' vídeo' : ' vídeos') : rotuloAcesso(s) + ' · ' + resumoSerie(lista) + (s.total && !ehCurtos(s) ? ' (de ' + s.total + ' previstos)' : '')) }),
          el('div', { class: 'prod-barra' }, [el('i', { class: 'preench', style: 'width:' + pct + '%' })])
        ]);
        var linha = el('div', { class: 'prod-linha', style: 'cursor:pointer' }, [el('div', { style: 'flex:1;min-width:200px' }, [corpo])]);
        linha.addEventListener('click', function (e) { if (e.target.tagName !== 'BUTTON') { abaSerieDe = null; forcarAbaSerie = null; irPara('series', s.id); } });
        cartao.appendChild(linha);
      });
      var soltos = videos.filter(function (v) { return !v.serie_id; });
      var ls = el('div', { class: 'prod-linha', style: 'cursor:pointer' }, [el('div', {}, [el('span', { class: 'prod-titulo', text: 'Vídeos soltos' }), el('span', { class: 'prod-sub', text: resumoSerie(soltos) })])]);
      ls.addEventListener('click', function (e) { if (e.target.tagName !== 'BUTTON') irPara('series', 'soltos'); }); /* tocar na linha abre, igual às séries */
      cartao.appendChild(ls);
    }

    function novaSerie(tipo) {
      var nome = window.prompt(tipo === 'curtos' ? 'Nome da série de vídeos curtos:' : 'Nome da série:');
      if (!nome || !nome.trim()) return;
      C.from('prod_series').insert(tipo === 'curtos' ? { nome: nome.trim(), tipo: 'curtos' } : { nome: nome.trim() }).select('*').single().then(function (r) {
        if (r.error) { window.alert('Não consegui criar: ' + P.traduzErro(r.error.message)); return; }
        series.push(r.data); irPara('series', r.data.id);
      });
    }

    function telaSerie(area, id) {
      var s = id === 'soltos' ? null : achar(series, id);
      if (id !== 'soltos' && !s) { serieAberta = null; guardarEstado(); return telaSeries(area); }
      var lista = videos.filter(function (v) { return (v.serie_id || null) === (s ? s.id : null); }).sort(function (a, b) { return (a.temporada || 1) - (b.temporada || 1) || (a.numero || 0) - (b.numero || 0); });
      var temporadaAtual = lista.reduce(function (m, v) { return Math.max(m, v.temporada || 1); }, 1), temporadasDaSerie = {}; lista.forEach(function (v) { temporadasDaSerie[v.temporada || 1] = 1; });
      /* na mesma linha do ← Voltar: "Série" (as informações) e "Vídeos" (a lista); depois do vídeo, volta já na lista */
      var abaS = forcarAbaSerie || (s ? (String(abaSerieDe) === String(id) ? abaSerie : 'serie') : 'videos');
      var botSerie = el('button', { type: 'button', role: 'tab', class: 'portal-aba', text: nomeCurto(s ? s.nome : 'Série') });
      var botVideos = el('button', { type: 'button', role: 'tab', class: 'portal-aba', text: 'Vídeos' });
      function mostrarAbaSerie(q) {
        abaS = q; forcarAbaSerie = null;
        if (s) { abaSerie = q; abaSerieDe = id; }
        botSerie.className = 'portal-aba' + (q === 'serie' ? ' ativa' : ''); botVideos.className = 'portal-aba' + (q === 'videos' ? ' ativa' : '');
        cab.style.display = blocoApagarSerie.style.display = q === 'serie' ? '' : 'none';
        vc.style.display = q === 'videos' ? '' : 'none';
        guardarEstado();
      }
      botSerie.addEventListener('click', function () { mostrarAbaSerie('serie'); });
      botVideos.addEventListener('click', function () { mostrarAbaSerie('videos'); });
      area.appendChild(barraNivel(null, [{ nome: 'Séries', ir: function () { irPara('series'); } }], s ? [botSerie, botVideos] : []));
      var curtos = ehCurtos(s);
      var cab = el('div', { class: 'portal-cartao' }, [el('h2', { text: s ? s.nome : 'Vídeos soltos' })]);
      area.appendChild(cab);
      var msg = el('p', { class: 'portal-msg' });
      var apagar = null;

      if (s) {
        var nome = el('input', { type: 'text', maxlength: '120' }); nome.value = s.nome;
        var assunto = el('input', { type: 'text', maxlength: '60', placeholder: 'Assunto do blog (geralmente o nome da série)' }); assunto.value = s.assunto || '';
        var total = el('input', { type: 'number', min: '1', max: '200', placeholder: 'Quantos vídeos' }); total.value = s.total || '';
        if (curtos) cab.appendChild(campo('Nome', nome));
        else {
        cab.appendChild(fila([1.4, 1.4, 0.8], [campo('Nome', nome), campo('Assunto no blog', assunto), campo('Quantos vídeos terá', total)]));
        cab.appendChild(campo('Série pública ou de membros', escolhaAcesso(s.acesso, function (v) { gravar('prod_series', series, s, { acesso: v }).then(function (r) { if (!r.error) avisoFlutuante('Salvo'); }); })));
        cab.appendChild(el('p', { class: 'prod-vazio', style: 'margin:-8px 0 14px', text: 'Os vídeos novos já nascem assim, mas cada vídeo pode ser diferente (por exemplo, o primeiro público).' }));
        }
        /* os campos da série salvam sozinhos (nome vazio não apaga o que já estava) */
        var tempoS = null;
        function salvarSerieSozinha() {
          var c = curtos ? {} : { assunto: assunto.value.trim() || null, total: total.value ? +total.value : null };
          if (nome.value.trim()) c.nome = nome.value.trim();
          gravar('prod_series', series, s, c).then(function (r) { if (!r.error) avisoFlutuante('Salvo'); });
        }
        (curtos ? [nome] : [nome, assunto, total]).forEach(function (c) { ['input', 'change'].forEach(function (ev) { c.addEventListener(ev, function () { clearTimeout(tempoS); tempoS = setTimeout(salvarSerieSozinha, 1000); }); }); });
        /* a série começa na data do primeiro vídeo: os outros ficam uma semana depois um do outro (os que já estão no ar não mudam) */
        var datas = botao('Ajustar as datas dos vídeos', function () {
          var primeiro = lista[0];
          if (!primeiro || !primeiro.data_postar) { P.mensagem(msg, 'Coloque primeiro a data (disponível para membros) do primeiro vídeo. Os outros vêm uma semana depois, um do outro.', 'erro'); return; }
          var mudar = lista.map(function (v, i) { return { v: v, d: somarDias(primeiro.data_postar, 7 * i) }; }).filter(function (x) { return x.v !== primeiro && !x.v.no_ar; });
          Promise.all(mudar.map(function (x) { return gravar('prod_videos', videos, x.v, { data_postar: x.d }); })).then(function () { mudar.forEach(function (x) { if (linhasVideos[x.v.id]) linhasVideos[x.v.id].atualizar(); }); P.mensagem(msg, 'Datas ajustadas a partir do primeiro vídeo.', 'ok'); });
        });
        var mais = botao('Criar os vídeos que faltam', function () {
          var n = total.value ? +total.value : 0, daTemporada = lista.filter(function (v) { return (v.temporada || 1) === temporadaAtual; });
          if (!n || n <= daTemporada.length) { P.mensagem(msg, 'Escreva em "Quantos vídeos terá" um número maior que os vídeos que já existem.', 'erro'); return; }
          var novos = [];
          for (var i = daTemporada.length + 1; i <= n; i++) novos.push({ serie_id: s.id, numero: i, temporada: temporadaAtual, titulo: 'Vídeo ' + i, acesso: s.acesso || 'publico' });
          C.from('prod_videos').insert(novos).select('*').then(function (r) {
            if (r.error) { P.mensagem(msg, P.traduzErro(r.error.message), 'erro'); return; }
            (r.data || []).forEach(function (v) { videos.push(v); lista.push(v); vc.insertBefore(montarLinhaVideo(v), marcaFimVideos); }); vazioV.style.display = 'none';
          });
        });
        /* discreto de propósito: fica no fim da tela, longe dos outros botões, como texto pequeno */
        apagar = P.botaoApagar('Excluir esta série');
        apagar.addEventListener('click', function () {
          if (!window.confirm('Excluir a série "' + s.nome + '" com ' + lista.length + (lista.length === 1 ? ' vídeo' : ' vídeos') + (curtos ? '' : ' e todos os cortes') + '? Não dá para desfazer.')) return;
          C.from('prod_series').delete().eq('id', s.id).then(function (r) {
            if (r.error) { P.mensagem(msg, P.traduzErro(r.error.message), 'erro'); return; }
            var ids = videos.filter(function (v) { return v.serie_id === s.id; }).map(function (v) { return v.id; });
            videos = videos.filter(function (v) { return v.serie_id !== s.id; });
            cortes = cortes.filter(function (c) { return ids.indexOf(c.video_id) < 0; });
            series = series.filter(function (x) { return x.id !== s.id; });
            irPara('series');
          });
        });
        if (!curtos) cab.appendChild(el('div', { class: 'portal-acoes' }, [datas, mais]));
        cab.appendChild(msg);
      } else cab.appendChild(msg);

      var vc = el('div', { class: 'portal-cartao' }, [el('h2', { text: curtos ? 'Vídeos curtos' : 'Vídeos' })]);
      area.appendChild(vc);
      var vazioV = el('p', { class: 'prod-vazio', text: curtos ? 'Nenhum vídeo curto ainda. Toque em "Novo vídeo curto".' : s ? 'Nenhum vídeo ainda. Escreva "Quantos vídeos terá" e toque em "Criar os vídeos que faltam", ou use "Novo vídeo".' : 'Nenhum vídeo solto.' }); vazioV.style.display = lista.length ? 'none' : ''; vc.appendChild(vazioV);
      var linhasVideos = {};
      var temporadaVista = null, haTemporadas = Object.keys(temporadasDaSerie).length > 1;
      function montarLinhaVideo(v) {
        var nc = cortesDe(v.id).length;
        var miniatura = v.capa_url ? el('img', { class: 'prod-mini' + (curtos ? ' prod-mini-curto' : ''), src: v.capa_url, alt: '' }) : null;
        var dataSp = el('span', { class: 'prod-data' }), infoSp = el('span', { class: 'prod-info' });
        var tempoNo = barraTempo(v.criado_em, fimDoVideo(v), v.no_ar);
        var linha = el('div', { class: 'prod-linha', style: 'cursor:pointer' }, [
          miniatura,
          el('div', { style: 'flex:1;min-width:200px' }, [
            el('span', { class: 'prod-nome', text: (v.numero ? v.numero + '. ' : '') + (v.titulo || 'sem título') }),
            el('span', { style: 'display:block' }, [dataSp, infoSp]),
            chipsDaEtapa(v),
            tempoNo
          ])
        ]);
        linha.atualizar = function () { /* só os textos que dependem da data; a linha não é refeita */
          dataSp.textContent = comDia(v.data_postar);
          infoSp.textContent = ' · ' + rotuloAcesso(v) + (v.data_publico && rotuloAcesso(v) === 'público' ? ' (público em ' + comDia(v.data_publico) + ')' : '') + (curtos ? '' : ' · ' + nc + (nc === 1 ? ' corte' : ' cortes'));
          var novo = barraTempo(v.criado_em, fimDoVideo(v), v.no_ar);
          if (tempoNo && novo) { tempoNo.replaceWith(novo); tempoNo = novo; }
        };
        linha.atualizar();
        linha.addEventListener('click', function (e) { if (!/^(BUTTON|A)$/.test(e.target.tagName)) irPara('series', serieAberta, v.id); });
        linhasVideos[v.id] = linha;
        return linha;
      }
      lista.forEach(function (v) {
        if (haTemporadas && (v.temporada || 1) !== temporadaVista) { temporadaVista = v.temporada || 1; vc.appendChild(el('hr', { class: 'prod-divisa' })); vc.appendChild(el('p', { class: 'prod-grupo', text: temporadaVista + 'ª temporada' })); } /* divisa entre as temporadas da mesma série */
        vc.appendChild(montarLinhaVideo(v));
      });
      var marcaFimVideos = document.createComment(''); vc.appendChild(marcaFimVideos);
      if (rolarParaFimDaLista) { /* depois do desenho da tela: leva o fim da lista (último vídeo e Novo vídeo) para dentro da tela */
        rolarParaFimDaLista = false;
        
        
      }
      /* o botão fica depois do último vídeo; o novo já vem com o número seguinte e a data uma semana depois do último */
      vc.appendChild(el('div', { class: 'prod-acoes-topo', style: 'margin-top:14px' }, [
        curtos ? botao('Novo vídeo curto', function () {
          var prox = lista.reduce(function (m, v) { return Math.max(m, v.numero || 0); }, 0) + 1;
          C.from('prod_videos').insert({ serie_id: s.id, numero: prox, temporada: 1, titulo: 'Vídeo curto ' + prox, acesso: s.acesso || 'publico' }).select('*').single().then(function (r) {
            if (r.error) { P.mensagem(msg, P.traduzErro(r.error.message), 'erro'); return; }
            videos.push(r.data); irPara('series', serieAberta, r.data.id);
          });
        }, false) : botao('Novo vídeo', function () {
          var prox = lista.filter(function (v) { return (v.temporada || 1) === temporadaAtual; }).reduce(function (m, v) { return Math.max(m, v.numero || 0); }, 0) + 1;
          var ultima = lista.map(function (v) { return v.data_postar; }).filter(Boolean).sort().pop();
          var novoVideo = { serie_id: s ? s.id : null, numero: prox, temporada: temporadaAtual, titulo: 'Vídeo ' + prox, acesso: s ? (s.acesso || 'publico') : 'publico' };
          if (ultima) novoVideo.data_postar = somarDias(ultima, 7);
          C.from('prod_videos').insert(novoVideo).select('*').single().then(function (r) {
            if (r.error) { P.mensagem(msg, P.traduzErro(r.error.message), 'erro'); return; }
            videos.push(r.data); irPara('series', serieAberta, r.data.id);
          });
        }, false),
        curtos ? null : botao('Importar do Notas', function () {
          if (areaNotas.firstChild) { areaNotas.textContent = ''; return; }
          var cx = el('textarea', { rows: '8', placeholder: 'Cole aqui a nota inteira' }), res = el('p', { class: 'prod-sub', text: '' });
          var jaNoAr = el('input', { type: 'checkbox', id: 'notasNoAr', checked: 'checked' });
          var ok = botao('Criar o vídeo', function () {
            var n = lerNotaDoNotas(cx.value);
            if (!n.titulo) { P.mensagem(msg, 'Cole a nota primeiro.', 'erro'); return; }
            var prox = lista.filter(function (x) { return (x.temporada || 1) === temporadaAtual; }).reduce(function (m, x) { return Math.max(m, x.numero || 0); }, 0) + 1;
            var novo = { serie_id: s ? s.id : null, numero: prox, temporada: temporadaAtual, titulo: n.titulo, acesso: s ? (s.acesso || 'publico') : 'publico', texto_postagem: n.texto || null, tags: n.tags || null, cards: n.cards || null };
            if (n.roteiroBlocos) novo.roteiro_blocos = n.roteiroBlocos; else if (n.roteiro) novo.roteiro = n.roteiro;
            if (jaNoAr.checked) { novo.roteiro_ok = true; novo.gravado = true; novo.editado = true; novo.edicao_fina = true; novo.seo_ok = true; novo.no_ar = true; }
            C.from('prod_videos').insert(novo).select('*').single().then(function (r) {
              if (r.error) { P.mensagem(msg, P.traduzErro(r.error.message), 'erro'); return; }
              videos.push(r.data); irPara('series', serieAberta, r.data.id);
            });
          }, false);
          cx.addEventListener('input', function () {
            var n = lerNotaDoNotas(cx.value), nb = n.roteiroBlocos ? 1 + n.roteiroBlocos.blocos.length + (n.roteiroBlocos.conclusao ? 1 : 0) : 0;
            res.textContent = cx.value.trim() ? (n.titulo + ' · ' + (nb ? nb + ' blocos' : n.roteiro ? 'roteiro' : 'sem roteiro') + ' · ' + (n.texto ? 'texto' : 'sem texto') + ' · ' + (n.cards ? n.cards.split('\n').length + ' card(s)' : 'sem cards') + ' · ' + (n.tags ? n.tags.split(',').length + ' tags' : 'sem tags')) : '';
          });
          areaNotas.appendChild(el('div', { class: 'barra-ocre', style: 'margin:14px 0' }, [cx, res, el('label', { style: 'display:flex;gap:8px;align-items:center;margin:8px 0' }, [jaNoAr, document.createTextNode('Já está no YouTube')]), el('div', { class: 'portal-acoes' }, [ok])]));
        }),
        s && !curtos ? botao('Nova temporada', function () {
          if (!window.confirm('Começar a ' + (temporadaAtual + 1) + 'ª temporada desta série? O primeiro vídeo dela será o número 1.')) return;
          var ultima = lista.map(function (v) { return v.data_postar; }).filter(Boolean).sort().pop();
          var novoVideo = { serie_id: s.id, numero: 1, temporada: temporadaAtual + 1, titulo: 'Vídeo 1', acesso: s.acesso || 'publico' };
          if (ultima) novoVideo.data_postar = somarDias(ultima, 7);
          C.from('prod_videos').insert(novoVideo).select('*').single().then(function (r) {
            if (r.error) { P.mensagem(msg, P.traduzErro(r.error.message), 'erro'); return; }
            videos.push(r.data); irPara('series', serieAberta, r.data.id);
          });
        }, false) : null
      ]));
      var areaNotas = el('div', {}); vc.appendChild(areaNotas);
      vc.appendChild(el('div', { class: 'portal-acoes', style: 'margin:18px 0 0' }, [botaoVoltar(function () { irPara('series'); })])); /* ← Voltar também embaixo */
      var blocoApagarSerie = el('div', { style: 'margin:56px 0 8px;text-align:center' }, apagar ? [apagar] : []);
      area.appendChild(blocoApagarSerie);
      mostrarAbaSerie(abaS);
      nos = { cab: cab, blocoApagar: blocoApagarSerie, vc: vc };
    }

    /* ---------- UM VÍDEO ---------- */
    function telaVideo(area, v) {
      var s = serieDe(v), msg = el('p', { class: 'portal-msg' }), curto = ehCurtos(s);
      /* na mesma linha do ← Voltar: "Vídeo" (tudo o que já havia) e "Cortes" (os cortes do vídeo) */
      var abaAtual = abaVideoDe === v.id ? abaVideo : 'video';
      var botVideo = el('button', { type: 'button', role: 'tab', class: 'portal-aba', text: nomeCurto((v.numero ? v.numero + ' ' : '') + (v.titulo || 'Vídeo')) });
      var botCortes = el('button', { type: 'button', role: 'tab', class: 'portal-aba', text: 'Cortes' });
      var botCorte = el('button', { type: 'button', role: 'tab', class: 'portal-aba', text: 'Corte' });
      if (curto) botCortes.style.display = 'none'; /* vídeo curto: sem cortes */
      botCorte.style.display = !curto && cortesDe(v.id).length ? '' : 'none';
      function nomeDoCorteAberto() { var c = cortesDe(v.id).filter(function (x) { return x.id === corteAberto; })[0] || cortesDe(v.id).slice(-1)[0]; return c ? nomeCurto(c.titulo || 'Corte') : 'Corte'; }
      var editores = {}; /* um editor por corte; só o corte aberto aparece, para não editar um em cima do outro */
      function mostrarAbaVideo(qual) {
        var ultimo = cortesDe(v.id).slice(-1)[0];
        if (curto && qual !== 'video') qual = 'video'; /* vídeo curto: só a tela do vídeo, igual ao vídeo longo */
        if (qual === 'corte' && !ultimo) qual = 'cortes';
        if (qual === 'corte' && !editores[corteAberto]) corteAberto = ultimo.id;
        abaAtual = qual; abaVideo = qual; abaVideoDe = v.id;
        botCorte.textContent = nomeDoCorteAberto();
        botVideo.className = 'portal-aba' + (qual === 'video' ? ' ativa' : ''); botCortes.className = 'portal-aba' + (qual === 'cortes' ? ' ativa' : ''); botCorte.className = 'portal-aba' + (qual === 'corte' ? ' ativa' : '');
        cartao.style.display = blocoApagar.style.display = qual === 'video' ? '' : 'none';
        cc.style.display = qual === 'cortes' ? '' : 'none';
        ce.style.display = qual === 'corte' ? '' : 'none';
        Object.keys(editores).forEach(function (id) { editores[id].style.display = id === String(corteAberto) ? '' : 'none'; });
        guardarEstado();
      }
      botCorte.addEventListener('click', function () { mostrarAbaVideo('corte'); });
      botVideo.addEventListener('click', function () { mostrarAbaVideo('video'); });
      botCortes.addEventListener('click', function () { mostrarAbaVideo('cortes'); });
      function salvarEIr(fn) { clearTimeout(tempoSalvar); salvarSozinho(); fn(); }
      /* a linha corre para o lado, então leva os nomes: séries · nome da série · vídeos · nome do vídeo · cortes · nome do corte (o aberto em ocre) */
      var irSerie = function (aba) { return function () { salvarEIr(function () { forcarAbaSerie = aba; rolarParaFimDaLista = aba === 'videos'; var dest = s ? s.id : (serieAberta || 'soltos'); abaSerie = aba; abaSerieDe = dest; irPara('series', dest); }); }; };
      var irSeries = { nome: 'Séries', ir: function () { salvarEIr(function () { irPara('series'); }); } };
      area.appendChild(barraNivel(null, s
        ? [irSeries, { nome: nomeCurto(s.nome), ir: irSerie('serie') }, { nome: curto ? 'Vídeos curtos' : 'Vídeos', ir: irSerie('videos') }]
        : [irSeries, { nome: 'Vídeos', ir: irSerie('videos') }],
        [botVideo, botCortes, botCorte]));
      var cartao = el('div', { class: 'portal-cartao' }, [el('h2', { text: nomeVideo(v) })]);
      /* o vídeo tem DUAS páginas: informações (título, capa, link, etapas) à esquerda e roteiro, texto, tags e cards à direita; os CORTES são outro nível (vira a página): lista à esquerda, o corte aberto à direita */
      function irParaCortes() { salvarEIr(function () { var u = cortesDe(v.id).slice(-1)[0]; if (u && !cortesDe(v.id).some(function (x) { return x.id === corteAberto; })) corteAberto = u.id; abaVideo = 'corte'; abaVideoDe = v.id; ctx.entrar(tela, 'p1'); }); }
      var botoesCortesN = [];
      var botaoCortes = function () { if (curto) return document.createComment(''); /* vídeo curto não tem cortes */ var b = botao('Cortes (' + cortesDe(v.id).length + ') ›', irParaCortes); botoesCortesN.push(b); return el('div', { class: 'portal-acoes', style: 'margin:0 0 8px' }, [b]); };
      cartao.appendChild(botaoCortes());
      area.appendChild(cartao);

      var titulo = el('input', { type: 'text', maxlength: '160' }); titulo.value = v.titulo || '';
      var capaTexto = el('input', { type: 'text', maxlength: '160', placeholder: 'O que está escrito na capa do vídeo' }); capaTexto.value = v.capa_texto || '';
      var numero = el('input', { type: 'number', min: '1' }); numero.value = v.numero || '';
      var temporada = el('input', { type: 'number', min: '1' }); temporada.value = v.temporada || 1;
      var data = { get value() { return v.data_postar || ''; } }; /* a data de membros e a de público agora são as da barra de etapas; aqui só leem o vídeo */
      var link = el('input', { type: 'url', placeholder: 'https://youtu.be/...' }); link.value = v.link_youtube || '';
      var roteiro = el('textarea', { rows: '12', placeholder: 'Roteiro do vídeo' }); roteiro.value = v.roteiro || ''; roteiro.style.minHeight = '220px';
      var texto = el('textarea', { rows: '10', placeholder: curto ? 'Texto que vai junto com o vídeo: descrição e hashtags' : 'Texto que vai junto com o vídeo: descrição, capítulos e hashtags, do jeito que vai para o YouTube' }); texto.value = v.texto_postagem || (curto ? '\n\n' + String(TEXTO_FIXO_CURTO || '').replace(/\s+$/, '') : fimDescricao()); /* vídeo sem texto ainda já nasce com a linha e a palavra Capítulos */
      var tags = el('textarea', { rows: '3', placeholder: 'tag1, tag2, tag3' }); tags.value = v.tags || '';
      var cardsTxt = el('textarea', { rows: '4', placeholder: 'Um card por linha, no máximo 5, assim: 03:45:12 Título do vídeo do card' }); cardsTxt.value = v.cards || '';
      var cardsLista = el('div', {});
      var avisoCards = el('p', { class: 'prod-sub', text: '' });
      var estadoSalvo = el('span', { class: 'prod-sub', text: '' });
      cartao.appendChild(fila([1, 1], [campo('Título', titulo, function () { return titulo.value.trim(); }), campo('Texto da capa', capaTexto, function () { return capaTexto.value.trim(); })]));
      /* T (temporada), N (número) e Link numa linha só, também no celular; o link vira o ícone depois de colado */
      numero.setAttribute('max', '99'); temporada.setAttribute('max', '99'); link.placeholder = 'Colar o link';
      cartao.appendChild(fila([0.45, 0.45, 2], [campo('T', temporada), campo('N', numero), campo('Link', link)], true));
      /* vídeo curto: a data de postar é UMA só, como a do corte; é ela que aparece no To do e dá o horário do planeta */
      if (curto) {
        var dataPostarC = el('input', { type: 'date' }); dataPostarC.value = v.data_postar || '';
        dataPostarC.addEventListener('change', function () { gravar('prod_videos', videos, v, { data_postar: dataPostarC.value || null }); });
        P.aoTerminarData(dataPostarC, function () { atualizarJupiter(); });
        cartao.appendChild(el('div', { class: 'data-coluna', style: 'display:flex;align-items:center;gap:8px;flex-wrap:nowrap;white-space:nowrap;margin:0 0 8px' }, [v.criado_em ? el('span', { text: curta(String(v.criado_em).slice(0, 10)) + ' até', style: 'color:var(--preto-tinta,#16233F)' }) : null, dataPostarC]));
      }
      /* horário de Júpiter é para o dia em que o vídeo fica PÚBLICO; vídeo só de membros (ou sem data pública) usa a data dos membros */
      /* vídeo curto: o horário do planeta é para o dia do Instagram ou do TikTok (a que tiver data primeiro) */
      function dataCurtoPostar() { var d = v.datas_etapas || {}, l = [d.instagram, d.tiktok].filter(Boolean).sort(); return v.data_postar || l[0] || d.shorts || fimDoVideo(v) || ''; }
      function dataDeJupiter() { if (curto) return dataCurtoPostar(); return (rotuloAcesso(v) === 'público' && dataPublico.value) || data.value; }
      var jupV = el('span', { class: 'prod-jup', text: textoJupiter(curto ? dataCurtoPostar() : (rotuloAcesso(v) === 'público' && v.data_publico) || v.data_postar, v) });
      function atualizarJupiter() { jupV.textContent = textoJupiter(dataDeJupiter(), v); pintarJupFim(); }
      function aoTrocarAcesso() { /* Público/Membros: troca SÓ o que depende disso (o passo Público da barra, o prazo, o horário); a tela não é refeita */
        ajustarPublico(v); atualizarJupiter();
        var novoT = barraTempo(v.criado_em, fimDoVideo(v), v.no_ar);
        if (tempoV && novoT) { tempoV.replaceWith(novoT); tempoV = novoT; } else if (tempoV) { tempoV.remove(); tempoV = null; }
      }
      var dataPublico = { get value() { return v.data_publico || ''; } };
      /* tudo na MESMA linha: público/membros, disponível para membros, fica público em e as duas datas limite (opcionais; sem data o vídeo fica no fim do To Do).
         No celular quebra em duas: as três primeiras em cima, as datas limite embaixo. O horário de Júpiter vem depois. */
      var linhaGrupo = function (filhos) { return el('div', { style: 'display:flex;flex-wrap:wrap;gap:0 16px;align-items:flex-start' }, filhos); };
      if (!curto) cartao.appendChild(el('div', { style: 'display:flex;flex-wrap:wrap;gap:0 28px;align-items:flex-start;margin:0 0 6px' }, [
        linhaGrupo([
          campo('Vídeo público ou de membros', escolhaAcesso(v.acesso, function (a) { v.acesso = a; gravar('prod_videos', videos, v, { acesso: a }).then(function (r) { if (!r.error) { avisoFlutuante('Salvo'); clearTimeout(tempoSalvar); salvarSozinho(); aoTrocarAcesso(); } }); })),
        ]),
      ]));
      cartao.appendChild(jupV);
      var capaUrl = v.capa_url || '', capaNova = null;
      var previa = el('img', { alt: '', style: 'display:none;width:100%;max-width:420px;height:auto;margin:0 0 10px;border:1px solid var(--azul-egipcio-claro,#1F5FA3)' });
      var escolher = el('input', { type: 'file', accept: 'image/*', style: 'display:none' });
      var botImg = P.botaoApagar('Trocar a foto'); /* discreto: texto pequeno, apagado e sublinhado */
      var botTirar = P.botaoApagar('Remover');
      function mostrarCapa() {
        previa.style.display = capaUrl ? 'block' : 'none'; if (capaUrl) previa.src = capaUrl;
        botImg.textContent = capaUrl ? 'Trocar a foto' : 'Escolher a foto';
        botTirar.style.display = capaUrl ? '' : 'none';
      }
      botImg.addEventListener('click', function () { escolher.click(); });
      botTirar.addEventListener('click', function () { capaUrl = ''; capaNova = null; mostrarCapa(); gravar('prod_videos', videos, v, { capa_url: null }).then(function () { pintarEtapas(v); marcarSeoSePronto(); }); });
      escolher.addEventListener('change', function () {
        var arq = escolher.files && escolher.files[0]; escolher.value = '';
        if (!arq) return;
        P.mensagem(msg, 'Preparando a imagem...');
        prepararImagem(arq).then(function (blob) { capaNova = blob; capaUrl = URL.createObjectURL(blob); mostrarCapa(); enviarCapaAgora(); })
          .catch(function () { P.mensagem(msg, 'Não consegui ler essa imagem. Tente outra (JPEG ou PNG).', 'erro'); });
      });
      cartao.appendChild(el('span', { class: 'prod-rotulo prod-fixo', text: 'Capa' }));
      cartao.appendChild(previa);
      cartao.appendChild(el('div', { class: 'portal-acoes', style: 'margin-bottom:14px;align-items:center;gap:22px' }, [botImg, botTirar, escolher]));
      mostrarCapa();
      cartao.appendChild(el('span', { class: 'prod-rotulo prod-fixo', text: 'Etapas' }));
      cartao.appendChild(chipsDaEtapa(v, null, function () { atualizarJupiter(); marcarSeoSePronto(); agendarSalvar(); }, true));
      var tempoV = barraTempo(v.criado_em, fimDoVideo(v), v.no_ar); if (tempoV) cartao.appendChild(tempoV);
      var faltaSeoLinha = el('p', { class: 'prod-sub', style: 'margin:-4px 0 12px;color:var(--terracota,#A03E25)' });
      cartao.appendChild(faltaSeoLinha);
      var cartaoInfo = cartao; /* a partir daqui é a página do roteiro (direita) */
      cartao = el('div', { class: 'portal-cartao' });
      cartao.appendChild(botaoCortes());
      /* vídeos novos: roteiro em blocos (gancho, bloco 1, 2..., conclusão). Vídeos com roteiro antigo escrito no campo único ficam como estão. */
      var usaBlocos = v.roteiro_blocos != null || !(v.roteiro && v.roteiro.trim());
      var rb = v.roteiro_blocos ? { gancho: v.roteiro_blocos.gancho || '', blocos: (v.roteiro_blocos.blocos && v.roteiro_blocos.blocos.length ? v.roteiro_blocos.blocos : ['']).slice(), conclusao: v.roteiro_blocos.conclusao || '', titulos: (v.roteiro_blocos.titulos || []).slice() } : { gancho: '', blocos: [''], conclusao: '', titulos: [] };
      while (rb.titulos.length < rb.blocos.length) rb.titulos.push(''); /* título de cada bloco: é o que entra nos capítulos */
      function itensBlocos() {
        var l = [{ nome: 'Gancho', texto: rb.gancho }];
        rb.blocos.forEach(function (t, i) { l.push({ nome: 'Bloco ' + (i + 1), titulo: String(rb.titulos[i] || '').trim(), texto: t }); });
        l.push({ nome: 'Conclusão', texto: rb.conclusao });
        return l;
      }
      var areaBlocos = el('div', {});
      function caixaBloco(rotulo, valor, dica, aoMudar) {
        var t = el('textarea', { rows: '6', placeholder: dica }); t.value = valor;
        t.addEventListener('input', function () { aoMudar(t.value); agendarSalvar(); });
        var c = campo(rotulo, t); c.firstChild.classList.add('rotulo-ocre');
        return el('div', {}, [c]); /* cada bloco é editável e salva sozinho; quem copia é o botão Copiar do roteiro inteiro */
      }
      /* Os blocos são montados UMA vez. "+ bloco" acrescenta só a caixa nova no fim; Apagar tira só a caixa dele; nada mais na tela se mexe. */
      var itensNos = [], listaBlocos = el('div', {});
      function renumerarBlocos() {
        itensNos.forEach(function (it, i) { it.rot.textContent = 'Bloco ' + (i + 1); it.ta.placeholder = 'O que vai no bloco ' + (i + 1); it.acoes.style.display = itensNos.length > 1 ? '' : 'none'; });
      }
      function novoBloco(texto, tituloBloco) {
        var it = {};
        var ta = el('textarea', { rows: '6' }); ta.value = texto;
        var ti = el('input', { type: 'text', placeholder: 'Título do bloco (entra nos capítulos)' }); ti.value = tituloBloco || '';
        var c = campo('', ta); c.firstChild.classList.add('rotulo-ocre'); /* Copiar fixo no fim da linha do título do bloco: é o título que vai para a edição do vídeo */
        var cpB = P.botaoApagar('Copiar'); cpB.style.flex = 'none';
        cpB.addEventListener('click', function () { var tt = ti.value.trim(); if (!tt) return; copiarTexto(tt).then(function () { avisoFlutuante('Título copiado'); }, function () { avisoFlutuante('Não consegui copiar', true); }); });
        ti.style.flex = '1'; ti.style.minWidth = '0';
        if (!curto) c.insertBefore(el('div', { style: 'display:flex;align-items:flex-end;gap:14px' }, [ti, cpB]), ta); /* título do bloco só serve para capítulos */
        var tirar = P.botaoApagar('Apagar'); /* detalhe discreto, no fim do bloco */
        var acoes = el('div', { class: 'portal-acoes', style: 'margin:0 0 14px' }, [tirar]);
        it.raiz = el('div', {}, [c, acoes]); it.rot = c.firstChild; it.ta = ta; it.acoes = acoes;
        ta.addEventListener('input', function () { rb.blocos[itensNos.indexOf(it)] = ta.value; agendarSalvar(); });
        ti.addEventListener('input', function () { rb.titulos[itensNos.indexOf(it)] = ti.value; agendarSalvar(); });
        tirar.addEventListener('click', function () {
          var i = itensNos.indexOf(it);
          if (rb.blocos[i].trim() && !window.confirm('Apagar o bloco ' + (i + 1) + ' com o texto dele? Não dá para desfazer.')) return;
          rb.blocos.splice(i, 1); rb.titulos.splice(i, 1); itensNos.splice(i, 1); it.raiz.remove(); renumerarBlocos(); agendarSalvar();
        });
        return it;
      }
      function montarBlocos() {
        areaBlocos.appendChild(caixaBloco('Gancho', rb.gancho, 'O que vai no gancho: fisgue a pessoa', function (x) { rb.gancho = x; }));
        rb.blocos.forEach(function (txt, i) { var it = novoBloco(txt, rb.titulos[i]); itensNos.push(it); listaBlocos.appendChild(it.raiz); });
        renumerarBlocos();
        areaBlocos.appendChild(listaBlocos);
        areaBlocos.appendChild(el('div', { class: 'portal-acoes', style: 'margin:0 0 14px' }, [botao('+ bloco', function () {
          rb.blocos.push(''); rb.titulos.push('');
          var it = novoBloco('', ''); itensNos.push(it); listaBlocos.appendChild(it.raiz); renumerarBlocos(); agendarSalvar();
        }, false)]));
        areaBlocos.appendChild(caixaBloco('Conclusão', rb.conclusao, 'O que vai na conclusão', function (x) { rb.conclusao = x; }));
      }
      var linkRoteiro = el('div', { class: 'portal-acoes', style: 'margin:0 0 8px' }, [botao('Gravar com o roteiro (tela cheia)', function () {
        modoGravacao(titulo.value, usaBlocos ? itensBlocos() : [{ nome: '', texto: roteiro.value }]);
      }, false)]);
      /* o roteiro inteiro em um texto só (tocar no nome "Roteiro"): cada bloco com o nome em cima (Gancho, Bloco 1, ..., Conclusão); blocos vazios ficam de fora */
      var roteiroTodo = function () {
        if (!usaBlocos) return roteiro.value.trim();
        return itensBlocos().filter(function (i) { return i.texto.trim(); }).map(function (i) { return i.nome + '\n' + i.texto.trim(); }).join('\n\n');
      };
      if (usaBlocos) { var rotRot = rotuloCopiavel('Roteiro', roteiroTodo); rotRot.classList.add('rotulo-ocre'); cartao.appendChild(rotRot); montarBlocos(); cartao.appendChild(areaBlocos); }
      else { var cRot = campo('Roteiro', roteiro, roteiroTodo); cRot.firstChild.classList.add('rotulo-ocre'); cartao.appendChild(cRot); }
      /* o roteiro só vira "pronto" quando você disser que terminou (às vezes ainda está sendo escrito) */
      var copiarRoteiro = P.botaoApagar('Copiar');
      copiarRoteiro.addEventListener('click', function () {
        var txt = roteiroTodo(); if (!txt) return;
        copiarTexto(txt).then(function () { avisoFlutuante('Roteiro copiado'); }, function () { avisoFlutuante('Não consegui copiar', true); });
      });
      cartao.appendChild(el('div', { class: 'prod-chips', style: 'margin:0 0 10px;align-items:center;gap:18px' }, [chip('Terminei o roteiro', !!v.roteiro_ok, function () { marcarEtapa(v, 'roteiro_ok', !v.roteiro_ok); }, { 'data-video': v.id, 'data-etapa': 'roteiro_ok' }), copiarRoteiro]));
      cartao.appendChild(linkRoteiro);
      cartao.appendChild(campo('Texto que vai junto', texto, function () { return texto.value; }));
      /* nos capítulos (depois da palavra "Capítulos"), uma linha "2:28 1" vira "02:28 Título do bloco 1" NA HORA, sem sair do campo.
         Só espera quando o número poderia continuar (10 ou mais blocos: o "1" pode ser o começo de "12"); aí vale ao dar Enter ou ao sair do campo. */
      var expandindoCapitulos = false;
      function expandirCapitulos(emEdicao) {
        if (curto || !usaBlocos || expandindoCapitulos) return;
        var pos = texto.selectionStart, achou = false, mudou = false, ini = 0, desloc = 0, novoPos = pos, linhaCursor = texto.value.slice(0, pos).split('\n').length - 1;
        var linhas = texto.value.split('\n'), saida = [];
        linhas.forEach(function (l, i) {
          var fim = ini + l.length, nova = l;
          if (!achou) { if (/^\s*Cap[ií]tulos\s*$/i.test(l)) achou = true; }
          else {
            var m = l.match(/^\s*(\d{1,2}(?::\d{2}){1,2})\s+(?:bloco\s*)?(\d+)\s*$/i);
            if (m) {
              var n = parseInt(m[2], 10), tt = String(rb.titulos[n - 1] || '').trim();
              var podeContinuar = emEdicao && i === linhaCursor && rb.blocos.length >= n * 10;
              if (tt && !podeContinuar) {
                var p = m[1].split(':').map(function (x, k, a) { return (k === 0 && a.length === 3) ? x : (x.length < 2 ? '0' + x : x); });
                nova = p.join(':') + ' ' + tt; mudou = true;
              }
            }
          }
          if (i < linhaCursor) desloc += nova.length - l.length;
          else if (i === linhaCursor) novoPos = nova !== l ? ini + desloc + nova.length : pos + desloc; /* o cursor vai para o fim da linha que virou título */
          saida.push(nova); ini = fim + 1;
        });
        if (!mudou) return;
        expandindoCapitulos = true;
        texto.value = saida.join('\n');
        try { texto.setSelectionRange(novoPos, novoPos); } catch (e) { /* sem cursor */ }
        texto.dispatchEvent(new Event('input'));
        expandindoCapitulos = false;
      }
      texto.addEventListener('input', function () { expandirCapitulos(true); });
      texto.addEventListener('blur', function () { expandirCapitulos(false); });
      var botLinha = P.botaoApagar('Adicionar linha'); /* discreto: no vídeo longo põe a linha e Capítulos; no curto, o texto fixo dos vídeos curtos */
      botLinha.addEventListener('click', function () {
        if (curto) { var fx = String(TEXTO_FIXO_CURTO || '').trim(); if (!fx || texto.value.indexOf(fx) >= 0) return; texto.value = texto.value.replace(/\s+$/, '') + '\n\n' + fx + '\n'; texto.dispatchEvent(new Event('input')); return; }
        if (texto.value.indexOf(LINHA_DESCRICAO) >= 0) return;
        texto.value = texto.value.replace(/\s+$/, '') + fimDescricao(); texto.dispatchEvent(new Event('input'));
      });
      cartao.appendChild(el('div', { class: 'portal-acoes', style: 'margin:0 0 14px' }, [botLinha]));
      /* "copiar" em cada linha de capítulo, NA PRÓPRIA LINHA do texto (no fim dela, sem linha nem lista): botões soltos por cima do campo.
         Só mudam de lugar e de texto quando o texto muda; nada é refeito e o campo não é tocado. */
      var capBotoes = [], capCamada = el('div', { style: 'position:absolute;left:0;top:0;right:0;height:0;pointer-events:none' }), capEspelho = null;
      function capLinhas() {
        var achou = false, itens = [];
        String(texto.value || '').split('\n').forEach(function (ln, i) {
          if (/^\s*cap[ií]tulos\s*$/i.test(ln)) { achou = true; return; }
          var m = achou && ln.match(/^\s*((?:\d{1,2}:)?\d{1,2}:\d{2})\s+(.+?)\s*$/);
          if (m) itens.push({ linha: i, titulo: m[2] });
        });
        return itens;
      }
      function desenharCapitulos() {
        var pai = texto.parentNode; if (!pai || !texto.getBoundingClientRect().width) return;
        if (!capCamada.parentNode) { if (window.getComputedStyle(pai).position === 'static') pai.style.position = 'relative'; pai.appendChild(capCamada); }
        var itens = capLinhas();
        if (!capEspelho) { capEspelho = document.createElement('div'); capEspelho.setAttribute('aria-hidden', 'true'); capEspelho.style.cssText = 'position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none;white-space:pre-wrap;overflow:hidden'; document.body.appendChild(capEspelho); }
        var c = window.getComputedStyle(texto), m = capEspelho.style;
        ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing', 'wordSpacing', 'tabSize', 'overflowWrap', 'wordBreak', 'boxSizing', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'borderStyle'].forEach(function (k) { m[k] = c[k]; });
        m.width = texto.getBoundingClientRect().width + 'px';
        var linhas = String(texto.value || '').split('\n'), spans = [];
        capEspelho.textContent = '';
        linhas.forEach(function (ln, i) { var s = document.createElement('span'); s.textContent = ln + (i < linhas.length - 1 ? '\n' : ''); capEspelho.appendChild(s); spans.push(s); });
        var alturaLinha = parseFloat(c.lineHeight) || 24;
        itens.forEach(function (it, i) {
          var b = capBotoes[i];
          if (!b) {
            b = P.botaoApagar('Copiar'); b.style.cssText += ';position:absolute;right:6px;pointer-events:auto;z-index:2';
            b.addEventListener('click', function (e) { e.preventDefault(); if (!b.__titulo) return; copiarTexto(b.__titulo).then(function () { avisoFlutuante('Título copiado'); }, function () { avisoFlutuante('Não consegui copiar', true); }); });
            b.__risco = el('div', { style: 'position:absolute;height:0;border-top:1px solid color-mix(in srgb,var(--azul-egipcio-claro,#1F5FA3) 70%,transparent);pointer-events:none' });
            capBotoes.push(b); capCamada.appendChild(b.__risco); capCamada.appendChild(b);
          }
          b.__titulo = it.titulo;
          b.style.top = (texto.offsetTop + spans[it.linha].offsetTop + (alturaLinha - (b.offsetHeight || 28)) / 2) + 'px';
          b.style.left = ''; b.style.right = (pai.clientWidth - texto.offsetLeft - texto.offsetWidth + 6) + 'px';
          /* linha fina embaixo do capítulo (até o fim da linha, mesmo se o título quebrar em duas), para ligar o título ao Copiar dele */
          b.__risco.style.top = (texto.offsetTop + spans[it.linha].offsetTop + spans[it.linha].offsetHeight) + 'px';
          b.__risco.style.left = (texto.offsetLeft + 14) + 'px'; b.__risco.style.width = Math.max(0, texto.offsetWidth - 28) + 'px';
        });
        while (capBotoes.length > itens.length) { var ub = capBotoes.pop(); ub.__risco.remove(); ub.remove(); }
      }
      texto.addEventListener('input', desenharCapitulos);
      if (window.ResizeObserver) new ResizeObserver(desenharCapitulos).observe(texto);
      setTimeout(desenharCapitulos, 0); setTimeout(desenharCapitulos, 400);
      cartao.appendChild(campo('Tags', tags, function () { return tags.value.trim(); }));
      var cCards = campo('Cards', cardsTxt); cCards.firstChild.classList.add('rotulo-ocre');
      cCards.firstChild.appendChild(el('span', { text: ' (um por linha, no máximo 5)', style: 'font-family:var(--fonte-mao);font-size:12px;opacity:.7;color:var(--preto-tinta,#16233F);text-transform:none;letter-spacing:0' }));
      if (!curto) { cartao.appendChild(cCards); cartao.appendChild(avisoCards); cartao.appendChild(cardsLista); } /* vídeo curto não tem cards */
      /* o YouTube aceita no máximo 5 cards: o que passar disso é cortado */
      function limitarCards() {
        var vistas = 0, corte = false, linhas = cardsTxt.value.split('\n').filter(function (l) {
          if (!l.trim()) return true;
          if (vistas >= 5) { corte = true; return false; }
          vistas++; return true;
        });
        if (corte) cardsTxt.value = linhas.join('\n');
        avisoCards.textContent = corte ? 'O limite é de 5 cards. O que passou disso foi tirado.' : vistas + ' de 5 cards';
      }
      /* "3:45:12 Título", "03:45 Título" ou "03.45.12 Título": minuto, segundo e frame (frame 00 se faltar) */
      function lerCard(l) {
        var m = /^(\d{1,3})\s*[:.]\s*(\d{1,2})(?:\s*[:.]\s*(\d{1,2}))?\s*[-–—]?\s*(.*)$/.exec(l);
        return m ? { m: +m[1], s: +m[2], f: m[3] ? +m[3] : 0, titulo: m[4] } : null;
      }
      /* A lista de cards é atualizada NO LUGAR a cada letra: muda só o texto das linhas que mudaram, acrescenta ou tira só as do fim. */
      var linhasCards = [];
      function desenharCards() {
        limitarCards();
        var ls = cardsTxt.value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
        var dois = function (n) { return String(n).padStart(2, '0'); };
        ls.forEach(function (l, i) {
          var c = lerCard(l), tempo = c ? dois(c.m) + ':' + dois(c.s) + ':' + dois(c.f) : '';
          var r = linhasCards[i];
          if (!r) {
            r = { tempo: '', icone: el('span', {}), tit: document.createTextNode(''), sub: el('span', { class: 'prod-sub' }) };
            r.linha = el('div', { class: 'prod-linha' }, [el('div', {}, [el('span', { class: 'prod-titulo' }, [r.tit, r.icone]), r.sub])]);
            copiarAoTocar(r.linha, r.icone, function () { return r.tempo; }); /* tocar na minutagem copia */
            linhasCards.push(r); cardsLista.appendChild(r.linha);
          }
          r.tempo = tempo; r.tit.nodeValue = (i + 1) + '. ' + (tempo || 'falta a minutagem'); r.sub.textContent = c ? c.titulo : l;
          r.linha.style.cursor = tempo ? 'pointer' : 'default';
        });
        while (linhasCards.length > ls.length) linhasCards.pop().linha.remove();
      }
      desenharCards();
      /* no fim da tela, depois da minutagem: a data de publicação e os horários de Júpiter dela, em azul (para não precisar voltar ao topo) */
      var jupFim = el('div', { style: 'margin:14px 0 18px;color:var(--azul-egipcio-escuro,#1034A6);font-size:16px;line-height:1.5' });
      function pintarJupFim() { jupiterEscolha(jupFim, dataDeJupiter(), v.hora_jupiter == null ? null : v.hora_jupiter, '', function (i) { gravar('prod_videos', videos, v, { hora_jupiter: i }); }, v, function (pn) { gravar('prod_videos', videos, v, { planeta_hora: pn, hora_jupiter: null }); jupV.textContent = textoJupiter(dataDeJupiter(), v); }); }
      pintarJupFim();
      cartao.appendChild(jupFim);
      cartao.appendChild(estadoSalvo);
      /* a foto vai para o servidor e fica guardada assim que é escolhida (sem botão Salvar) */
      function enviarCapaAgora() {
        if (!capaNova) return;
        var blob = capaNova, caminho = 'blog-' + Date.now() + '.jpg', tinhaCapa = !!v.capa_url;
        P.mensagem(msg, 'Enviando a foto...');
        C.storage.from('site').upload(caminho, blob, { contentType: 'image/jpeg', upsert: false }).then(function (r) {
          if (r.error) throw r.error;
          capaUrl = C.storage.from('site').getPublicUrl(caminho).data.publicUrl; if (capaNova === blob) capaNova = null;
          mostrarCapa();
          var camposCapa = { capa_url: capaUrl };
          if (!tinhaCapa) { var hoje = iso(new Date()), dc = Object.assign({}, v.datas_etapas); dc.capa = hoje; camposCapa.datas_etapas = dc; dataDaEtapaNaTela('[data-video="' + v.id + '"][data-etapa="capa"]', hoje); } /* a capa ficou pronta: a data da etapa passa a ser hoje */
          return gravar('prod_videos', videos, v, camposCapa).then(function (x) { pintarEtapas(v); return x; });
        }).then(function (r) { if (r && !r.error) { P.mensagem(msg, 'Foto salva.', 'ok'); avisoFlutuante('Salvo'); marcarSeoSePronto(); } })
          .catch(function (e) { P.mensagem(msg, 'Não consegui enviar a foto (' + (e && e.message ? e.message : 'erro') + ')', 'erro'); });
      }
      /* tudo o que é obrigatório preenchido = SEO marcado sozinho (também ao abrir um vídeo que já estava completo) */
      function marcarSeoSePronto() {
        var vf = Object.assign({}, v, { titulo: titulo.value.trim(), capa_texto: capaTexto.value.trim(), numero: numero.value ? +numero.value : null, data_postar: data.value || null, capa_url: capaUrl || null, roteiro: roteiro.value, texto_postagem: texto.value, tags: tags.value.trim() });
        if (usaBlocos) vf.roteiro_blocos = rb;
        var faltando = faltaParaSeo(vf);
        faltaSeoLinha.textContent = v.seo_ok || !faltando.length ? '' : 'Falta para o SEO: ' + faltando.join(', ');
        if (v.seo_ok || faltando.length) return;
        var campos = { seo_ok: true, numero: vf.numero, data_postar: vf.data_postar, capa_url: vf.capa_url };
        var hojeSeo = iso(new Date()), dSeo = Object.assign({}, v.datas_etapas); dSeo.seo_ok = hojeSeo; campos.datas_etapas = dSeo; dataDaEtapaNaTela('[data-video="' + v.id + '"][data-etapa="seo_ok"]', hojeSeo); /* o SEO se marcou sozinho: a data da etapa passa a ser hoje */
        gravar('prod_videos', videos, v, campos).then(function (r) { if (r && !r.error) { pintarEtapas(v); avisoFlutuante('Marcado: SEO'); } });
      }
      marcarSeoSePronto();
      /* salva sozinho enquanto digita (todos os campos; a foto é enviada na hora que é escolhida) */
      var tempoSalvar = null;
      function salvarSozinho() {
        var lk = link.value.trim(), okLink = !lk || /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(lk);
        var c = { capa_texto: capaTexto.value.trim() || null, numero: numero.value ? +numero.value : null, temporada: temporada.value ? +temporada.value : 1, data_postar: data.value || null, data_publico: (rotuloAcesso(v) === 'público' && dataPublico.value) || null, roteiro: roteiro.value, texto_postagem: texto.value, tags: tags.value.trim() || null, cards: cardsTxt.value };
        if (titulo.value.trim()) c.titulo = titulo.value.trim(); /* título é obrigatório no banco: vazio não apaga o que já estava */
        if (okLink) c.link_youtube = lk || null;
        if (usaBlocos) c.roteiro_blocos = rb;
        estadoSalvo.textContent = 'Salvando...';
        gravar('prod_videos', videos, v, c).then(function (r) { estadoSalvo.textContent = r && r.error ? 'Não salvou' : 'Salvo automaticamente'; marcarSeoSePronto(); });
      }
      function agendarSalvar() { estadoSalvo.textContent = 'Digitando...'; clearTimeout(tempoSalvar); tempoSalvar = setTimeout(salvarSozinho, 1200); }
      /* link do YouTube preenchido = o vídeo já está no YouTube (e tudo o que vem antes está feito) */
      link.addEventListener('change', function () {
        var lk = link.value.trim();
        if (curto && /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(lk) && !v.shorts) { marcarEtapa(v, 'shorts', true).then(function () { avisoFlutuante('Marcado: YouTube Shorts'); }); return; }
        if (curto) return;
        if (/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(lk) && !v.no_ar) {
          marcarEtapa(v, 'no_ar', true).then(function () { avisoFlutuante('Marcado: membros'); });
        }
        else if (!lk && v.no_ar) marcarEtapa(v, 'no_ar', false); /* sem o link, Membros desmarca */
      });
      /* Membros e Público: NADA na tela muda enquanto o calendário está aberto (mudar o que está embaixo fechava o calendário no computador, antes de ele chegar nele).
         Ao escolher, só grava quieto; o horário de Júpiter, o aviso do SEO e o salvar completo vêm quando sai do campo. */
      [titulo, capaTexto, link, numero, temporada, roteiro, texto, tags, cardsTxt].forEach(function (c) {
        c.addEventListener('input', agendarSalvar);
        c.addEventListener('change', agendarSalvar);
        c.addEventListener('input', marcarSeoSePronto);
        c.addEventListener('change', marcarSeoSePronto);
      });
      cardsTxt.addEventListener('input', desenharCards); /* registrado depois do salvar sozinho, mas o salvar só roda 1,2 s depois, já com o limite aplicado */
      voltarDoVideo = function () { clearTimeout(tempoSalvar); salvarSozinho(); rolarParaFimDaLista = true; forcarAbaSerie = 'videos'; var dest = s ? s.id : (serieAberta || 'soltos'); abaSerie = 'videos'; abaSerieDe = dest; irPara('series', dest); };
      var voltar = botaoVoltar();
      /* discreto de propósito: texto pequeno no fim da tela, longe dos outros botões */
      var apagar = P.botaoApagar('Excluir este vídeo');
      apagar.addEventListener('click', function () {
        if (!window.confirm('Excluir este vídeo e os cortes dele? Não dá para desfazer.')) return;
        C.from('prod_videos').delete().eq('id', v.id).then(function (r) {
          if (r.error) { P.mensagem(msg, P.traduzErro(r.error.message), 'erro'); return; }
          videos = videos.filter(function (x) { return x.id !== v.id; }); cortes = cortes.filter(function (c) { return c.video_id !== v.id; });
          irPara('series', serieAberta);
        });
      });
      var blogBtn = v.blog_post_id
        ? el('a', { class: 'portal-btn portal-btn-sec', href: 'admin-blog.html#editar=' + encodeURIComponent(v.blog_post_id), text: 'Abrir a postagem no blog' })
        : el('a', { class: 'portal-btn portal-btn-sec', href: 'admin-blog.html#novo=' + encodeURIComponent(v.id), text: 'Criar postagem do blog' });
      cartao.appendChild(el('div', { class: 'portal-acoes' }, [blogBtn, voltar]));
      cartao.appendChild(el('p', { class: 'prod-vazio', text: v.blog_post_id ? 'Este vídeo já tem postagem no blog.' : 'Salve antes de criar a postagem: ela já vem com o título, o link do YouTube, a foto de capa, o assunto da série e o texto que vai junto.' }));
      cartao.appendChild(msg);

      /* cortes */
      var cc = el('div', { class: 'portal-cartao' }, [el('h2', { text: 'Cortes' })]);
      area.appendChild(cc);
      var ce = el('div', { class: 'portal-cartao' }, [el('h2', { text: 'Corte' })]); /* o corte aberto para editar */
      area.appendChild(ce);
      var lista = cortesDe(v.id);
      var msgC = el('p', { class: 'portal-msg' });
      function aoMudarCortes() { /* depois de criar ou apagar corte: muda SÓ o que mudou (a linha, o editor, os rótulos), nada é refeito */
        var l = cortesDe(v.id), n = l.length;
        vazioC.style.display = n ? 'none' : ''; botCorte.style.display = n ? '' : 'none';
        if (!editores[corteAberto] && n) corteAberto = l[n - 1].id;
        ce.style.display = n ? '' : 'none';
        Object.keys(editores).forEach(function (id) { editores[id].style.display = id === String(corteAberto) ? '' : 'none'; });
        botCorte.textContent = nomeDoCorteAberto();
        botoesCortesN.forEach(function (b) { b.textContent = 'Cortes (' + n + ') ›'; });
        if (nos) nos.temCortes = n > 0;
        if (ctx.sincronizar) ctx.sincronizar();
      }
      var botCapitulos = botao('Cortes dos capítulos', function () {
        /* lê as linhas "00:00 Título" depois de "Capítulos" no texto do vídeo; Início e Conclusão não viram corte; título que já é um corte não se repete */
        var achou = false, titulos = [];
        String(texto.value || '').split('\n').forEach(function (ln) {
          if (/^\s*cap[ií]tulos\s*$/i.test(ln)) { achou = true; return; }
          var m = achou && ln.match(/^\s*(?:\d{1,2}:)?\d{1,2}:\d{2}\s+(.+?)\s*$/);
          if (m && !/^(in[ií]cio|conclus[aã]o)$/i.test(m[1])) titulos.push(m[1]);
        });
        var jaTem = cortesDe(v.id).map(function (c) { return String(c.titulo || '').trim().toLowerCase(); });
        var faltam = titulos.filter(function (t, i) { var k = t.toLowerCase(); return jaTem.indexOf(k) < 0 && titulos.findIndex(function (x) { return x.toLowerCase() === k; }) === i; });
        if (!faltam.length) { P.mensagem(msgC, titulos.length ? 'Todos os capítulos já têm corte.' : 'Não achei capítulos no texto do vídeo.', 'erro'); return; }
        var ordem = cortesDe(v.id).reduce(function (m, c) { return Math.max(m, c.ordem || 0); }, 0);
        var linhas = faltam.map(function (t) { ordem++; return { video_id: v.id, ordem: ordem, titulo: t }; });
        C.from('prod_cortes').insert(linhas).select('*').then(function (r) {
          if (r.error) { P.mensagem(msgC, P.traduzErro(r.error.message), 'erro'); return; }
          (r.data || []).forEach(function (c) { cortes.push(c); montarCorte(c); }); aoMudarCortes();
        });
      }, false);
      cc.appendChild(el('div', { class: 'prod-acoes-topo' }, [botao('+ corte', function () {
        var ordem = cortesDe(v.id).reduce(function (m, c) { return Math.max(m, c.ordem || 0); }, 0) + 1;
        C.from('prod_cortes').insert({ video_id: v.id, ordem: ordem, titulo: 'Corte ' + ordem }).select('*').single().then(function (r) {
          if (r.error) { P.mensagem(msgC, P.traduzErro(r.error.message), 'erro'); return; }
          cortes.push(r.data); montarCorte(r.data); corteAberto = r.data.id; aoMudarCortes(true); /* o corte novo abre sozinho para editar (à direita) */
        });
      }, false), botCapitulos]));
      /* link do vídeo no Google Fotos: campo de link padrão do site (colado vira o ícone; tocar copia; "Editar" troca). Campo vazio salva como sem link */
      var caixaFotos = el('div', { style: 'margin:0 0 16px;display:flex;align-items:center;gap:14px' });
      var campoL = el('input', { type: 'url', 'data-link-abre': '1', placeholder: 'Colar o link do vídeo no Google Fotos', style: 'margin:0' });
      campoL.value = P.linkSeguro(v.link_fotos) || '';
      campoL.addEventListener('change', function () {
        var t = campoL.value.trim();
        if (t && !P.linkSeguro(t)) { P.mensagem(msgC, 'Esse link não parece certo. Cole o endereço inteiro, começando com https://', 'erro'); return; }
        gravar('prod_videos', videos, v, { link_fotos: t || null });
      });
      caixaFotos.appendChild(campoL);
      cc.appendChild(caixaFotos);
      var vazioC = el('p', { class: 'prod-vazio', text: 'Nenhum corte ainda. Toque em "+ corte" para cada trecho que você tirar do vídeo.' }); vazioC.style.display = lista.length ? 'none' : ''; cc.appendChild(vazioC);
      /* corte já postado no Instagram e no TikTok vai para o fim da lista, como "concluído" (a ordem dos outros não muda) */
      cc.appendChild(msgC);
      cc.appendChild(el('div', { class: 'portal-acoes', style: 'margin:18px 0 0' }, [botaoVoltar(function () { abaVideo = 'video'; abaVideoDe = v.id; ctx.entrar(tela, 'p1'); })])); /* ← Voltar também embaixo: sobe um nível, para o vídeo */
      ce.appendChild(el('div', { class: 'portal-acoes', style: 'margin:18px 0 0' }, [botaoVoltar(function () { abaVideo = 'video'; abaVideoDe = v.id; ctx.entrar(tela, 'p1'); })]));
      var fimCe = ce.lastChild;
      var concluido = function (c) { return !!(c.instagram && c.tiktok); };
      /* por data: o corte com data mais perto vem primeiro; sem data vai depois dos que têm; empate fica na ordem de criação */
      var porData = function (x, y) { return (x.data ? 0 : 1) - (y.data ? 0 : 1) || String(x.data || '').localeCompare(String(y.data || '')) || (x.ordem || 0) - (y.ordem || 0); };
      var ordenados = lista.filter(function (c) { return !concluido(c); }).sort(porData).concat(lista.filter(concluido).sort(porData)), rotuloConcl = null, linhasC = {};
      /* mudou a data de um corte: só ele muda de lugar na lista (as outras linhas são as mesmas, só trocam de posição) */
      function reposicionarCortes() {
        cortesDe(v.id).filter(function (c) { return !concluido(c) && linhasC[c.id]; }).sort(porData).forEach(function (c) { cc.insertBefore(linhasC[c.id], rotuloConcl || msgC); });
      }
      function montarCorte(c) {
        var t = el('input', { type: 'text', maxlength: '160', placeholder: 'Título ou ideia do corte' }); t.value = c.titulo || '';
        var d = el('input', { type: 'date' }); d.value = c.data || '';
        var tempoT = null; /* o título do corte também salva enquanto se escreve */
        t.addEventListener('input', function () { clearTimeout(tempoT); tempoT = setTimeout(function () { gravar('prod_cortes', cortes, c, { titulo: t.value.trim() || null }); }, 800); });
        t.addEventListener('change', function () { gravar('prod_cortes', cortes, c, { titulo: t.value.trim() || null }); });
        d.addEventListener('change', function () { gravar('prod_cortes', cortes, c, { data: d.value || null }); });
        var tirar = P.botaoApagar('Excluir este corte'); /* discreto, no fim do corte (regra dos botões de apagar) */
        tirar.addEventListener('click', function () {
          if (!window.confirm('Excluir este corte?')) return;

          C.from('prod_cortes').delete().eq('id', c.id).then(function (r) {
            if (r.error) { P.mensagem(msgC, P.traduzErro(r.error.message), 'erro'); return; }
            cortes = cortes.filter(function (x) { return x.id !== c.id; }); linhaC.remove(); editor.remove(); delete editores[c.id]; aoMudarCortes();
          });
        });
        /* o corte não tem roteiro, mas tem o texto e as tags do YouTube Shorts; depois das tags, a data e os horários de Júpiter */
        var tx = el('textarea', { rows: '4', placeholder: 'Texto do corte (descrição, legenda)' }); tx.value = c.texto || '';
        var tg = el('textarea', { rows: '3', placeholder: 'tag1, tag2, tag3' }); tg.value = c.tags || '';
        var tempoC = null;
        function agendarCorte() { clearTimeout(tempoC); tempoC = setTimeout(function () { gravar('prod_cortes', cortes, c, { texto: tx.value, tags: tg.value.trim() || null }); }, 1000); }
        /* como no vídeo: o que falta para o SEO aparece em vermelho e, com tudo preenchido (texto do corte e tags do YouTube Shorts), o SEO se marca sozinho,
           também ao abrir um corte que já estava completo. Marcar o SEO marca Corte e Legenda junto, como sempre. O link do Google Fotos não conta. */
        var faltaSeoCorte = el('p', { class: 'prod-sub', style: 'margin:-4px 0 12px;color:var(--terracota,#A03E25)' });
        function verSeoCorte() {
          var falta = []; if (!tx.value.trim()) falta.push('texto do corte'); if (!tg.value.trim()) falta.push('tags do YouTube Shorts');
          faltaSeoCorte.textContent = c.seo_ok || !falta.length ? '' : 'Falta para o SEO: ' + falta.join(', ');
          if (c.seo_ok || falta.length) return;
          var campos = { texto: tx.value, tags: tg.value.trim() || null, seo_ok: true };
          (ANTES_NO_CORTE.seo_ok || []).forEach(function (k) { if (!c[k]) campos[k] = true; });
          datarMarcadasCorte(c, campos);
          Object.keys(campos).forEach(function (k) { c[k] = campos[k]; });
          pintarCorte(c); gravar('prod_cortes', cortes, c, campos).then(function (r) { if (r && !r.error) avisoFlutuante('Marcado: SEO'); });
        }
        tx.addEventListener('input', function () { agendarCorte(); verSeoCorte(); }); tg.addEventListener('input', function () { agendarCorte(); verSeoCorte(); });
        tx.addEventListener('change', verSeoCorte); tg.addEventListener('change', verSeoCorte);
        var jupC = el('div', { style: 'margin:6px 0 4px;color:var(--azul-egipcio-escuro,#1034A6);font-size:16px;line-height:1.5' });
        var semDataJup = 'Escolha a data do corte para ver os horários.';
        var escolhaC = function (i) { gravar('prod_cortes', cortes, c, { hora_jupiter: i }); };
        var planetaC = function (pn) { gravar('prod_cortes', cortes, c, { planeta_hora: pn, hora_jupiter: null }); };
        jupC.__fonteData = function () { return d.value || ''; };
        jupiterEscolha(jupC, c.data, c.hora_jupiter == null ? null : c.hora_jupiter, semDataJup, escolhaC, c, planetaC);
        P.aoTerminarData(d, function () { jupiterEscolha(jupC, d.value, c.hora_jupiter == null ? null : c.hora_jupiter, semDataJup, escolhaC, c, planetaC); });
        /* link do vídeo deste corte no Google Fotos: mesmo campo de link padrão do site */
        var caixaFotosC = el('div', { style: 'margin:0 0 12px;display:flex;align-items:center;gap:14px' });
        var campoLC = el('input', { type: 'url', 'data-link-abre': '1', placeholder: 'Colar o link do vídeo deste corte no Google Fotos', style: 'margin:0' });
        campoLC.value = P.linkSeguro(c.link_fotos) || '';
        campoLC.addEventListener('change', function () {
          var tl = campoLC.value.trim();
          if (tl && !P.linkSeguro(tl)) { P.mensagem(msgC, 'Esse link não parece certo. Cole o endereço inteiro, começando com https://', 'erro'); return; }
          gravar('prod_cortes', cortes, c, { link_fotos: tl || null });
        });
        caixaFotosC.appendChild(campoLC);
        var editor = el('div', { class: 'prod-corte' }, [
          el('div', { class: 'prod-corte-topo' }, [campo('Título', t, function () { return t.value.trim(); }), el('div', { class: 'data-coluna', style: 'display:flex;align-items:center;gap:8px;flex-wrap:nowrap;white-space:nowrap' }, [c.criado_em ? el('span', { text: curta(String(c.criado_em).slice(0, 10)) + ' até', style: 'color:var(--preto-tinta,#16233F)' }) : null, d])]),
          barraTempo(c.criado_em, c.data, cortePostado(c)),
          el('div', { class: 'prod-linha', style: 'border:0;padding:0 0 10px' }, [chipsDoCorte(c, true)]),
          faltaSeoCorte,
          caixaFotosC,
          campo('Texto', tx, function () { return tx.value; }),
          campo('Tags', tg, function () { return tg.value.trim(); }),
          jupC,
          el('div', { style: 'margin:56px 0 8px;text-align:center' }, [tirar])
        ]);
        ce.insertBefore(editor, fimCe); editores[c.id] = editor;
        verSeoCorte();
        /* na lista de cortes: uma linha por corte; tocar abre esse corte */
        var nomeC = el('span', { class: 'prod-nome', text: c.titulo || 'Corte' }), dataC = el('span', { class: 'prod-data', style: 'display:block;color:var(--preto-tinta,#16233F)', text: c.data ? deQuando(c) + comDia(c.data) : 'sem data' }); /* data em preto: menos cor, para ler logo que é a data */
        P.aoTerminarData(d, function () { dataC.textContent = d.value ? deQuando(c) + comDia(d.value) : 'sem data'; c.data = d.value || null; reposicionarCortes(); });
        t.addEventListener('change', function () { nomeC.textContent = t.value.trim() || 'Corte'; botCorte.textContent = nomeDoCorteAberto(); });
        var abrirC = function () { corteAberto = c.id; abaVideo = 'corte'; abaVideoDe = v.id; ctx.entrar(tela, 'p2'); };
        var linhaC = el('div', { class: 'prod-linha', style: 'cursor:pointer' }, [el('div', { style: 'flex:1;min-width:160px' }, [nomeC, dataC,
          chipsDoCorte(c),
          barraTempo(c.criado_em, c.data, concluido(c))])]);
        linhaC.addEventListener('click', function (e) { if (e.target.tagName !== 'BUTTON') abrirC(); });
        linhasC[c.id] = linhaC; cc.insertBefore(linhaC, concluido(c) ? msgC : (rotuloConcl || msgC)); /* entra no lugar certo da lista, sem refazer as outras */
      }
      ordenados.forEach(function (c) {
        if (concluido(c) && !rotuloConcl && lista.some(function (x) { return !concluido(x); })) { rotuloConcl = el('p', { class: 'prod-grupo', text: 'Concluídos' }); cc.insertBefore(rotuloConcl, msgC); }
        montarCorte(c);
      });
      var blocoApagar = el('div', { style: 'margin:56px 0 8px;text-align:center' }, [apagar]);
      area.appendChild(blocoApagar);
      mostrarAbaVideo(abaAtual);
      nos = { cartao: cartao, info: cartaoInfo, blocoApagar: blocoApagar, cc: cc, ce: ce, temCortes: cortesDe(v.id).length > 0, editores: editores };
    }

    return {
      carregar: carregar, rapido: rapido, tela: tela,
      ir: function (a, s, v, c) { aba = a; serieAberta = s || null; videoAberto = v || null; if (v && c) { corteAberto = c; abaVideo = 'corte'; abaVideoDe = v; } else { abaVideo = 'video'; abaVideoDe = null; } },
      estado: function () { return { aba: aba, serie: serieAberta, video: videoAberto, corte: abaVideo === 'corte' ? corteAberto : null }; },
      pronto: function () { return !!series; }
    };
};
