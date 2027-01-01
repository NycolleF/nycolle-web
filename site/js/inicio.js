/* =========================================================
   INICIO.JS
   O visual novo da página inicial. Roda depois do index.js.
   1. Menu claro quando está em cima de uma seção escura
   2. Abertura: o "N" 3D (carrega o Three.js só quando precisa)
   3. Simulador: o nome que se digita sozinho na cena
   4. Da conversa ao site: a cena que anda com a rolagem
   Regra da casa: nenhum texto fica escondido esperando animação.
   ========================================================= */
(function () {
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const celular = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  const temGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  if (temGsap) gsap.registerPlugin(ScrollTrigger);
  // Ao recarregar, o navegador "devolve" a rolagem de antes depois que as medidas da seção fixa
  // já foram feitas, e a cena fica fora do lugar. Na página inicial, recarregar sempre volta ao topo
  // (clearScrollMemory é o jeito do próprio ScrollTrigger: ele mesmo mexe nessa configuração)
  if (temGsap) ScrollTrigger.clearScrollMemory('manual');


  /* ---------- 1. MENU CLARO SOBRE SEÇÕES ESCURAS ----------
     As seções com data-tema="escuro" (vinho e verde) deixam o menu com letras claras
     enquanto ele está em cima delas */
  const menu = document.querySelector('.menu');
  const escuras = document.querySelectorAll('[data-tema="escuro"]');
  function conferirMenu() {
    if (!menu) return;
    const meio = menu.offsetHeight / 2;
    let sobreEscura = false;
    escuras.forEach(function (secao) {
      const caixa = secao.getBoundingClientRect();
      if (caixa.top <= meio && caixa.bottom >= meio) sobreEscura = true;
    });
    menu.classList.toggle('menu-claro', sobreEscura);
  }
  window.addEventListener('scroll', conferirMenu, { passive: true });
  window.addEventListener('resize', conferirMenu);
  conferirMenu();


  /* ---------- 2. ABERTURA: O "N" EM 3D ----------
     Até o 3D ficar pronto, aparece a imagem img/n-3d.svg no mesmo lugar.
     O Three.js só é pedido depois que a página já desenhou o texto (requestIdleCallback),
     e nunca com "menos movimento", sem WebGL ou no modo de economia de dados */
  const abertura = document.querySelector('.abertura');
  const canvas = abertura && abertura.querySelector('.abertura-canvas');
  const estado = { x: 0, y: 0, rolagem: 0 };

  function temWebGL() {
    try {
      const teste = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (teste.getContext('webgl2') || teste.getContext('webgl')));
    } catch (e) { return false; }
  }
  const economia = navigator.connection && navigator.connection.saveData;

  if (canvas && !reduzir && !economia && temWebGL()) {
    // Mouse: de -1 a 1 em cada direção, medido na abertura inteira
    if (!celular) {
      abertura.addEventListener('pointermove', function (e) {
        const caixa = abertura.getBoundingClientRect();
        estado.x = (e.clientX - caixa.left) / caixa.width * 2 - 1;
        estado.y = (e.clientY - caixa.top) / caixa.height * 2 - 1;
      });
      abertura.addEventListener('pointerleave', function () { estado.x = 0; estado.y = 0; });
    }

    // Rolagem: 0 no topo, 1 quando a abertura saiu da tela
    if (temGsap) {
      ScrollTrigger.create({
        trigger: abertura, start: 'top top', end: 'bottom top',
        onUpdate: function (s) { estado.rolagem = s.progress; }
      });
    } else {
      window.addEventListener('scroll', function () {
        estado.rolagem = Math.min(1, window.scrollY / abertura.offsetHeight);
      }, { passive: true });
    }

    const carregar = function () {
      import('./n3d.js')
        .then(function (m) {
          m.iniciarN3D(canvas, {
            celular: celular,
            estado: estado,
            pronto: function () { abertura.classList.add('n3d-pronto'); }
          });
        })
        .catch(function () { /* sem 3D: a imagem continua no lugar */ });
    };
    if ('requestIdleCallback' in window) requestIdleCallback(carregar, { timeout: 1500 });
    else setTimeout(carregar, 600);
  }

  // O texto da abertura sobe um pouco mais devagar que a página ao rolar (profundidade).
  // Só mexe na posição: o texto continua 100% visível
  if (abertura && temGsap && !reduzir && !celular) {
    gsap.to('.abertura-texto', {
      yPercent: -12, ease: 'none',
      scrollTrigger: { trigger: abertura, start: 'top top', end: 'bottom top', scrub: true }
    });
  }


  /* ---------- 3. SIMULADOR: O NOME QUE SE DIGITA SOZINHO ----------
     Na cena ao lado da chamada do simulador, nomes de negócios são "digitados"
     no campo e aparecem no celular, cada um com uma cor. É só ilustração (aria-hidden) */
  const cena = document.querySelector('.chamada-simulador-cena');
  if (cena && !reduzir) {
    const campo = cena.querySelector('[data-sim-nome]');
    const tela = cena.querySelector('[data-sim-nome-tela]');
    const foto = cena.querySelector('[data-sim-foto]');
    // [nome, cor, foto] — as fotos são as mesmas que o simulador usa para cada ramo
    const exemplos = [
      ['Casa Carvalho', '#b4235a', 'simulador/img/abertura.webp'],
      ['Oficina do Beto', '#1f5fbf', 'simulador/img/oficina/abertura.webp'],
      ['Souza Advocacia', '#8a6a2f', 'simulador/img/advocacia/abertura.webp']
    ];
    let qual = 0, timer = null, ativo = false;

    function digitar(texto, i, depois) {
      campo.textContent = texto.slice(0, i);
      tela.textContent = texto.slice(0, i) || '\u00a0';
      if (i < texto.length) timer = setTimeout(function () { digitar(texto, i + 1, depois); }, 70);
      else timer = setTimeout(depois, 2200);
    }
    function proximo() {
      if (!ativo) return;
      qual = (qual + 1) % exemplos.length;
      cena.style.setProperty('--sim-cor', exemplos[qual][1]);
      foto.src = exemplos[qual][2];
      digitar(exemplos[qual][0], 0, proximo);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entradas) {
        const visivel = entradas[0].isIntersecting;
        if (visivel && !ativo) { ativo = true; timer = setTimeout(proximo, 1800); }
        else if (!visivel) { ativo = false; clearTimeout(timer); }
      }, { threshold: 0.3 }).observe(cena);
    }
  }


  /* ---------- 4. DA CONVERSA AO SITE ----------
     Uma linha do tempo (timeline) do GSAP com 3 trechos, um por etapa:
     0 a 1: as mensagens chegam | 1 a 2: a conversa vai para o canto e o esboço se desenha,
     os cartões de paleta, fonte e botão aparecem | 2 a 3: o site pronto no notebook e no celular.
     O CSS já deixa a cena no estado final; aqui a linha do tempo "volta" tudo para o começo.
     Computador: a seção fica fixa (pin) e a rolagem anda a linha do tempo (scrub).
     Celular: nada fica fixo; a cena gruda no topo (sticky) e anda até a etapa que passa embaixo */
  const conversa = document.querySelector('.conversa');
  if (conversa && temGsap && !reduzir) {
    const q = function (s) { return conversa.querySelector(s); };
    const etapas = conversa.querySelectorAll('.conversa-etapa');
    const barra = q('.conversa-barra');
    let etapaAtual = -1;
    function marcar(n) {
      if (n === etapaAtual) return;
      etapaAtual = n;
      etapas.forEach(function (etapa, i) { etapa.classList.toggle('ativa', i === n); });
    }
    function progresso(valor) { barra.style.setProperty('--progresso', valor); }
    marcar(0);
    progresso(0);

    const largo = window.matchMedia('(min-width: 900px)').matches;
    const todos = function (s) { return conversa.querySelectorAll(s); };
    const digitando = q('.cv-digitando');

    const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' } });
    // Etapa 1: a conversa grande no meio. A 1ª mensagem já está lá (a janela nunca aparece vazia);
    // "digitando…" antes de cada uma das outras
    tl.fromTo(q('.cv-chat'), { left: '20%', top: '8%', scale: 1 }, { left: '20%', top: '8%', scale: 1, duration: 0.01 }, 0)
      .fromTo(digitando, { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.27)
      .to(digitando, { opacity: 0, duration: 0.05 }, 0.39)
      .from(q('.cv-msg-2'), { opacity: 0, y: 14, duration: 0.15 }, 0.4)
      .to(digitando, { opacity: 1, duration: 0.05 }, 0.52)
      .to(digitando, { opacity: 0, duration: 0.05 }, 0.64)
      .from(q('.cv-msg-3'), { opacity: 0, y: 14, duration: 0.15 }, 0.65)
    // Etapa 2: a conversa vai para o canto, a janela abre, o esboço e as anotações se desenham
      .to(q('.cv-chat'), { left: '-4%', top: '-6%', scale: 0.42, duration: 0.3 }, 1)
      .from(q('.cv-janela'), { opacity: 0, y: 30, duration: 0.25 }, 1.05)
      .fromTo(q('.cv-site'), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 100% 0 0)', duration: 0.01 }, 1)
      .fromTo(todos('.cv-esboco path'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.18, stagger: 0.06, ease: 'none' }, 1.15)
      .fromTo(q('.cv-setas'), { opacity: 0 }, { opacity: 1, duration: 0.01 }, 1.55)
      .fromTo(todos('.cv-setas path'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.12, stagger: 0.08, ease: 'none' }, 1.55)
      .fromTo(todos('.cv-nota'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.15, stagger: 0.12 }, 1.6)
      .from(q('.cv-amostra'), { opacity: 0, y: -30, rotation: -10, duration: 0.22 }, 1.6)
      .from(q('.cv-tipo'), { opacity: 0, y: 30, rotation: 8, duration: 0.22 }, 1.72)
    // Etapa 3: as anotações saem, o site é "pintado" por cima do esboço, o celular entra e o cursor clica
      .to(todos('.cv-nota, .cv-setas'), { opacity: 0, duration: 0.12 }, 2)
      .to(q('.cv-site'), { clipPath: 'inset(0 0% 0 0)', duration: 0.4, ease: 'power1.inOut' }, 2.05)
      .from(q('.cv-celular'), { opacity: 0, x: 50, rotation: 6, duration: 0.28 }, 2.35)
      .from(q('.cv-cursor'), { opacity: 0, x: 120, y: 90, duration: 0.25 }, 2.5)
      .to(q('.cv-site .cv-s-botao'), { scale: 0.94, duration: 0.05, yoyo: true, repeat: 1 }, 2.76)
      .to({}, { duration: 0.3 }, 2.7);   // uma pausa no fim, com o site pronto na tela

    if (largo) {
      ScrollTrigger.create({
        trigger: conversa,
        start: 'top top',
        end: '+=220%',          // 2,2 telas de rolagem para passar pelas 3 etapas
        pin: true,
        scrub: 0.6,
        animation: tl,
        onUpdate: function (s) {
          marcar(Math.min(2, Math.floor(s.progress * 3)));
          progresso(s.progress);
        }
      });
    } else {
      conversa.classList.add('conversa-movel');
      const paradas = [0.9, 1.95, 3];   // até onde a cena anda em cada etapa
      etapas.forEach(function (etapa, i) {
        ScrollTrigger.create({
          trigger: etapa,
          // a 1ª etapa começa assim que ela aparece na tela, para a conversa não ficar parada
          start: i === 0 ? 'top bottom' : 'top 75%',
          end: 'bottom 75%',
          onToggle: function (s) {
            if (!s.isActive) return;
            marcar(i);
            tl.tweenTo(paradas[i], { duration: 1.2, ease: 'power1.inOut' });
          }
        });
      });
      ScrollTrigger.create({
        trigger: q('.conversa-etapas'),
        start: 'top 75%',
        end: 'bottom 75%',
        onUpdate: function (s) { progresso(s.progress); }
      });
    }
  }


  /* ---------- 6. O QUE DÁ PARA COLOCAR NO SEU SITE ----------
     Abas (setas ↑ ↓ ← → também trocam) e as quatro demonstrações.
     Sem JavaScript, as demos ficam todas à mostra, uma embaixo da outra */
  const recursos = document.querySelector('.recursos');
  if (recursos) {
    const abas = Array.from(recursos.querySelectorAll('[role="tab"]'));
    const paineis = abas.map(function (aba) { return document.getElementById(aba.getAttribute('aria-controls')); });
    const demoBotao = recursos.querySelector('.demo-botao');

    function tocarAviso() {
      // tira e põe a classe para a animação começar do zero
      demoBotao.classList.remove('tocar');
      void demoBotao.offsetWidth;
      demoBotao.classList.add('tocar');
    }

    function escolher(i, focar) {
      abas.forEach(function (aba, j) {
        const sim = i === j;
        aba.setAttribute('aria-selected', String(sim));
        aba.tabIndex = sim ? 0 : -1;
        paineis[j].hidden = !sim;
      });
      if (focar) abas[i].focus();
      if (paineis[i] === demoBotao) tocarAviso();
      if (temGsap) ScrollTrigger.refresh();
    }
    abas.forEach(function (aba, i) {
      aba.addEventListener('click', function () { escolher(i, false); });
      aba.addEventListener('keydown', function (e) {
        const n = abas.length;
        let alvo = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') alvo = (i + 1) % n;
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') alvo = (i - 1 + n) % n;
        if (e.key === 'Home') alvo = 0;
        if (e.key === 'End') alvo = n - 1;
        if (alvo !== null) { e.preventDefault(); escolher(alvo, true); }
      });
    });
    escolher(0, false);
    recursos.querySelector('.db-repetir').addEventListener('click', tocarAviso);

    // --- 1. Vídeo: 48 fotos do vídeo de abertura, desenhadas conforme a página rola ---
    const celularVideo = recursos.querySelector('.dv-celular');
    const tela = recursos.querySelector('.dv-canvas');
    if (tela && !reduzir) {
      const pincel = tela.getContext('2d');
      const TOTAL = 48;
      const fotos = [];
      let ultimo = -1, carregou = false;
      function desenhar(i) {
        const foto = fotos[i];
        if (!foto || !foto.complete || !foto.naturalWidth || i === ultimo) return;
        ultimo = i;
        // "cover": preenche o celular inteiro sem esticar a foto
        const escala = Math.max(tela.width / foto.naturalWidth, tela.height / foto.naturalHeight);
        const w = foto.naturalWidth * escala, h = foto.naturalHeight * escala;
        pincel.drawImage(foto, (tela.width - w) / 2, (tela.height - h) / 2, w, h);
      }
      function carregar() {
        if (carregou) return;
        carregou = true;
        for (let i = 0; i < TOTAL; i++) {
          const foto = new Image();
          foto.decoding = 'async';
          foto.src = 'img/abertura/mobile/f_' + String(i * 3 + 1).padStart(4, '0') + '.webp';
          if (i === 0) foto.onload = function () { desenhar(0); };
          fotos.push(foto);
        }
      }
      new IntersectionObserver(function (itens, obs) {
        if (itens[0].isIntersecting) { carregar(); obs.disconnect(); }
      }, { rootMargin: '800px 0px' }).observe(recursos);

      // O quanto a seção já passou pela tela (0 a 1) escolhe a foto
      function atualizar(progresso) {
        celularVideo.style.setProperty('--andou', progresso.toFixed(3));
        const i = Math.min(TOTAL - 1, Math.round(progresso * (TOTAL - 1)));
        desenhar(i);
      }
      if (temGsap) {
        ScrollTrigger.create({
          trigger: recursos,
          start: 'top 80%',
          end: 'bottom 20%',
          onUpdate: function (st) { atualizar(st.progress); }
        });
      } else {
        window.addEventListener('scroll', function () {
          const r = recursos.getBoundingClientRect();
          const total = r.height + window.innerHeight * 0.6;
          atualizar(Math.min(1, Math.max(0, (window.innerHeight * 0.8 - r.top) / total)));
        }, { passive: true });
      }
    }

    // --- 2. Galeria: a miniatura vira a foto em destaque ---
    const destaque = recursos.querySelector('.dg-destaque img');
    const legenda = recursos.querySelector('.dg-legenda');
    const miniaturas = recursos.querySelectorAll('.dg-miniaturas button');
    miniaturas.forEach(function (mini) {
      mini.addEventListener('click', function () {
        if (mini.getAttribute('aria-pressed') === 'true') return;
        miniaturas.forEach(function (m) { m.setAttribute('aria-pressed', String(m === mini)); });
        const trocar = function () {
          destaque.src = mini.dataset.foto;
          destaque.alt = mini.dataset.alt;
          legenda.textContent = mini.dataset.legenda;
          destaque.classList.remove('trocando');
        };
        if (reduzir) { trocar(); return; }
        destaque.classList.add('trocando');
        setTimeout(trocar, 180);
      });
    });

    // --- 3. Pedido: + e − mudam a quantidade e a mensagem do WhatsApp se monta sozinha ---
    const itens = recursos.querySelectorAll('.dp-cardapio li');
    const mensagem = recursos.querySelector('.dp-mensagem');
    const balao = recursos.querySelector('.dp-balao');
    const real = function (v) { return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
    function montar() {
      const linhas = [];
      let total = 0;
      itens.forEach(function (li) {
        const qtd = parseInt(li.querySelector('output').value, 10) || 0;
        if (!qtd) return;
        const subtotal = qtd * parseFloat(li.dataset.preco);
        total += subtotal;
        linhas.push(qtd + 'x ' + li.dataset.produto + ': ' + real(subtotal));
      });
      mensagem.innerHTML = '';
      const partes = linhas.length
        ? ['Olá! Quero fazer um pedido:'].concat(linhas)
        : ['Olá! Quero fazer um pedido:', '(escolha os produtos ao lado)'];
      partes.forEach(function (texto, k) {
        if (k) mensagem.appendChild(document.createElement('br'));
        mensagem.appendChild(document.createTextNode(texto));
      });
      if (linhas.length) {
        mensagem.appendChild(document.createElement('br'));
        const b = document.createElement('b');
        b.textContent = 'Total: ' + real(total);
        mensagem.appendChild(b);
      }
      balao.classList.remove('pulou');
      void balao.offsetWidth;
      balao.classList.add('pulou');
    }
    itens.forEach(function (li) {
      const saida = li.querySelector('output');
      li.querySelectorAll('[data-mudar]').forEach(function (botao) {
        botao.addEventListener('click', function () {
          const novo = Math.min(9, Math.max(0, (parseInt(saida.value, 10) || 0) + parseInt(botao.dataset.mudar, 10)));
          saida.value = novo;
          montar();
        });
      });
    });
  }

  /* ---------- 5. RECALCULAR AS POSIÇÕES ----------
     Quando a página abre já rolada (link com #, ou voltar de outra página), o ScrollTrigger
     pode medir antes da hora. Medimos de novo depois que tudo carregou e as fontes chegaram */
  if (temGsap) {
    const recalcular = function () { setTimeout(function () { ScrollTrigger.refresh(); }, 120); };
    if (document.readyState === 'complete') recalcular();
    else window.addEventListener('load', recalcular);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(recalcular);
  }
})();
