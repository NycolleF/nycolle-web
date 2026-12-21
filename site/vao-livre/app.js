{
const C = window.CONFIG, $ = s => document.querySelector(s);
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Medição de anúncios: só carrega se os códigos estiverem no config.js */
if (C.metaPixel) {
  const f = window.fbq = function () { f.callMethod ? f.callMethod(...arguments) : f.queue.push(arguments); };
  f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
  document.head.append(Object.assign(document.createElement('script'), { async: true, src: 'https://connect.facebook.net/en_US/fbevents.js' }));
  fbq('init', C.metaPixel); fbq('track', 'PageView');
}
if (C.googleTag) {
  window.dataLayer = []; window.gtag = function () { dataLayer.push(arguments); };
  document.head.append(Object.assign(document.createElement('script'), { async: true, src: 'https://www.googletagmanager.com/gtag/js?id=' + C.googleTag }));
  gtag('js', new Date()); gtag('config', C.googleTag);
}
const contato = origem => {
  window.fbq?.('track', 'Contact', { origem });
  window.gtag?.('event', 'generate_lead', { origem });
};

/* Antes e depois */
const comp = $('#comparar'), corte = $('#corte');
let anim = 0;
const mover = v => { v = Math.max(0, Math.min(100, v)); corte.value = v; comp.style.setProperty('--p', v + '%'); };
const parar = () => cancelAnimationFrame(anim);
const porToque = e => { const r = comp.getBoundingClientRect(); mover((e.clientX - r.left) / r.width * 100); };
comp.addEventListener('pointerdown', e => { parar(); comp.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse') porToque(e); });
comp.addEventListener('pointermove', e => { if (comp.hasPointerCapture(e.pointerId)) porToque(e); });
corte.addEventListener('input', () => { parar(); mover(+corte.value); });
if (!calmo) {
  const t0 = performance.now(), de = 96, ate = 38;
  mover(de);
  const passo = t => {
    const k = Math.max(0, Math.min(1, (t - t0 - 500) / 1700)), s = 1 - (1 - k) ** 3;
    mover(de + (ate - de) * s);
    if (k < 1) anim = requestAnimationFrame(passo);
  };
  anim = requestAnimationFrame(passo);
} else mover(38);

/* Galeria */
const trilho = $('#trilho');
const rolar = d => trilho.scrollBy({ left: d * (trilho.firstElementChild.offsetWidth + 20), behavior: calmo ? 'auto' : 'smooth' });
$('#ant').onclick = () => rolar(-1);
$('#prox').onclick = () => rolar(1);
trilho.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); rolar(e.key === 'ArrowRight' ? 1 : -1); }
});

/* Pedido: nome e largura inicial (cm) de cada ambiente */
const AMB = {
  cozinha: ['Cozinha', 300], closet: ['Closet', 240], sala: ['Sala', 300],
  lavanderia: ['Lavanderia', 200], banheiro: ['Banheiro', 120], escritorio: ['Escritório', 220]
};
const ACAB = {   // nome, cor, linha, é madeira?
  carvalho: ['Carvalho claro', '#d6b181', '#8a6538', 1], freijo: ['Freijó', '#b9814c', '#6d4522', 1],
  nogueira: ['Nogueira', '#7a5238', '#3f2718', 1], oliva: ['Verde-oliva', '#6b7850', '#363f26', 0],
  grafite: ['Grafite', '#53585a', '#25292a', 0], branco: ['Branco', '#f4f4ef', '#8b9080', 0]
};
const amostra = (c, l, m) => m ? `repeating-linear-gradient(92deg,${l}30 0 1px,transparent 1px 7px,${l}22 7px 9px,transparent 9px 16px),${c}` : c;
$('#ambs').innerHTML = Object.entries(AMB).map(([k, v], i) =>
  `<label><input type="radio" name="amb" id="amb-${k}" value="${k}"${i ? '' : ' checked'}><span>${v[0]}</span></label>`).join('');
$('#acabs').innerHTML = Object.entries(ACAB).map(([k, v], i) =>
  `<label><input type="radio" name="acab" id="acab-${k}" value="${k}" aria-label="${v[0]}"${i ? '' : ' checked'}><span style="background:${amostra(v[1], v[2], v[3])}"></span></label>`).join('');

