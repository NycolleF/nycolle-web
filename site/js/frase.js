/* FRASE GIGANTE: o farol ilumina as palavras e a luz vira dia */
(() => {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });   // a barra do celular some sem dar tranco
  const secao = document.querySelector('.frase');
  const noite = secao.querySelector('.noite');
  const facho = noite.querySelector('.facho');
  const luz = noite.querySelector('.f-luz');
  const palavras = [...noite.querySelectorAll('.p')];

  const dia = noite.cloneNode(true);
  dia.className = 'cena dia';
  dia.setAttribute('aria-hidden', 'true');             // leitor de tela lê a frase uma vez só
  secao.append(dia);

  /* Centro de um elemento sem contar o efeito de escala das palavras */
  const ponto = (el) => {
    const s = secao.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2 };
  };
  const lampada = () => ponto(luz);
  // mede na cópia "dia", cujas palavras nunca se mexem
  const fixas = [...dia.querySelectorAll('.p')];
  const angulo = (i) => {
    const l = lampada(), p = ponto(fixas[i]);
    const a = Math.atan2(p.y - l.y, p.x - l.x) * 180 / Math.PI;
    return a < 0 ? a + 360 : a;                         // evita que o facho dê a volta errada
  };
  const circulo = (raio) => () => { const l = lampada(); return `circle(${raio()}px at ${l.x}px ${l.y}px)`; };
  const posicionar = () => { const l = lampada(); facho.style.left = l.x + 'px'; facho.style.top = l.y + 'px'; };

  // Quantas telas de rolagem a cena dura: no celular, metade, para chegar logo ao resto da página
  const telaPequena = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)');
  const TELAS = () => telaPequena.matches ? 1.6 : 3.2;

  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    posicionar();
    ScrollTrigger.addEventListener('refreshInit', posicionar);
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: secao, start: 'top top', end: () => '+=' + innerHeight * TELAS(), pin: true, scrub: 0.5, invalidateOnRefresh: true }
    });
    gsap.set(palavras, { opacity: 0 });
    tl.fromTo(facho, { rotation: () => angulo(0) + 40, opacity: 0 }, { rotation: () => angulo(0), opacity: 1, duration: 0.7 }, 0);
    palavras.forEach((p, i) => {
      const t = 0.5 + i;
      if (i) tl.to(facho, { rotation: () => angulo(i), duration: 0.55, ease: 'power1.inOut' }, t - 0.25);
      tl.fromTo(p, { opacity: 0, scale: 1.35, y: '0.18em' }, { opacity: 1, scale: 1, y: 0, duration: 0.6, ease: 'power2.out', immediateRender: false }, t);
    });
    tl.fromTo(dia, { clipPath: circulo(() => 0) }, { clipPath: circulo(() => Math.hypot(innerWidth, secao.offsetHeight)), duration: 1.5, ease: 'power2.in' }, 5.5)
      .to({}, { duration: 0.7 });                       // segura a frase pronta um instante
    return () => { ScrollTrigger.removeEventListener('refreshInit', posicionar); gsap.set(palavras, { clearProps: 'all' }); };
  });
  // "Reduzir movimento": mostra direto a cena final, sem prender a rolagem
  mm.add('(prefers-reduced-motion: reduce)', () => { gsap.set(dia, { clipPath: 'none' }); });

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
