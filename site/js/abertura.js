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
    const L = secao.clientWidth, A = secao.clientHeight, pequena = telaPequena.matches;
    cartoes = todos.filter(c => getComputedStyle(c).display !== 'none');
    // No celular a foto é larga: o raio cresce até o cartão passar por fora do braço
    // na hora de trocar de lado (frente/trás), senão a troca aparece
    const foto = secao.querySelector('.foto').offsetHeight;
    raioX = pequena ? Math.max(L * 0.42, foto * 0.285 + cartoes[0].offsetWidth * 0.285) : Math.min(L * 0.36, A * 0.85);
    raioZ = pequena ? 230 : 400;
    queda = A * (pequena ? 0.075 : 0.1);        // inclinação da órbita
    centroY = A * (pequena ? 0.06 : 0.03);
    distancia = pequena ? 900 : 1300;           // perspectiva: quanto menor, mais forte
    const c = cartoes[0];                       // ponto de fuga a 45% da altura, medido do centro do cartão
    fuga = c.offsetParent.clientHeight * 0.45 - (c.offsetTop + c.offsetHeight / 2);
    desenhar();
  }

  /* Põe cada cartão no seu ponto do círculo. z positivo = na frente da foto.
     A perspectiva é calculada aqui e a ordem é por z-index: se os cartões dividissem
     o mesmo espaço 3D com a foto, ela os cortaria ao meio no celular. */
  function desenhar() {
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
      const p = c.dataset.prof * (telaPequena.matches ? 0.6 : 1);
      c.style.transform = `translate3d(${(-mouse.x * p).toFixed(2)}px,${(-mouse.y * p * 0.6 + some * (40 - c.dataset.prof) * 7).toFixed(2)}px,0)`;
    });
  }

  function quadro(_, ms) {
    if (!naTela || pausado || menosMovimento.matches) return;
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
  // passive: o toque mexe o cenário sem atrapalhar a rolagem
  const toque = e => apontar(e.touches[0].clientX, e.touches[0].clientY);
  secao.addEventListener('touchstart', toque, { passive: true });
  secao.addEventListener('touchmove', toque, { passive: true });
  secao.addEventListener('touchend', soltar);
  secao.addEventListener('touchcancel', soltar);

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