/* Desenho em centímetros; z = altura a partir do chão */
let madeira = 1;
const b = (x, z, w, h, c = 'f', rx = 0) => {
  const p = `x="${x.toFixed(1)}" y="${(-z - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx}"`;
  return `<rect class="${c}" ${p}/>` + (c === 'f' && madeira ? `<rect class="v" ${p}/>` : '');
};
const lin = (x1, z1, x2, z2, c = 'p') => `<path class="${c}" d="M${x1} ${-z1}L${x2} ${-z2}"/>`;
const circ = (x, z, r, c) => `<circle class="${c}" cx="${x}" cy="${-z}" r="${r}"/>`;
const vezes = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const porta = (x, z, w, h, alto) => {
  const y = alto ? z + h - 6 : z + 5;
  return b(x, z, w, h) + lin(x + w / 2 - 6, y, x + w / 2 + 6, y);
};
const gavetas = (x, z, w, h, n = 3) => vezes(n, i => porta(x, z + i * h / n, w, h / n, 1));
const nicho = (x, z, w, h) => b(x, z, w, h) + b(x + 3, z + 3, w - 6, h - 6, 'n');
const livros = (x, z, n) => vezes(n, i => {
  const h = 17 + i * 7 % 6;
  return `<rect x="${x + i * 5}" y="${-z - h}" width="4" height="${h}" fill="${['#2b3521', '#ffd028', '#a9b397', '#8c4a2f'][i % 4]}"/>`;
});
const torneira = (x, z) => `<path class="p" d="M${x} ${-z}v-22q0-8 8-8t8 8v3"/>`;
const roupa = (x, z, w, k) => lin(x + 4, z, x + w - 4, z) + vezes(Math.floor((w - 16) / 9), i => {
  const h = k + i * 13 % 17;
  return `<path d="M${x + 9 + i * 9} ${-z}l4 5v${h}h-8v${-h}z" fill="${['#e9e6da', '#55613f', '#c7cdb8', '#8c4a2f', '#ffffff'][i % 5]}" stroke="#23271f" stroke-width=".5"/>`;
});

