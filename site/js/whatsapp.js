/* WHATSAPP SEMPRE À VISTA: ícone fixo em todas as páginas e uma notificação que sai dele */
(() => {
  /* ----- Para mudar os textos e os tempos, é só aqui ----- */
  const EN = document.documentElement.lang === 'en';        // páginas da pasta /en/
  const RECADOS = EN ? {
    'index': 'Hi! Want a site like this for your business?',
    'templates': 'Like one of these? Tell me which.',
    'features': 'Want one of these on your site? Message me.',
    'pricing': 'Questions about the price? I can explain.',
    'how-it-works': 'Shall we start with a first chat?',
    'simulator': 'Like the preview? Message me and I\'ll make the real one.'
  } : {
    'index': 'Oi! Quer um site assim para o seu negócio?',
    'modelos': 'Gostou de algum modelo? Me conta qual.',
    'recursos': 'Quer algum desses no seu site? Me chama.',
    'pacotes': 'Ficou com dúvida no preço? Eu te explico.',
    'como-funciona': 'Bora começar pela primeira conversa?',
    'criacao-de-sites-rio-grande': 'Oi! Também sou de Rio Grande. Vamos conversar?',
    'simulador': 'Gostou da prévia? Me chama que eu faço a de verdade.'
  };
  const PADRAO = EN ? 'Hi! What does your business do?' : 'Oi! Me conta do seu negócio?';
  const ESPERA = 4000, NA_TELA = 12000, LEMBRETE = 25000;   // em milésimos de segundo
  const SEM_RECADO = ['contato', 'privacidade', 'contact', 'privacy'];            // Contato já abre com uma notificação igual

  const raiz = document.body, partes = location.pathname.split('/');
  const pagina = ['simulador', 'simulator'].includes(partes.at(-2)) ? partes.at(-2) : (partes.at(-1) || 'index').replace('.html', '') || 'index';
  const LINK = 'https://wa.me/5553991250329?text=' + encodeURIComponent(EN ? 'Hi, Nycolle! I found your website and I\'d like a quote.' : 'Olá, Nycolle! Vim pelo seu site e quero um orçamento.');
  const DESENHO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z"/><path fill="#0f7a3f" d="M9.3 7.6c-.3-.6-.9-.5-1.3-.1-.7.7-.9 1.7-.5 2.9.9 2.7 3.2 5 6 5.9 1.3.4 2.3.1 2.9-.7.4-.5.3-1-.2-1.3l-1.6-.9c-.4-.2-.8-.1-1 .2l-.6.7c-1.3-.6-2.4-1.7-3-3l.7-.6c.3-.3.3-.6.2-1z"/></svg>';

  // Lembra só durante a visita: quem fechou ou já chamou não é incomodado de novo
  const ler = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const guardar = k => { try { sessionStorage.setItem(k, '1'); } catch (e) {} };

  /* ----- Ícone (as páginas que não tinham ganham um) ----- */
  let fab = document.querySelector('.fab');
  if (!fab) {
    fab = Object.assign(document.createElement('a'), { className: 'fab', href: LINK, target: '_blank', rel: 'noopener', innerHTML: DESENHO });
    fab.setAttribute('aria-label', EN ? 'Chat on WhatsApp' : 'Conversar no WhatsApp');
    raiz.append(fab);
  }
  const chamou = ler('zap-chamou');
  if (!chamou) fab.insertAdjacentHTML('beforeend', '<span class="fab-um" aria-hidden="true">1</span>');

  /* ----- Notificação ----- */
  const aviso = document.createElement('div');
  aviso.className = 'recado'; aviso.hidden = true;
  aviso.innerHTML = '<a target="_blank" rel="noopener"><span class="recado-topo">WhatsApp <small>' + (EN ? 'now' : 'agora') + '</small></span><strong>' + (EN ? 'Nycolle, from Nyweb' : 'Nycolle, da Nyweb') + '</strong><span class="recado-texto"></span></a><button type="button" aria-label="' + (EN ? 'Close notification' : 'Fechar notificação') + '">×</button>';
  aviso.querySelector('a').href = fab.href;
  aviso.querySelector('.recado-texto').textContent = RECADOS[pagina] || PADRAO;
  fab.before(aviso);

  const tocar = () => { fab.classList.remove('toca'); void fab.offsetWidth; fab.classList.add('toca'); };
  const cookiesAbertos = () => raiz.classList.contains('com-cookies') && !raiz.classList.contains('na-abertura');
  // No celular a notificação cobriria a abertura: só aparece depois que a pessoa rola
  const naAbertura = () => raiz.classList.contains('na-abertura') && matchMedia('(max-width: 760px)').matches;
  const ocupado = () => naAbertura() || cookiesAbertos() || raiz.classList.contains('vendo-video') || noFim || document.hidden || document.querySelector('dialog[open]');
  let noFim = false, sair;
  const esconder = () => { clearTimeout(sair); aviso.hidden = true; };
  const contarSaida = () => { clearTimeout(sair); sair = setTimeout(esconder, NA_TELA); };
  const mostrar = () => {
    if (ler('zap-fechou') || ler('zap-chamou')) return;
    if (ocupado()) { setTimeout(mostrar, 1500); return; }    // espera a vez
    aviso.hidden = false; tocar(); guardar('zap-' + pagina); contarSaida();
  };
  if (!chamou && !ler('zap-fechou') && !ler('zap-' + pagina) && !SEM_RECADO.includes(pagina)) setTimeout(mostrar, pagina.startsWith('simula') ? 30000 : ESPERA);   // no simulador, dá tempo de montar a prévia

  // Não some enquanto a pessoa está com o mouse ou o teclado nela
  ['pointerenter', 'focusin'].forEach(e => aviso.addEventListener(e, () => clearTimeout(sair)));
  ['pointerleave', 'focusout'].forEach(e => aviso.addEventListener(e, contarSaida));
  aviso.querySelector('button').addEventListener('click', () => { guardar('zap-fechou'); esconder(); fab.focus({ preventScroll: true }); });
  [fab, aviso.querySelector('a')].forEach(a => a.addEventListener('click', () => { guardar('zap-chamou'); fab.querySelector('.fab-um')?.remove(); esconder(); }));
  // De tempos em tempos o ícone balança de novo, até a pessoa chamar
  setInterval(() => { if (fab.querySelector('.fab-um') && !document.hidden) tocar(); }, LEMBRETE);

  // No fim da página já existe uma notificação grande: o ícone fica, a pequena sai
  const fim = document.querySelector('.chao');
  if (fim) new IntersectionObserver(([e]) => { noFim = e.isIntersecting; if (noFim) esconder(); }).observe(fim);

  /* ----- Altura do ícone: sobe para não cobrir o nome da abertura, os cookies ou a barra do simulador ----- */
  const ajustar = () => {
    if (raiz.classList.contains('vendo-video')) esconder();
    const alto = s => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? r.height : 0; };
    let b = 0;
    if (cookiesAbertos()) { b = alto('.cookies') + 26; esconder(); }
    else if (raiz.classList.contains('na-abertura')) {
      const nome = document.querySelector('.nomes');
      if (nome) b = innerHeight - (nome.getBoundingClientRect().top + scrollY) + 6;
    } else if (alto('.barra-celular')) b = alto('.barra-celular') + 14;
    document.documentElement.style.setProperty('--zap-base', Math.max(0, Math.min(b, innerHeight - 160)) + 'px');
  };
  new MutationObserver(ajustar).observe(raiz, { attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', ajustar); document.fonts?.ready.then(ajustar);
  const cookies = document.querySelector('.cookies'); if (cookies) new ResizeObserver(ajustar).observe(cookies);
  ajustar(); setTimeout(ajustar, 1800);
})();
