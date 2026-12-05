/* MODELOS.JS
   Vale para o salão, a casa de ração e a padaria:
   1. abertura que anda com a rolagem   2. menu   3. entrada suave */
(function () {
  const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. ABERTURA ----------
     <section class="cine" data-pasta="img/modelos/salao" data-quadros="120">
     São fotos tiradas de um vídeo: quanto mais a pessoa rola, mais adiante é a foto */
  const cine = document.querySelector('.cine');
  if (cine && !menosMovimento) {
    const TOTAL = Number(cine.dataset.quadros);
    const celular = matchMedia('(max-width: 860px)').matches;
    const pasta = cine.dataset.pasta + (celular ? '/mobile/' : '/desktop/');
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
      // data-foco: qual parte da foto fica à vista quando sobra largura (0 = esquerda, 1 = direita).
      // As fotos do celular já foram recortadas em volta do assunto
      const foco = celular ? 0.5 : Number(cine.dataset.foco || 0.5);
      const x = Math.min(0, Math.max(tela.width - l, tela.width / 2 - l * foco));
      ctx.drawImage(f, x, (tela.height - a) / 2, l, a);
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
        f.src = pasta + 'f_' + String(i + 1).padStart(4, '0') + '.webp';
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
        const alvo = Math.min(1, Math.max(0, -caixa.top / (cine.offsetHeight - innerHeight)));
        atual += (alvo - atual) * 0.14;
        desenhar(Math.round(atual * (TOTAL - 1)));
        momentos.forEach(function (m) {
          m.classList.toggle('ativo', atual >= Number(m.dataset.de) && atual < Number(m.dataset.ate));
        });
      }
      requestAnimationFrame(quadro);
    }
    addEventListener('resize', ajustar);
    ajustar();
    requestAnimationFrame(quadro);
  }

  /* ---------- 2. MENU ---------- */
  const topo = document.querySelector('.topo');
  const aoRolar = () => topo.classList.toggle('rolou', scrollY > (cine ? cine.offsetHeight - 90 : 10));
  addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();

  const botao = document.querySelector('.menu-botao');
  function abrir(aberto) {
    document.body.classList.toggle('menu-aberto', aberto);
    botao.setAttribute('aria-expanded', aberto);
    botao.textContent = aberto ? 'Fechar' : 'Menu';
  }
  botao.addEventListener('click', () => abrir(!document.body.classList.contains('menu-aberto')));
  document.querySelectorAll('.menu a').forEach((a) => a.addEventListener('click', () => abrir(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') abrir(false); });

  /* ---------- 3. ENTRADA SUAVE ---------- */
  const olho = new IntersectionObserver(function (itens) {
    itens.forEach(function (i) {
      if (i.isIntersecting) { i.target.classList.add('visto'); olho.unobserve(i.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.revelar').forEach((el) => olho.observe(el));
})();
