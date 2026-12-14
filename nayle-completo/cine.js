/* Naylê Oliveira · efeitos cinematográficos de rolagem */

// ===== CONFIGURAÇÃO =====
// REVISAR: coloque aqui o e-mail que vai receber o formulário de contato.
// Enquanto estiver vazio, o formulário encaminha a pessoa para o WhatsApp.
const EMAIL_FORM = '';
const WHATSAPP = 'https://wa.me/qr/H6PLXAG7FJEKE1';
// ========================

document.documentElement.classList.add('js');
const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const temGsap = !!(window.gsap && window.ScrollTrigger);

// Cabeçalho e menu
const topo = document.querySelector('.topo');
const aoRolar = () => topo && topo.classList.toggle('rolou', scrollY > 30);
addEventListener('scroll', aoRolar, { passive: true }); aoRolar();
document.querySelector('.menu-botao')?.addEventListener('click', () => {
  const aberto = document.body.classList.toggle('menu-aberto');
  document.querySelector('.menu-botao').setAttribute('aria-expanded', aberto);
});
document.querySelectorAll('.menu a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu-aberto')));

// Formulário
document.querySelectorAll('form.form').forEach(form => {
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const ok = form.querySelector('.ok');
    const dados = new FormData(form);
    if (!EMAIL_FORM) {
      ok.innerHTML = 'Obrigada! Para concluir o agendamento, <a href="' + WHATSAPP + '" target="_blank" rel="noopener"><b>chame a Naylê no WhatsApp</b></a>.';
      ok.style.display = 'block';
      return;
    }
    const botao = form.querySelector('button[type=submit]');
    botao.disabled = true; botao.textContent = 'Enviando…';
    try {
      const r = await fetch('https://formsubmit.co/ajax/' + EMAIL_FORM, { method: 'POST', headers: { Accept: 'application/json' }, body: dados });
      if (!r.ok) throw new Error();
      form.reset();
      ok.textContent = 'Mensagem enviada. A Naylê responde em breve.';
    } catch {
      ok.textContent = 'Não foi possível enviar agora. Fale direto pelo WhatsApp, por favor.';
    }
    ok.style.display = 'block';
    botao.disabled = false; botao.textContent = 'Enviar mensagem';
  });
});

if (!temGsap || semMovimento) {
  document.documentElement.classList.add('estatico');
  document.querySelectorAll('[data-reveal]').forEach(el => el.style.opacity = 1);
} else {
  iniciar();
}

