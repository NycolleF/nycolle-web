/* ABERTURA: órbita dos cartões e profundidade (parallax) */
(() => {
  const secao = document.querySelector('.abertura');
  const camadas = [...secao.querySelectorAll('[data-prof]')];
  const todos = [...secao.querySelectorAll('.cartao')];
  const botao = secao.querySelector('.pausa');
  const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  const telaPequena = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)');

  /* ----- Ajustes fáceis de mexer ----- */
  const SEGUNDOS_POR_VOLTA = 38;
  const SUAVIDADE = 4;              // quanto maior, mais rápido segue o mouse

  let cartoes, raioX, raioZ, queda, centroY, distancia, fuga;
  let giro = 0.35, pausado = false, naTela = true;
  const alvo = { x: 0, y: 0 }, mouse = { x: 0, y: 0 };
  const entrada = { raio: 1, opacidade: 1 };

  function medir() {
    if (telaPequena.matches) { vitrine.montar(); return; }
    vitrine.desmontar();
    const L = secao.clientWidth, A = secao.clientHeight;
    cartoes = todos.filter(c => getComputedStyle(c).display !== 'none');
    raioX = Math.min(L * 0.36, A * 0.85);
    raioZ = 400;
    queda = A * 0.1;                            // inclinação da órbita
    centroY = A * 0.03;
    distancia = 1300;                           // perspectiva: quanto menor, mais forte
    const c = cartoes[0];                       // ponto de fuga a 45% da altura, medido do centro do cartão
    fuga = c.offsetParent.clientHeight * 0.45 - (c.offsetTop + c.offsetHeight / 2);
    desenhar();
  }

  /* Põe cada cartão no seu ponto do círculo. z positivo = na frente da foto.
     A perspectiva é calculada aqui e a ordem é por z-index: se os cartões dividissem
     o mesmo espaço 3D com a foto, ela os cortaria ao meio. */
  function desenhar() {
    if (telaPequena.matches) return;            // no celular quem manda é a vitrine
    cartoes.forEach((c, i) => {
      const ang = giro + (i / cartoes.length) * Math.PI * 2 + mouse.x * 0.12;
      const lado = Math.sin(ang), frente = Math.cos(ang);
      const x = lado * raioX * entrada.raio;
      const z = frente * raioZ * entrada.raio;
      const y = centroY + frente * queda * (1 + mouse.y * 0.5);
      c.style.transform = `translateY(${fuga.toFixed(1)}px) perspective(${distancia}px) translate3d(${x.toFixed(1)}px,${(y - fuga).toFixed(1)}px,${z.toFixed(1)}px) rotateY(${(lado * 38).toFixed(1)}deg) scale(0.714)`;
      c.style.zIndex = Math.round(frente * 100) + (frente >= 0 ? 101 : 0);   // a foto fica no 100
      c.style.opacity = entrada.opacidade;
      c.style.setProperty('--veu', (Math.max(0, -frente) * 0.34).toFixed(2));
    });
    const some = menosMovimento.matches ? 0 : Math.min(1, scrollY / secao.clientHeight);
    camadas.forEach(c => {
      const p = c.dataset.prof;
      c.style.transform = `translate3d(${(-mouse.x * p).toFixed(2)}px,${(-mouse.y * p * 0.6 + some * (40 - c.dataset.prof) * 7).toFixed(2)}px,0)`;
    });
  }

  /* ----- CELULAR: a vitrine -----
     Sem 3D. Um site grande por vez na frente da foto. Ele sai pela lateral, volta
     por trás dela e o próximo entra pelo outro lado. A troca entre frente e trás
     só acontece fora da tela, então nunca aparece corte.
     Lugares: 0 = frente, 1 = atrás à esquerda, último = atrás à direita, resto = escondido. */
  const vitrine = (() => {
    const SEGUNDOS_PARADO = 2.6;
    let montada = false, ordem = [], linha = null, espera = null, largura = 0;

    function lugar(n) {
      const L = secao.clientWidth, w = ordem[0].offsetWidth, A = secao.clientHeight;
      if (n === 0) return { x: -secao.clientWidth * 0.03, y: A * 0.1, scale: 1, rotation: -2, '--veu': 0 };
      const lado = n === 1 ? -1 : n === ordem.length - 1 ? 1 : 0;
      return { x: lado * (L / 2 - w * 0.2), y: -A * 0.035, scale: lado ? 0.6 : 0.4, rotation: lado * 5, '--veu': 0.3 };
    }
    const arrumar = () => ordem.forEach((c, n) =>
      gsap.set(c, { ...lugar(n), opacity: 1, zIndex: n ? 1 : 101, force3D: true }));
    function agendar() {
      espera?.kill();
      if (!menosMovimento.matches) espera = gsap.delayedCall(SEGUNDOS_PARADO, () => {
        if (pausado || !naTela || document.hidden) agendar(); else passar(1);
      });
    }
    /* sentido 1: a frente sai pela esquerda; -1: pela direita */
    function passar(sentido) {
      if (!montada || linha?.isActive()) return;
      const fora = secao.clientWidth / 2 + ordem[0].offsetWidth * 0.62;
      const sai = ordem[0], entra = ordem[sentido > 0 ? ordem.length - 1 : 1];
      if (sentido > 0) ordem.unshift(ordem.pop()); else ordem.push(ordem.shift());
      const d = menosMovimento.matches ? 0 : 1;
      linha = gsap.timeline({ onComplete: agendar });
      ordem.forEach((c, n) => {
        const destino = { ...lugar(n), force3D: true };
        if (c === sai) {
          linha.to(c, { x: -sentido * fora, rotation: -sentido * 9, duration: 0.5 * d, ease: 'power2.in', force3D: true }, 0)
            .set(c, { zIndex: 1, scale: 0.6, y: destino.y, '--veu': 0.3 })
            .to(c, { ...destino, duration: 0.6 * d, ease: 'power3.out' });
        } else if (c === entra) {
          linha.to(c, { x: sentido * fora, duration: 0.3 * d, ease: 'power2.in', force3D: true }, 0)
            .set(c, { zIndex: 101, scale: 1, y: destino.y, rotation: sentido * 9, '--veu': 0 })
            .to(c, { ...destino, duration: 0.75 * d, ease: 'power3.out' });
        } else linha.to(c, { ...destino, duration: 0.9 * d, ease: 'power2.inOut' }, 0);
      });
    }
    return {
      passar,
      montar() {
        // A barra do navegador some e volta ao rolar: só a largura interessa
        if (montada && largura === secao.clientWidth) return;
        largura = secao.clientWidth;
        linha?.kill();
        const primeira = !montada;
        if (primeira) {
          ordem = todos.filter(c => getComputedStyle(c).display !== 'none');
          ordem.forEach(c => { c.style.transform = ''; });
          camadas.forEach(c => { c.style.transform = ''; });
        }
        montada = true;
        arrumar();
        if (primeira && !menosMovimento.matches) {
          linha = gsap.timeline({ onComplete: agendar })
            .from(ordem[0], { y: '+=90', opacity: 0, duration: 0.9, ease: 'power3.out' }, 0.5)
            .from(ordem.slice(1), { x: 0, opacity: 0, duration: 0.9, ease: 'power3.out' }, 0.7);
        } else agendar();
      },
      desmontar() {
        if (!montada) return;
        montada = false;
        linha?.kill(); espera?.kill();
        gsap.set(todos, { clearProps: 'all' });
      }
    };
  })();

  function quadro(_, ms) {
    if (telaPequena.matches || !naTela || pausado || menosMovimento.matches) return;
    const s = Math.min(ms, 60) / 1000;
    giro += (s / SEGUNDOS_POR_VOLTA) * Math.PI * 2;
    const k = 1 - Math.exp(-SUAVIDADE * s);
    mouse.x += (alvo.x - mouse.x) * k;
    mouse.y += (alvo.y - mouse.y) * k;
    desenhar();
  }

  /* Mouse e toque viram um número de -1 a 1 (0 = meio da tela) */
  const apontar = (x, y) => {
    alvo.x = gsap.utils.clamp(-1, 1, (x / innerWidth) * 2 - 1);
    alvo.y = gsap.utils.clamp(-1, 1, (y / innerHeight) * 2 - 1);
  };
  const soltar = () => { alvo.x = alvo.y = 0; };
  secao.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') apontar(e.clientX, e.clientY); });
  secao.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') soltar(); });
  // Celular: arrastar para o lado troca o site. passive: não atrapalha a rolagem
  let inicio = null;
  secao.addEventListener('touchstart', e => { inicio = e.touches[0]; }, { passive: true });
  secao.addEventListener('touchend', e => {
    if (!inicio) return;
    const dx = e.changedTouches[0].clientX - inicio.clientX, dy = e.changedTouches[0].clientY - inicio.clientY;
    inicio = null;
    if (telaPequena.matches && Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.4) vitrine.passar(dx < 0 ? 1 : -1);
  }, { passive: true });
  secao.addEventListener('touchcancel', () => { inicio = null; });

  botao.addEventListener('click', () => {
    pausado = !pausado;
    botao.setAttribute('aria-pressed', pausado);
  });

  // Fora da tela, a animação para e poupa bateria
  new IntersectionObserver(([e]) => { naTela = e.isIntersecting; }).observe(secao);
  addEventListener('resize', medir);
  menosMovimento.addEventListener('change', () => { mouse.x = mouse.y = 0; desenhar(); });

  /* Chegada: o sol sobe, os nomes aparecem e os cartões se abrem por trás da foto */
  if (!menosMovimento.matches) {
    entrada.raio = 0.3; entrada.opacidade = 0;
    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .from('.sol', { y: '45%', duration: 1.8 }, 0)
      .from('.nomes span', { yPercent: 60, opacity: 0, duration: 1, stagger: 0.12 }, 0.3)
      .to(entrada, { raio: 1, duration: 1.8, ease: 'expo.out' }, 0.6)
      .to(entrada, { opacidade: 1, duration: 0.6 }, 0.6);
  }
  medir();
  gsap.ticker.add(quadro);
})();
