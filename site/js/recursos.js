/* RECURSOS: quatro demonstrações que funcionam na própria página */
(() => {
  /* Versão em inglês (pasta /en/): textos em inglês e imagens na pasta de cima */
  const EN = document.documentElement.lang === 'en', RAIZ = document.documentElement.dataset.raiz || '';

  /* 1. Vídeo que anda com a rolagem: 48 fotos, a rolagem escolhe qual desenhar */
  const secao = document.querySelector('.rola'), tela = secao.querySelector('canvas'), trilho = secao.querySelector('.trilho i');
  const c = tela.getContext('2d'), fotos = []; const TOTAL = 48; let atual = -1;
  const mostrar = (n) => {
    // se a foto certa ainda não chegou, usa a mais próxima que já chegou
    for (let k = n; k >= 0; k--) if (fotos[k]?.complete && fotos[k].naturalWidth) { if (k !== atual) { atual = k; c.drawImage(fotos[k], 0, 0, tela.width, tela.height); } return; }
  };
  const rolar = () => {
    const r = secao.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    trilho.style.transform = `scaleX(${p})`; mostrar(Math.round(p * (TOTAL - 1)));
  };
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return; o.disconnect();
    for (let i = 0; i < TOTAL; i++) { const f = new Image(); f.onload = rolar; f.src = `${RAIZ}img/rolagem/f_${String(1 + i * 3).padStart(4, '0')}.webp`; fotos.push(f); }
    addEventListener('scroll', rolar, { passive: true });
  }, { rootMargin: '100% 0px' }).observe(secao);

  /* 2. Galeria */
  const g = document.querySelector('.galeria'), grande = g.querySelector('figure img'), leg = g.querySelector('figcaption span');
  g.querySelectorAll('.minis button').forEach(b => b.addEventListener('click', () => {
    g.querySelectorAll('.minis button').forEach(o => o.setAttribute('aria-pressed', o === b));
    grande.src = b.querySelector('img').src; grande.alt = b.dataset.alt; leg.textContent = b.dataset.legenda;
  }));

  /* 3. Pedido que vira mensagem */
  const itens = [...document.querySelectorAll('.pedido li')], msg = document.querySelector('.conversa p');
  const real = (v) => 'R$ ' + (EN ? v.toFixed(2) : v.toFixed(2).replace('.', ','));
  const montar = () => {
    let total = 0; const linhas = [];
    itens.forEach(li => { const q = +li.querySelector('output').textContent; if (q) { const v = q * li.dataset.preco; total += v; linhas.push(`${q}x ${li.dataset.produto}: ${real(v)}`); } });
    msg.innerHTML = total ? `${EN ? 'Hi! I\'d like to place an order:' : 'Olá! Quero fazer um pedido:'}<br>${linhas.join('<br>')}<br><b>Total: ${real(total)}</b>` : EN ? 'Pick a product to build the order.' : 'Escolha um produto para montar o pedido.';
  };
  itens.forEach(li => li.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    const o = li.querySelector('output'); o.textContent = Math.min(20, Math.max(0, +o.textContent + +b.dataset.mudar)); montar();
  })));

  /* 4. Botão que chama atenção */
  const aviso = document.querySelector('.toque .aviso');
  const chegar = () => { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) gsap.timeline().fromTo(aviso, { y: -90, scale: 0.8, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.7, ease: 'back.out(1.5)' }).to(aviso, { keyframes: { rotation: [0, -1.6, 1.6, -1.2, 1.2, 0] }, duration: 0.45, ease: 'none' }); };
  document.querySelector('.de-novo').addEventListener('click', chegar);
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); chegar(); } }, { threshold: 0.5 }).observe(aviso);
})();