const MOVEL = {
  cozinha(W) {
    const torre = W >= 200 ? 62 : 0, U = W - torre, n = Math.max(2, Math.round(U / 55)), m = U / n;
    return b(0, 0, W, 8, 'k') +
      vezes(n, i => i % 3 === 1 ? gavetas(i * m, 8, m, 78) : porta(i * m, 8, m, 78, 1)) +
      b(0, 90, U, 55, 'c') + b(0, 86, U, 4, 't') +
      vezes(n, i => i % 4 === 2 ? nicho(i * m, 145, m, 75) + lin(i * m + 3, 182, i * m + m - 3, 182, 'r') : porta(i * m, 145, m, 75)) +
      b(m + 4, 90, m - 8, 2, 'k') + b(m + 10, 92, 18, 12, 'k', 2) + torneira(m * .4, 90) +
      (torre ? porta(U, 8, 62, 80, 1) + b(U, 88, 62, 52) + b(U + 5, 92, 52, 44, 'k', 2) + b(U + 11, 97, 40, 24, 'e') + porta(U, 140, 62, 80) : '');
  },
  closet(W) {
    const n = Math.max(1, Math.round(W / 85)), m = W / n;
    return b(0, 0, W, 238) + vezes(n, i => {
      const x = i * m + 4, w = m - 8, tipo = i % 3;
      const miolo = tipo === 0 ? roupa(x, 188, w, 72) + gavetas(x, 8, w, 54, 2)
        : tipo === 1 ? gavetas(x, 8, w, 80, 4) + vezes(2, k => b(x, 124 + k * 36, w, 4)) + b(x + 8, 88, w * .5, 12, 'c', 2) + b(x + 8, 128, w * .6, 14, 'c', 2) + b(x + 12, 164, w * .4, 11, 'c', 2)
        : roupa(x, 188, w, 48) + b(x, 104, w, 4) + roupa(x, 96, w, 44);
      return b(x, 8, w, 226, 'n') + b(x, 196, w, 4) + miolo + b(x + 8, 200, w * .55, 18, 't', 2);
    });
  },
  sala(W) {
    const P = W * .66, x = (W - P) / 2, tv = Math.min(140, P - 16), n = Math.max(2, Math.round(W / 70)), lado = x - 8;
    return b(x, 0, P, 238) + vezes(Math.floor(P / 7), i => lin(x + 5 + i * 7, 0, x + 5 + i * 7, 238, 'r')) +
      b((W - tv) / 2, 92, tv, tv * .57, 'k', 2) +
      vezes(n, i => porta(i * W / n, 26, W / n, 34, 1)) + b(0, 60, W, 4, 't') +
      (lado > 24 ? vezes(3, i => b(W - lado, 108 + i * 38, lado, 4) + (i % 2 ? circ(W - lado / 2, 159, 8, 'e') : livros(W - lado + 4, 112 + i * 38, Math.min(6, Math.floor(lado / 6))))) : '') +
      b(8, 64, 14, 22, 'c', 5) + `<path class="p" d="M15-86q-12-14-8-26M15-86q0-16 3-32M15-86q10-10 14-22" style="stroke:#6b7850"/>`;
  },
  lavanderia(W) {
    const k = W >= 180 ? 2 : 1, M = 64 * k, R = W - M, n = Math.max(1, Math.round(R / 50)), u = Math.max(2, Math.round(W / 55)), m = W / u;
    return b(0, 0, W, 6, 'k') +
      vezes(k, i => b(i * 64, 6, 64, 86) + b(i * 64 + 3, 6, 58, 82, 'c', 2) + circ(i * 64 + 32, 42, 21, 'k') + circ(i * 64 + 32, 42, 15, 'e') + b(i * 64 + 8, 74, 22, 8, 't', 1) + circ(i * 64 + 50, 78, 3.5, 'k')) +
      vezes(n, i => porta(M + i * R / n, 6, R / n, 86, 1)) + b(0, 92, W, 4, 't') + torneira(W - 30, 96) + b(12, 96, 34, 18, 'n', 3) +
      vezes(u, i => i === 1 ? nicho(i * m, 155, m, 65) + b(i * m + 8, 158, m * .5, 12, 'c', 2) + b(i * m + 8, 170, m * .45, 10, 't', 2) : porta(i * m, 155, m, 65));
  },
  banheiro(W) {
    const n = Math.max(2, Math.round(W / 60)), m = W / n, cubas = W >= 220 ? [W / 4, W * .75] : [W / 2];
    return vezes(n, i => gavetas(i * m, 42, m, 42, 2)) + b(0, 84, W, 4, 't') +
      cubas.map(x => circ(x, 158, 36, 'f') + circ(x, 158, 32, 'e') + b(x - 21, 88, 42, 13, 'c', 6) + `<path class="p" d="M${x + 27}-88v-24h-14v4"/>`).join('') +
      b(5, 88, 7, 14, 'k', 2) + (W >= 160 ? nicho(W - 26, 120, 26, 90) + b(W - 22, 164, 18, 3) : '');
  },
  escritorio(W) {
    const g = Math.min(48, W * .32), n = Math.max(1, Math.round(W / 110)), m = W / n;
    return gavetas(0, 0, g, 71) + (W >= 180 ? gavetas(W - g, 0, g, 71) : b(W - 4, 0, 4, 71)) + b(0, 71, W, 5) +
      b(W / 2 - 23, 80, 46, 28, 'k', 2) + b(W / 2 - 29, 76, 58, 3, 't', 1) +
      vezes(n, i => nicho(i * m, 140, m, 40) + nicho(i * m, 180, m, 40) + livros(i * m + 8, 143, Math.floor(m / 9)) + (i % 2 ? circ(i * m + m * .6, 192, 9, 'e') : livros(i * m + m * .45, 183, Math.floor(m / 13)))) +
      `<path class="p" d="M14-76v-26l16-14l10 8"/>`;
  }
};

