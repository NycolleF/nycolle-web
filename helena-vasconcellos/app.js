/* HELENA VASCONCELLOS · projeto conceitual
   JavaScript puro, sem biblioteca. Vale para as 4 páginas. */
(function () {
  const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const limitar = (n) => Math.min(1, Math.max(0, n));

  /* ---------- 1. ABERTURA ----------
     São 150 fotos tiradas do vídeo. Quanto mais a pessoa rola,
     mais para a frente é a foto desenhada no <canvas>. */
  const cine = document.querySelector('.cine');
  if (cine && !menosMovimento) {
    const TOTAL = 150;
    const pasta = matchMedia('(max-width: 800px)').matches ? 'mobile' : 'desktop';
    const tela = cine.querySelector('canvas');
    const ctx = tela.getContext('2d');
    const momentos = cine.querySelectorAll('.momento');
    const fotos = [];
    let atual = 0;
    let desenhada = -1;

    cine.classList.add('toca');

    const pronta = (i) => fotos[i] && fotos[i].complete && fotos[i].naturalWidth > 0;

    // Se a foto certa ainda não baixou, usa a mais próxima que já chegou
    function maisProxima(i) {
      for (let d = 0; d < TOTAL; d++) {
        if (pronta(i - d)) return i - d;
        if (pronta(i + d)) return i + d;
      }
      return -1;
    }

    function desenhar(i) {
      const j = maisProxima(i);
      if (j < 0 || j === desenhada) return;
      const f = fotos[j];
      const escala = Math.max(tela.width / f.naturalWidth, tela.height / f.naturalHeight);
      const l = f.naturalWidth * escala;
      const a = f.naturalHeight * escala;
      ctx.drawImage(f, (tela.width - l) / 2, (tela.height - a) / 2, l, a);
      desenhada = j;
    }

    function ajustar() {
      const nitidez = Math.min(devicePixelRatio || 1, 2);
      tela.width = tela.clientWidth * nitidez;
      tela.height = tela.clientHeight * nitidez;
      desenhada = -1;
    }

    // Para não gastar a internet de quem nem rolou: depois que a página carrega,
    // baixa só 1 a cada 8 fotos. O resto vem quando a pessoa começa a rolar
    const fila = [];
    [8, 4, 2, 1].forEach(function (passo) {
      for (let i = 0; i < TOTAL; i += passo) if (!fila.includes(i)) fila.push(i);
    });
    let limite = Math.ceil(TOTAL / 8);
    let baixando = 0;
    let proxima = 0;
    function baixar() {
      while (baixando < 6 && proxima < limite) {
        const i = fila[proxima++];
        const f = new Image();
        baixando++;
        f.onload = f.onerror = function () { baixando--; baixar(); };
        f.src = 'assets/frames/' + pasta + '/f_' + String(i + 1).padStart(4, '0') + '.webp';
        fotos[i] = f;
      }
    }
    function baixarTudo() { limite = TOTAL; baixar(); }
    if (document.readyState === 'complete') baixar();
    else addEventListener('load', baixar);
    ['scroll', 'wheel', 'touchstart', 'keydown'].forEach(function (gesto) {
      addEventListener(gesto, baixarTudo, { once: true, passive: true });
    });

    function quadro() {
      const caixa = cine.getBoundingClientRect();
      if (caixa.bottom > 0) {
        const alvo = limitar(-caixa.top / (cine.offsetHeight - innerHeight));
        atual += (alvo - atual) * 0.14; // persegue a rolagem com um leve atraso
        desenhar(Math.round(atual * (TOTAL - 1)));
        cine.style.setProperty('--avanco', atual.toFixed(3));
        momentos.forEach(function (m) {
          const ativo = atual >= Number(m.dataset.de) && atual < Number(m.dataset.ate);
          m.classList.toggle('ativo', ativo);
        });
      }
      requestAnimationFrame(quadro);
    }
    addEventListener('resize', ajustar);
    ajustar();
    requestAnimationFrame(quadro);
  }

  /* ---------- 2. MENU E FIO DE LUZ DO MÉTODO ---------- */
  const topo = document.querySelector('.topo');
  const passos = document.querySelector('.passos');
  function aoRolar() {
    topo.classList.toggle('rolou', scrollY > (cine ? cine.offsetHeight - 90 : 60));
    if (passos && !menosMovimento) {
      const c = passos.getBoundingClientRect();
      passos.style.setProperty('--fio', limitar((innerHeight * 0.65 - c.top) / c.height).toFixed(3));
    }
  }
  addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();

  const botaoMenu = document.querySelector('.menu-botao');
  function abrirMenu(aberto) {
    document.body.classList.toggle('menu-aberto', aberto);
    botaoMenu.setAttribute('aria-expanded', aberto);
    botaoMenu.textContent = aberto ? 'Fechar' : 'Menu';
  }
  botaoMenu.addEventListener('click', () => abrirMenu(!document.body.classList.contains('menu-aberto')));
  document.querySelectorAll('.menu a').forEach((a) => a.addEventListener('click', () => abrirMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') abrirMenu(false); });

  /* ---------- 3. ENTRADA SUAVE ---------- */
  const olho = new IntersectionObserver(function (itens) {
    itens.forEach(function (i) {
      if (!i.isIntersecting) return;
      i.target.classList.add('visto');
      olho.unobserve(i.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.revelar').forEach((el) => olho.observe(el));

  /* ---------- 4. WHATSAPP DE DEMONSTRAÇÃO ----------
     O número é fictício, então o botão explica em vez de abrir uma conversa.
     Em um cliente real, troque por um link https://wa.me/55DDDNUMERO */
  const demo = document.querySelector('.demo');
  document.querySelectorAll('[data-whats]').forEach((b) => b.addEventListener('click', () => demo.showModal()));

  /* ---------- 5. FORMULÁRIO DE DEMONSTRAÇÃO ----------
     Confere os campos, mas não envia nem guarda nada. */
  const form = document.querySelector('.form');
  if (form) {
    const whats = document.querySelector('.whats');
    new IntersectionObserver(([e]) => whats.classList.toggle('escondido', e.isIntersecting)).observe(form);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      let primeiroErro = null;
      form.querySelectorAll('[required]').forEach(function (c) {
        const ok = c.value.trim() !== '' && c.checkValidity();
        c.closest('.campo').classList.toggle('erro', !ok);
        c.setAttribute('aria-invalid', !ok);
        if (!ok && !primeiroErro) primeiroErro = c;
      });
      const status = form.querySelector('.form-status');
      if (primeiroErro) { status.textContent = ''; primeiroErro.focus(); return; }
      form.reset();
      status.textContent = 'Formulário preenchido certinho. Como este é um site de demonstração, nada foi enviado nem guardado.';
    });
  }
})();