function iniciar() {
  gsap.registerPlugin(ScrollTrigger);

  // Rolagem suave
  if (window.Lenis) {
    const lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // Títulos: palavras sobem de dentro de uma máscara
  const quebrar = no => {
    [...no.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.append(p); return; }
          const m = document.createElement('span'); m.className = 'linha-mascara';
          const i = document.createElement('span'); i.textContent = p; m.append(i); frag.append(m);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.classList.contains('linha-mascara')) quebrar(n);
    });
  };
  document.querySelectorAll('[data-split]').forEach(el => {
    quebrar(el);
    gsap.from(el.querySelectorAll('.linha-mascara > span'), {
      yPercent: 110, rotate: 4, duration: 1.1, ease: 'expo.out', stagger: 0.06,
      scrollTrigger: { trigger: el, start: 'top 88%' }
    });
  });

  // Revelação
  document.querySelectorAll('[data-reveal]').forEach(el => {
    gsap.fromTo(el, { opacity: 0, y: 50 }, {
      opacity: 1, y: 0, duration: 1.2, ease: 'power3.out', delay: +el.dataset.reveal || 0,
      scrollTrigger: { trigger: el, start: 'top 90%' }
    });
  });

  // Parallax
  document.querySelectorAll('[data-parallax]').forEach(el => {
    const f = parseFloat(el.dataset.parallax);
    gsap.fromTo(el, { yPercent: -f * 50 }, {
      yPercent: f * 50, ease: 'none',
      scrollTrigger: { trigger: el.closest('section') || el, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  // Zoom lento (Ken Burns) nas fotos
  document.querySelectorAll('[data-zoom]').forEach(el => {
    gsap.fromTo(el, { scale: 1.22 }, {
      scale: 1, ease: 'none',
      scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  // Anéis dos selos (e pratos) girando com a rolagem
  document.querySelectorAll('[data-girar]').forEach(el => {
    gsap.fromTo(el, { rotate: -parseFloat(el.dataset.girar) }, {
      rotate: parseFloat(el.dataset.girar), ease: 'none',
      scrollTrigger: { trigger: el.closest('section') || el, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  // Foto aparece por cortina
  document.querySelectorAll('[data-cortina]').forEach(el => {
    gsap.fromTo(el, { clipPath: 'inset(100% 0 0 0)' }, {
      clipPath: 'inset(0% 0 0 0)', duration: 1.6, ease: 'expo.inOut',
      scrollTrigger: { trigger: el, start: 'top 82%' }
    });
  });

  heroiCinema();
  fasesBariatrica();
  addEventListener('load', () => ScrollTrigger.refresh());
}

function heroiCinema() {
  const cine = document.querySelector('.cine');
  if (!cine) return;
  const prato = cine.querySelector('.prato--heroi');
  const bolha = cine.querySelector('.bolha--a');
  // só o anel de texto do selo gira; a foto do centro fica de pé
  const giro = prato.querySelector('.selo-anel') || prato;
  const m1 = cine.querySelector('.m1'), m2 = cine.querySelector('.m2'), m3 = cine.querySelector('.m3');
  const palavras = m2.querySelectorAll('.palavra, .sub');
  const folhas = cine.querySelectorAll('.folha');
  const dica = cine.querySelector('.rolar-dica');

  // Entrada ao carregar
  const entrada = gsap.timeline({ defaults: { ease: 'expo.out' } });
  entrada
    .from(bolha, { scale: 0, duration: 1.6 })
    .from(prato, { scale: .6, opacity: 0, duration: 1.8 }, '<.15')
    .from(giro, { rotate: -90, duration: 1.8 }, '<')
    .from(m1.children, { y: 40, opacity: 0, duration: 1.2, stagger: .1 }, '<.2')
    .from(folhas, { opacity: 0, scale: .4, duration: 1.4, stagger: .06 }, '<');

  gsap.set([m2, m3], { autoAlpha: 0 });

  const mm = gsap.matchMedia();
  mm.add({ desk: '(min-width: 981px)', mob: '(max-width: 980px)' }, ctx => {
    const { desk } = ctx.conditions;
    const vw = () => innerWidth;
    const pratoW = () => prato.offsetWidth;
    // posições do prato: direita → esquerda → centro
    const xEsq = () => desk ? -(vw() * 0.93 - pratoW() / 2 - vw() * 0.27) : 0;
    const xCentro = () => desk ? -(vw() * 0.93 - pratoW() / 2 - vw() / 2) : 0;

    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      scrollTrigger: { trigger: cine, start: 'top top', end: '+=260%', pin: true, scrub: 1, anticipatePin: 1, invalidateOnRefresh: true }
    });
    tl.to(dica, { autoAlpha: 0, duration: .2 }, 0)
      .to(m1, { autoAlpha: 0, y: -70, duration: .6 }, 0)
      .to(prato, { x: xEsq, scale: desk ? .92 : .88, duration: 1 }, 0)
      .to(giro, { rotate: 140, duration: 1 }, 0)
      .to(bolha, { x: xEsq, scale: desk ? .8 : .85, borderRadius: '46% 54% 42% 58%', duration: 1 }, 0)
      .set(m2, { autoAlpha: 1 }, .45)
      .fromTo(palavras, { y: 60, opacity: 0 }, { y: 0, opacity: 1, stagger: .14, duration: .5, ease: 'power3.out' }, .5)
      .to({}, { duration: .5 })
      .to(palavras, { y: -50, opacity: 0, stagger: .06, duration: .45 }, '+=0')
      .set(m2, { autoAlpha: 0 })
      .to(prato, { x: xCentro, y: desk ? '-14vh' : '-4vh', scale: desk ? .78 : .8, duration: 1 }, '<-.3')
      .to(giro, { rotate: 260, duration: 1 }, '<')
      .to(bolha, { x: xCentro, y: desk ? '-14vh' : '-4vh', scale: desk ? 1.25 : 1.1, opacity: .7, borderRadius: '50%', duration: 1 }, '<')
      .fromTo(m3, { autoAlpha: 0, y: 80 }, { autoAlpha: 1, y: 0, duration: .7, ease: 'power3.out' }, '-=.45')
      .to({}, { duration: .3 });

    folhas.forEach((f, i) => {
      const d = parseFloat(f.dataset.prof || 1);
      tl.to(f, { y: -260 * d, x: (i % 2 ? 1 : -1) * 90 * d, rotate: (i % 2 ? 1 : -1) * 120 * d, ease: 'none', duration: tl.duration() }, 0);
    });
  });
}

function fasesBariatrica() {
  const bloco = document.querySelector('.fases');
  if (!bloco) return;
  const imgs = bloco.querySelectorAll('.imgs img');
  const txts = bloco.querySelectorAll('.fase');
  const barras = bloco.querySelectorAll('.progresso b');
  const n = txts.length;
  gsap.set([...imgs].slice(1), { autoAlpha: 0, scale: .7, rotate: -60 });
  gsap.set([...txts].slice(1), { autoAlpha: 0, y: 50 });

  const tl = gsap.timeline({
    defaults: { ease: 'power2.inOut' },
    scrollTrigger: { trigger: bloco.querySelector('.grade'), start: 'top top', end: `+=${n * 90}%`, pin: true, scrub: 1, anticipatePin: 1 }
  });
  tl.to(barras[0], { scaleX: 1, duration: 1, ease: 'none' });
  for (let i = 1; i < n; i++) {
    tl.to(imgs[i - 1], { autoAlpha: 0, scale: 1.2, rotate: 60, duration: .6 }, `f${i}`)
      .to(txts[i - 1], { autoAlpha: 0, y: -50, duration: .5 }, `f${i}`)
      .to(imgs[i], { autoAlpha: 1, scale: 1, rotate: 0, duration: .7 }, `f${i}+=.15`)
      .to(txts[i], { autoAlpha: 1, y: 0, duration: .6 }, `f${i}+=.25`)
      .to(barras[i], { scaleX: 1, duration: 1, ease: 'none' }, `f${i}+=.25`);
  }
  tl.to({}, { duration: .4 });
}