const escolha = n => $(`input[name=${n}]:checked`).value;
const metros = cm => (cm / 100).toFixed(2).replace('.', ',') + ' m';
const larg = $('#largura');
function desenhar() {
  const amb = escolha('amb'), W = +larg.value, [nome, cor, linha, mad] = ACAB[escolha('acab')];
  madeira = mad;
  const VW = Math.max(W + 70, 400), VH = VW * .8, k = VW / 400, chao = VH - 62 * k, x0 = (VW - W) / 2, meio = chao + 28 * k;
  const s = $('#planta');
  s.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  s.style.setProperty('--f', cor);
  s.style.setProperty('--l', linha);
  s.setAttribute('aria-label', `${AMB[amb][0]} com ${metros(W)} de largura em ${nome}`);
  s.innerHTML = `<defs><pattern id="veio" width="46" height="90" patternUnits="userSpaceOnUse"><path d="M5 0v90M12 0q5 45 0 90M21 0q-4 45 0 90M30 0q6 45 0 90M39 0v90" fill="none" stroke="${linha}" stroke-opacity=".28" stroke-width=".9"/></pattern></defs>
    <rect width="${VW}" height="${chao}" fill="#f1f3ec"/><rect y="${chao}" width="${VW}" height="${VH - chao}" fill="#fff"/>
    <path d="M0 ${chao}H${VW}" stroke="#2b3521" stroke-width="1.5"/>
    <g transform="translate(${x0} ${chao})">${MOVEL[amb](W)}</g>
    <path d="M${x0} ${meio - 10 * k}v${20 * k}M${x0 + W} ${meio - 10 * k}v${20 * k}M${x0} ${meio}h${W}" stroke="#2b3521" stroke-width="${2 * k}" fill="none"/>
    <rect x="${VW / 2 - 36 * k}" y="${meio - 14 * k}" width="${72 * k}" height="${28 * k}" fill="#ffd028" rx="2"/>
    <text x="${VW / 2}" y="${meio}" text-anchor="middle" dominant-baseline="central" font-size="${17 * k}">${metros(W)}</text>`;
  $('#leitura').textContent = metros(W);
  larg.setAttribute('aria-valuetext', metros(W).replace(' m', ' metros'));
  $('#nomeAcab').textContent = nome;
}
const trocarAmb = k => { $('#amb-' + k).checked = true; larg.value = AMB[k][1]; desenhar(); };
$('#form').addEventListener('change', e => e.target.name === 'amb' ? trocarAmb(e.target.value) : desenhar());
larg.addEventListener('input', desenhar);
document.querySelectorAll('[data-amb]').forEach(a => a.addEventListener('click', () => trocarAmb(a.dataset.amb)));
desenhar();

const wa = (num, txt) => `https://wa.me/${num}?text=${encodeURIComponent(txt)}`;
const previa = $('#previa');
$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const txt = `Oi! Quero um orçamento de móveis planejados.\n\nAmbiente: ${AMB[escolha('amb')][0]}\nLargura da parede: ${metros(+larg.value)}\nAcabamento: ${ACAB[escolha('acab')][0]}`;
  if (C.demo || !C.whatsappLoja) { $('#msg').textContent = txt; previa.showModal(); }
  else { contato('pedido'); location.href = wa(C.whatsappLoja, txt); }
});
$('#fechar').onclick = () => previa.close();
previa.addEventListener('click', e => { if (e.target === previa) previa.close(); });
document.querySelectorAll('[data-nyweb]').forEach(a => {
  a.href = wa(C.whatsappNyweb, 'Oi! Vi o site de exemplo da Vão Livre e quero um site assim para a minha marcenaria.');
  a.addEventListener('click', () => contato('site-' + a.dataset.nyweb));
});

/* Botão fixo no celular: some onde já existe um botão na tela */
const vis = new Set();
const obs = new IntersectionObserver(es => {
  es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target));
  $('#fixo').classList.toggle('on', !vis.size);
}, { rootMargin: '0px 0px -10% 0px' });
['.hero', '#pedido', '.final', '#seu-site', 'footer'].forEach(a => obs.observe($(a)));
}
