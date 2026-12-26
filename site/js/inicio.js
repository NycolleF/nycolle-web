/* =========================================================
   INICIO.JS
   O visual novo da página inicial. Roda depois do index.js.
   1. Menu claro quando está em cima de uma seção escura
   2. Abertura: o "N" 3D (carrega o Three.js só quando precisa)
   3. Simulador: o nome que se digita sozinho na cena
   Regra da casa: nenhum texto fica escondido esperando animação.
   ========================================================= */
(function () {
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const celular = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  const temGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  if (temGsap) gsap.registerPlugin(ScrollTrigger);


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
})();
