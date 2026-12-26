/* =========================================================
   INICIO.JS
   O visual novo da página inicial. Roda depois do index.js.
   1. Menu claro quando está em cima de uma seção escura
   2. Abertura: o "N" 3D (carrega o Three.js só quando precisa)
   3. Simulador: o nome que se digita sozinho na cena
   4. Da conversa ao site: a cena que anda com a rolagem
   5. Recalcular as posições | 6. Portfólio em carrossel 3D | 7. Janela "Abrir aqui"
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
    // Etapa 1: a conversa grande no meio; "digitando…" antes de cada mensagem
    tl.fromTo(q('.cv-chat'), { left: '20%', top: '8%', scale: 1 }, { left: '20%', top: '8%', scale: 1, duration: 0.01 }, 0)
      .fromTo(digitando, { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.02)
      .to(digitando, { opacity: 0, duration: 0.05 }, 0.14)
      .from(q('.cv-msg-1'), { opacity: 0, y: 14, duration: 0.15 }, 0.15)
      .to(digitando, { opacity: 1, duration: 0.05 }, 0.27)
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
          start: 'top 75%',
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


  /* ---------- 6. PORTFÓLIO: CARROSSEL 3D ----------
     Os projetos ficam em volta de um cilindro. O giro (em graus) vai para a variável --giro do CSS.
     - Setas, teclado (← →) e clique num projeto de lado: vai para o projeto
     - Arrastar (mouse ou dedo): gira junto e, ao soltar, para no projeto mais perto
     - Só o projeto da frente recebe o Tab (os outros ficam "inert")
     Com "menos movimento", nada disso liga: fica a fileira que desliza (CSS) */
  const secaoPortfolio = document.querySelector('.portfolio');
  const carrossel = secaoPortfolio && secaoPortfolio.querySelector('.carrossel');
  if (carrossel && !reduzir) {
    const trilho = carrossel.querySelector('.carrossel-trilho');
    const projetos = Array.from(carrossel.querySelectorAll('.projeto'));
    const total = projetos.length;
    const passo = 360 / total;
    const contador = secaoPortfolio.querySelector('.portfolio-contador b');
    const aviso = document.createElement('p');      // avisa o leitor de tela qual projeto está na frente
    aviso.className = 'so-leitor';
    aviso.setAttribute('aria-live', 'polite');
    carrossel.appendChild(aviso);

    const estadoGiro = { graus: 0 };
    let atual = -1;

    carrossel.classList.add('carrossel-3d');
    secaoPortfolio.classList.add('portfolio-3d');
    projetos.forEach(function (projeto, i) { projeto.style.setProperty('--i', i); });
    trilho.style.setProperty('--passo', passo + 'deg');

    // Largura dos cartões e raio do cilindro: o raio é o que faz os cartões ficarem lado a lado sem encostar
    function medir() {
      const largura = Math.min(Math.max(window.innerWidth * (window.innerWidth < 760 ? 0.8 : 0.44), 280), 560);
      const raio = (largura / 2) / Math.tan(Math.PI / total) + 30;
      trilho.style.setProperty('--largura', largura + 'px');
      trilho.style.setProperty('--raio', raio + 'px');
      let altura = 0;
      projetos.forEach(function (projeto) { altura = Math.max(altura, projeto.offsetHeight); });
      trilho.style.setProperty('--altura', altura + 'px');
    }

    function aplicar() {
      trilho.style.setProperty('--giro', estadoGiro.graus + 'deg');
      const frente = ((Math.round(-estadoGiro.graus / passo) % total) + total) % total;
      if (frente !== atual) {
        atual = frente;
        projetos.forEach(function (projeto, i) {
          const ativo = i === frente;
          projeto.classList.toggle('ativo', ativo);
          projeto.inert = !ativo;
        });
        if (contador) contador.textContent = String(frente + 1).padStart(2, '0');
        aviso.textContent = 'Projeto ' + (frente + 1) + ' de ' + total + ': ' + projetos[frente].querySelector('h3').textContent;
      }
    }

    function irPara(grausAlvo) {
      gsap.to(estadoGiro, { graus: grausAlvo, duration: 0.9, ease: 'power3.out', onUpdate: aplicar, overwrite: true });
    }
    function andar(quantos) {
      const base = Math.round(estadoGiro.graus / passo) * passo;
      irPara(base - quantos * passo);
    }

    secaoPortfolio.querySelector('.seta-anterior').addEventListener('click', function () { andar(-1); });
    secaoPortfolio.querySelector('.seta-proxima').addEventListener('click', function () { andar(1); });
    carrossel.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); andar(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); andar(-1); }
    });

    // Arrastar. touch-action: pan-y (no CSS) deixa a rolagem para baixo livre no celular
    let inicioX = 0, grausNoInicio = 0, arrastou = false, segurando = false, ultimoX = 0, ultimoT = 0, velocidade = 0;
    carrossel.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      segurando = true; arrastou = false;
      inicioX = ultimoX = e.clientX; ultimoT = performance.now(); velocidade = 0;
      grausNoInicio = estadoGiro.graus;
      gsap.killTweensOf(estadoGiro);
    });
    window.addEventListener('pointermove', function (e) {
      if (!segurando) return;
      const dx = e.clientX - inicioX;
      if (!arrastou && Math.abs(dx) > 6) { arrastou = true; carrossel.classList.add('arrastando'); }
      if (!arrastou) return;
      const largura = parseFloat(trilho.style.getPropertyValue('--largura')) || 400;
      estadoGiro.graus = grausNoInicio + dx / largura * passo * 1.1;
      const agora = performance.now();
      velocidade = (e.clientX - ultimoX) / Math.max(1, agora - ultimoT);
      ultimoX = e.clientX; ultimoT = agora;
      aplicar();
    });
    function soltar() {
      if (!segurando) return;
      segurando = false;
      carrossel.classList.remove('arrastando');
      if (!arrastou) return;
      // um "empurrão" rápido avança mais de um projeto
      const largura = parseFloat(trilho.style.getPropertyValue('--largura')) || 400;
      const extra = Math.max(-2 * passo, Math.min(2 * passo, velocidade * 180 / largura * passo));   // no máximo 2 projetos
      irPara(Math.round((estadoGiro.graus + extra) / passo) * passo);
    }
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);

    // Depois de arrastar, o clique que vem junto não abre links. Clique num projeto de lado: traz para a frente
    carrossel.addEventListener('click', function (e) {
      if (arrastou) { e.preventDefault(); e.stopPropagation(); arrastou = false; return; }
      const projeto = e.target.closest('.projeto');
      if (projeto && !projeto.classList.contains('ativo')) {
        e.preventDefault();
        const i = projetos.indexOf(projeto);
        let diferenca = i - atual;
        if (diferenca > total / 2) diferenca -= total;
        if (diferenca < -total / 2) diferenca += total;
        andar(diferenca);
      }
    }, true);

    medir();
    aplicar();
    window.addEventListener('resize', function () { medir(); });
    window.addEventListener('load', medir);
  }


  /* ---------- 7. "ABRIR AQUI": O SITE NUMA JANELA DENTRO DA PÁGINA ----------
     <dialog> nativo: prende o Tab, fecha com Esc e devolve o foco para o botão.
     O <iframe> só recebe o endereço ao abrir, e volta para vazio ao fechar (não fica carregando nada) */
  const janela = document.querySelector('.janela-site');
  if (janela && typeof janela.showModal === 'function') {
    const quadro = janela.querySelector('iframe');
    const tituloJanela = janela.querySelector('#janela-site-titulo');
    const linkNova = janela.querySelector('.janela-site-nova');
    const botoesTamanho = janela.querySelectorAll('[data-tamanho]');

    function tamanho(qual) {
      janela.classList.toggle('modo-celular', qual === 'celular');
      botoesTamanho.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tamanho === qual)); });
    }
    botoesTamanho.forEach(function (b) { b.addEventListener('click', function () { tamanho(b.dataset.tamanho); }); });

    document.querySelectorAll('.projeto-abrir').forEach(function (botao) {
      botao.addEventListener('click', function () {
        tituloJanela.textContent = botao.dataset.nome;
        linkNova.href = botao.dataset.site;
        quadro.title = 'Site ' + botao.dataset.nome + ' (projeto demonstrativo)';
        quadro.src = botao.dataset.site;
        tamanho('computador');
        janela.showModal();
        if (typeof travarRolagem === 'function') travarRolagem(true);
      });
    });
    janela.querySelector('.janela-site-fechar').addEventListener('click', function () { janela.close(); });
    // Clique no fundo escuro (fora da janela) também fecha
    janela.addEventListener('click', function (e) { if (e.target === janela) janela.close(); });
    janela.addEventListener('close', function () {
      quadro.src = 'about:blank';
      if (typeof travarRolagem === 'function') travarRolagem(false);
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
