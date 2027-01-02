/* PROJETOS: faixa curva em 3D, como ver um cilindro por dentro */
(() => {
  const secao = document.querySelector('.projetos');
  const faixa = secao.querySelector('.faixa');
  const anel = secao.querySelector('.anel');
  const telaPequena = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)');
  const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  const GRAU = Math.PI / 180;

  let itens = [], passo, R, centroZ;
  let daRolagem = 0;                 // giro que vem da rolagem (graus)
  let daMao = 0, alvoMao = 0;        // giro que vem de arrastar e das setas
  let naTela = false;

  anel.classList.add('em3d');
  faixa.classList.add('gira');

  /* Cada imagem vira várias fatias verticais, cada uma um pouco virada: é isso que faz a curva */
  function montar() {
    const pequena = telaPequena.matches;
    const fatias = pequena ? 6 : 5;
    anel.querySelectorAll('.curva').forEach(c => { c.parentNode.append(c.querySelector('.nome')); c.remove(); });
    itens = [...anel.children].filter(li => getComputedStyle(li).display !== 'none');
    passo = 360 / itens.length;

    const L = faixa.clientWidth, A = faixa.clientHeight;
    const proporcao = pequena ? 0.84 : 1.4;                       // largura / altura de cada imagem
    const arco = passo * 0.955;                                   // o resto é o espaço entre elas
    const ESCALA = 0.5 / 0.7;                                     // tamanho aparente da imagem do meio
    const fator = arco * GRAU;                                    // largura da imagem em raios
    // largura desejada na tela, sem deixar a imagem do meio passar da altura da faixa
    const larguraTela = Math.min(L * (pequena ? 0.66 : 0.33), A * 0.62 * proporcao);
    R = larguraTela / ESCALA / fator;
    centroZ = R * 0.8;
    faixa.style.perspective = R * 0.5 + 'px';
    const larg = R * fator, alt = larg / proporcao;
    anel.style.setProperty('--H', alt + 'px');
    anel.style.setProperty('--L', larg + 'px');

    itens.forEach((li, i) => {
      li.ang = i * passo;
      li.style.transform = `rotateY(${-li.ang}deg) translateZ(${-R}px)`;
      const curva = document.createElement('span');
      curva.className = 'curva';
      curva.style.setProperty('--img', `url("${li.querySelector('img').src}")`);
      const sub = arco / fatias, lf = 2 * R * Math.tan(sub / 2 * GRAU);
      for (let k = 0; k < fatias; k++) {
        const f = document.createElement('span'), a = (k - (fatias - 1) / 2) * sub;
        f.className = 'fatia';
        // cada fatia passa 2px por baixo da vizinha, para não aparecer emenda
        f.style.cssText = `width:${lf + 4}px;left:${-(lf + 4) / 2}px;background-position:${2 - k * lf}px 0;transform:translateZ(${R}px) rotateY(${-a}deg) translateZ(${-R}px)`;
        curva.append(f);
      }
      const nome = li.querySelector('.nome');
      nome.style.transform = `translateZ(${R * 0.07}px)`;
      const a = li.querySelector('a');
      a.append(curva); curva.append(nome);
      const img = li.querySelector('img'); img.style.display = 'none';
    });
    desenhar();
  }

  const menor = (g) => ((g % 360) + 540) % 360 - 180;              // ângulo entre -180 e 180
  function desenhar() {
    const giro = daRolagem + daMao;
    anel.style.transform = `translate3d(0,${R * 0.05}px,${centroZ}px) rotateX(-3deg) rotateZ(-2deg) rotateY(${giro}deg)`;
    itens.forEach(li => {
      const d = Math.abs(menor(li.ang - giro));
      li.classList.toggle('longe', d > 75);
      li.classList.toggle('meio', d <= passo / 2);
    });
  }

  function quadro(_, ms) {
    const falta = alvoMao - daMao;
    if (!naTela || Math.abs(falta) < 0.01) return;
    daMao += menosMovimento.matches ? falta : falta * (1 - Math.exp(-9 * Math.min(ms, 60) / 1000));
    desenhar();
  }

  /* ----- Arrastar (mouse ou dedo) ----- */
  let mao = null, andou = 0;
  faixa.addEventListener('pointerdown', e => {
    if (e.button) return;
    mao = { id: e.pointerId, x: e.clientX, v: 0, t: e.timeStamp }; andou = 0;
  });
  addEventListener('pointermove', e => {
    if (!mao || e.pointerId !== mao.id) return;
    const dx = e.clientX - mao.x, dt = Math.max(1, e.timeStamp - mao.t);
    andou += Math.abs(dx);
    if (andou > 6) faixa.classList.add('arrastando');
    const g = dx / (R * 0.714) / GRAU;
    alvoMao -= g;
    mao.v = mao.v * 0.6 + (g / dt) * 0.4; mao.x = e.clientX; mao.t = e.timeStamp;
  });
  const largar = e => {
    if (!mao || e.pointerId !== mao.id) return;
    if (andou > 6 && !menosMovimento.matches) {
      const pequena = telaPequena.matches, max = passo * (pequena ? 1 : 2);
      const parou = e.timeStamp - mao.t > 80;
      if (!parou) alvoMao -= gsap.utils.clamp(-max, max, mao.v * 220);                       // embalo
      if (pequena) alvoMao = Math.round((daRolagem + alvoMao) / passo) * passo - daRolagem;   // celular: para com um projeto no meio
    }
    mao = null; faixa.classList.remove('arrastando');
  };
  addEventListener('pointerup', largar);
  addEventListener('pointercancel', largar);
  faixa.addEventListener('dragstart', e => e.preventDefault());
  // quem arrastou não quis clicar
  faixa.addEventListener('click', e => { if (andou > 6 && e.detail) { e.preventDefault(); andou = 0; } }, true);

  /* ----- Setas e teclado ----- */
  secao.querySelectorAll('[data-passo]').forEach(b => b.addEventListener('click', () => {
    const atual = Math.round((daRolagem + alvoMao) / passo);
    alvoMao = (atual + +b.dataset.passo) * passo - daRolagem;
  }));
  anel.addEventListener('focusin', e => {
    if (!e.target.matches(':focus-visible')) return;
    faixa.scrollLeft = faixa.scrollTop = 0;
    alvoMao += menor(e.target.parentNode.ang - daRolagem - alvoMao);
  });

  /* ----- Rolagem: prende a seção e gira a faixa ----- */
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const voltas = { g: 0 };
    gsap.fromTo(voltas, { g: -25 }, {
      g: () => telaPequena.matches ? 130 : 290, ease: 'none',
      onUpdate: () => { daRolagem = voltas.g; desenhar(); },
      scrollTrigger: { trigger: secao, start: 'top top', end: () => '+=' + innerHeight * (telaPequena.matches ? 1.2 : 3), pin: true, scrub: 0.6, invalidateOnRefresh: true }
    });
  });

  // As imagens só são baixadas quando a pessoa chega perto da seção
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { anel.classList.add('carrega'); o.disconnect(); } }, { rootMargin: '150% 0px' }).observe(secao);
  new IntersectionObserver(([e]) => { naTela = e.isIntersecting; }).observe(secao);
  let espera; new ResizeObserver(() => { clearTimeout(espera); espera = setTimeout(montar, 120); }).observe(faixa);
  montar();
  gsap.ticker.add(quadro);
})();
