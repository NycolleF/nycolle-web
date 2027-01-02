/* TODAS AS PÁGINAS: menu, e profundidade das paisagens */
(() => {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');

  /* ----- Menu: o facho do farol aponta para o item escolhido ----- */
  const mapa = document.querySelector('.mapa');
  const abrir = document.querySelector('.menu-abrir');
  if (mapa && abrir) {
    const facho = mapa.querySelector('.mapa-facho'), farol = mapa.querySelector('.mapa-farol');
    const mirar = (el) => {
      const f = farol.getBoundingClientRect(), r = el.getBoundingClientRect(), m = mapa.getBoundingClientRect();
      const x = f.left + f.width / 2, y = f.top + f.height * 0.2;      // altura da lâmpada no desenho
      facho.style.left = x - m.left + 'px'; facho.style.top = y - m.top + mapa.scrollTop + 'px';
      const a = Math.atan2(r.top + r.height / 2 - y, r.right - x) * 180 / Math.PI;
      facho.style.rotate = (a < 0 ? a + 360 : a) + 'deg';
    };
    const links = [...mapa.querySelectorAll('.mapa-principal a')];
    abrir.addEventListener('click', () => {
      mapa.showModal(); document.documentElement.style.overflow = 'hidden';
      requestAnimationFrame(() => mirar(mapa.querySelector('[aria-current]') || links[0]));
    });
    mapa.addEventListener('close', () => { document.documentElement.style.overflow = ''; });
    mapa.querySelector('.mapa-fechar').addEventListener('click', () => mapa.close());
    links.forEach(a => ['pointerenter', 'focus'].forEach(ev => a.addEventListener(ev, () => mirar(a))));
    mapa.addEventListener('click', e => { if (e.target.closest('a')) mapa.close(); });
  }

  /* ----- Paisagem do topo: cada camada anda --p pixels com o mouse e com a rolagem ----- */
  const capa = document.querySelector('.capa');
  if (capa && !calmo.matches) {
    let ax = 0, ay = 0, x = 0, y = 0, rodando = false;
    const quadro = () => {
      x += (ax - x) * 0.08; y += (ay - y) * 0.08;
      capa.style.setProperty('--mx', x.toFixed(3)); capa.style.setProperty('--my', y.toFixed(3));
      if (Math.abs(ax - x) + Math.abs(ay - y) > 0.004) requestAnimationFrame(quadro); else rodando = false;
    };
    const ir = (cx, cy) => { ax = cx / innerWidth * 2 - 1; ay = cy / innerHeight * 2 - 1; if (!rodando) { rodando = true; requestAnimationFrame(quadro); } };
    capa.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') ir(e.clientX, e.clientY); });
    capa.addEventListener('touchmove', e => ir(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
    addEventListener('scroll', () => { if (scrollY < capa.offsetHeight) capa.style.setProperty('--r', (scrollY / capa.offsetHeight).toFixed(3)); }, { passive: true });
  }

  document.querySelectorAll('[data-ano]').forEach(e => { e.textContent = new Date().getFullYear(); });
})();
/* O botão do menu sai do caminho ao descer e volta ao subir */
(() => {
  const b = document.querySelector('.menu-abrir'); let antes = scrollY;
  addEventListener('scroll', () => { const d = scrollY - antes; if (Math.abs(d) < 6) return; b?.classList.toggle('sobe', d > 0 && scrollY > 200); antes = scrollY; }, { passive: true });
})();
/* Página inicial: o letreiro acompanha o nome digitado; o aviso de cookies espera passar a abertura */
(() => {
  const campo = document.getElementById('nome-negocio'), letreiro = document.querySelector('.letreiro');
  campo?.addEventListener('input', () => { letreiro.textContent = campo.value.trim() || (document.documentElement.lang === 'en' ? 'Carter Home' : 'Casa Carvalho'); });
  const abertura = document.querySelector('.abertura');
  if (abertura) new IntersectionObserver(([e]) => document.body.classList.toggle('na-abertura', e.intersectionRatio > 0.15), { threshold: [0, 0.15, 0.3] }).observe(abertura);
})();
/* Vídeo de apresentação: botão grande de play; os controles do navegador entram quando ele começa */
document.querySelectorAll('.meu-video').forEach(caixa => {
  const video = caixa.querySelector('video'), botao = caixa.querySelector('.tocar');
  const marcar = tocando => document.body.classList.toggle('vendo-video', tocando);   // a notificação do WhatsApp espera
  video.controls = false; botao.hidden = false;
  botao.addEventListener('click', () => { video.controls = true; botao.hidden = true; video.focus(); video.play(); });
  video.addEventListener('play', () => marcar(true));
  video.addEventListener('pause', () => marcar(false));
  video.addEventListener('ended', () => { marcar(false); video.controls = false; botao.hidden = false; video.load(); });
});
