/* =========================================================
   INDEX.JS
   JavaScript da página inicial e das páginas internas (Modelos, Sobre, Pacotes...).
   Cada parte confere se o elemento existe antes de agir: assim o mesmo arquivo
   serve para todas as páginas, e o que não está na página é simplesmente pulado.
   1. Ano do rodapé
   2. Menu ganha sombra ao rolar
   3. Vitrine: o celular que troca de site (e o título junto)
   4. Blocos que aparecem suavemente ao rolar a página
   ========================================================= */

// A pessoa pediu "reduzir movimento" no celular/computador? Então nada de animação
const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


/* ---------- 1. ANO DO RODAPÉ ----------
   Todo ano novo, o "© 2026" vira "© 2027" sozinho */
const ano = document.getElementById('ano');
if (ano) ano.textContent = new Date().getFullYear();


/* ---------- 2. MENU COM SOMBRA ----------
   Quando a página desce um pouquinho, o menu ganha a classe "rolou"
   e o CSS coloca uma sombra embaixo dele */
const menu = document.querySelector('.menu');
function conferirRolagem() {
  menu.classList.toggle('rolou', window.scrollY > 10);
}
// passive: true avisa ao navegador que não vamos travar a rolagem (fica mais leve)
window.addEventListener('scroll', conferirRolagem, { passive: true });
conferirRolagem();


/* ---------- 3. VITRINE: O CELULAR QUE TROCA DE SITE ----------
   A cada 6,5 segundos passa para o próximo site. Junto com ele trocam:
   o começo do título, a notificação do WhatsApp, a etiqueta e o link do celular.
   Os dados de cada site estão nos botões, no HTML (data-palavra, data-msg...) */
const TEMPO_POR_SITE = 6500; // em milésimos de segundo (6500 = 6,5 s)

const telas = document.querySelectorAll('.tela-site');
const botoesVitrine = document.querySelectorAll('.vitrine-botoes button');
const celular = document.querySelector('[data-celular]');
const palavra = document.querySelector('[data-palavra]');
const notificacao = document.querySelector('[data-notificacao]');
const notificacaoNome = document.querySelector('[data-notificacao-nome]');
const notificacaoTexto = document.querySelector('[data-notificacao-texto]');
const etiqueta = document.querySelector('[data-etiqueta]');

let atual = 0;
let relogio;           // guarda o "timer" da troca automática, para poder reiniciar
let timerNotificacao;

// Para uma animação de CSS começar DE NOVO, tiramos a classe, forçamos o navegador
// a "reparar" (ler offsetWidth faz isso) e colocamos a classe de volta
function reiniciarAnimacao(elemento, classe) {
  elemento.classList.remove(classe);
  void elemento.offsetWidth;
  elemento.classList.add(classe);
}

/* A palavra do título "digita": apaga a anterior letra por letra e escreve a nova,
   com um cursor piscando no fim (o cursor é desenhado no CSS: .troca-texto::after).
   "vez" funciona como uma senha: se outra troca começar no meio, a antiga para sozinha */
let vezDigitar = 0;
function escreverPalavra(nova) {
  const vez = ++vezDigitar;
  if (reduzirMovimento) { palavra.textContent = nova; return; }   // sem animação: troca direto
  palavra.classList.add('digitando');
  (function passo() {
    if (vez !== vezDigitar) return;
    const atualTexto = palavra.textContent;
    if (!nova.startsWith(atualTexto)) {                 // 1º apaga até sobrar só o que as duas têm em comum
      palavra.textContent = atualTexto.slice(0, -1);
      setTimeout(passo, 40);
    } else if (atualTexto.length < nova.length) {        // 2º escreve a nova, uma letra por vez
      palavra.textContent = nova.slice(0, atualTexto.length + 1);
      setTimeout(passo, 85);
    } else {
      palavra.classList.remove('digitando');             // terminou: o cursor volta a piscar
    }
  })();
}

function mostrarSite(numero) {
  atual = numero;
  const botao = botoesVitrine[numero];

  telas.forEach(function (tela, i) {
    if (i === numero) reiniciarAnimacao(tela, 'ativo');
    else tela.classList.remove('ativo');
  });
  botoesVitrine.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === numero)); });

  escreverPalavra(botao.dataset.palavra);

  celular.href = botao.dataset.pagina;
  celular.setAttribute('aria-label', 'Abrir o site: ' + botao.textContent.replace(/^\S+\s/, ''));
  etiqueta.textContent = botao.dataset.tipo;

  // A notificação some e "chega" de novo um pouquinho depois do site aparecer
  notificacao.classList.remove('mostrar');
  clearTimeout(timerNotificacao);
  timerNotificacao = setTimeout(function () {
    notificacaoNome.textContent = botao.dataset.nome;
    notificacaoTexto.textContent = botao.dataset.msg;
    notificacao.classList.add('mostrar');
  }, reduzirMovimento ? 0 : 900);
}

function proximo() {
  mostrarSite((atual + 1) % telas.length);  // % = "resto": depois do último, volta ao 0
}

function ligarRelogio() {
  clearInterval(relogio);
  if (!reduzirMovimento) relogio = setInterval(proximo, TEMPO_POR_SITE);
}

// Clicou num botão: mostra aquele site e recomeça a contagem
botoesVitrine.forEach(function (botao, i) {
  botao.addEventListener('click', function () {
    mostrarSite(i);
    ligarRelogio();
  });
});

// Mouse em cima do celular: pausa (a pessoa está olhando). Saiu: continua
const vitrine = document.querySelector('.vitrine');
if (vitrine && telas.length) {   // a vitrine só existe na página inicial
  vitrine.addEventListener('mouseenter', function () { clearInterval(relogio); });
  vitrine.addEventListener('mouseleave', ligarRelogio);

  mostrarSite(0);
  ligarRelogio();
}


/* ---------- 4. APARECER AO ROLAR ----------
   Os blocos começam invisíveis e um pouco mais baixos (classe "revelar" no CSS).
   O IntersectionObserver "vigia" a tela e avisa quando cada bloco entra nela:
   aí ganha a classe "visivel" e sobe suavemente */
const blocos = document.querySelectorAll(
  // (os títulos h2 não entram aqui: eles têm o efeito próprio "palavra por palavra", no item 7)
  'main > section:not(.hero):not(.faixa) > :is(.sobre, h2 + p),.trabalho, .cartao, .passos li, .diferenciais li, .tecnologias, #perguntas details, .video-grade'
);

// Na página inicial nova (body.inicio) o texto nunca começa escondido: este efeito fica só nas outras páginas
const paginaInicio = document.body.classList.contains('inicio');

if (!reduzirMovimento && !paginaInicio && 'IntersectionObserver' in window) {
  const vigia = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (entrada) {
      if (entrada.isIntersecting) {
        const alvo = entrada.target;
        alvo.classList.add('visivel');
        vigia.unobserve(alvo);   // já apareceu: não precisa vigiar mais
        // Depois de aparecer, tira o atraso da cascata, senão o efeito de passar o mouse fica lento
        setTimeout(function () { alvo.style.transitionDelay = ''; }, 1200);
      }
    });
  }, { rootMargin: '0px 0px -60px 0px' }); // só dispara quando o bloco já entrou 60px na tela

  blocos.forEach(function (bloco) {
    // Cartões lado a lado aparecem um pouquinho depois do outro (efeito "cascata")
    const irmaos = Array.from(bloco.parentElement.children);
    const posicao = irmaos.indexOf(bloco);
    if (bloco.matches('.cartao, .passos li, .diferenciais li')) {
      bloco.style.transitionDelay = (posicao * 0.08) + 's';
    }
    bloco.classList.add('revelar');
    vigia.observe(bloco);
  });
}


/* ---------- VÍDEO DE APRESENTAÇÃO ----------
   O botão grande de play começa o vídeo. Quando o vídeo toca, o botão some
   (e os controles normais do vídeo ficam para pausar, volume e tela cheia) */
const molduraVideo = document.querySelector('.video-apresentacao');
if (molduraVideo) {
  const video = molduraVideo.querySelector('video');
  molduraVideo.querySelector('.play-video').addEventListener('click', function () {
    video.play();
  });
  video.addEventListener('play', function () { molduraVideo.classList.add('tocando'); });
}



/* =========================================================
   EFEITOS "UAU"
   5. Rolagem suave (Lenis) e barrinha de progresso
   6. Luz e celular 3D que seguem o mouse no topo
   7. Títulos que aparecem palavra por palavra
   8. Cartões que inclinam e brilham
   9. Preços que contam
   10. Faixa que acelera quando você rola
   11. Cursor que muda conforme o que está embaixo
   12. Botões-ímã
   13. Confete ao clicar no WhatsApp
   Quem pediu "menos movimento" no aparelho (acessibilidade) não vê nada disso.
   ========================================================= */

// "Mouse de verdade": computador com mouse (no celular não existe passar o mouse por cima)
const temMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

// Função pequena para "ir chegando" num valor aos poucos (deixa os movimentos macios)
function aproximar(de, para, quanto) {
  return de + (para - de) * quanto;
}


/* ---------- 5. ROLAGEM SUAVE E BARRINHA DE PROGRESSO ---------- */
let rolagem = null;
let velocidade = 0;   // o quão rápido a página está sendo rolada (usado na faixa)

if (!reduzirMovimento && typeof Lenis !== 'undefined') {
  rolagem = new Lenis({ lerp: 0.09 });
  rolagem.on('scroll', function (e) { velocidade = e.velocity; });

  // Com o GSAP na página (página inicial), o Lenis anda no mesmo relógio dele
  // e avisa o ScrollTrigger a cada passo: as animações de rolagem ficam sincronizadas
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    rolagem.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (tempo) { rolagem.raf(tempo * 1000); });
    gsap.ticker.lagSmoothing(0);
  } else {
    function quadroLenis(tempo) {
      rolagem.raf(tempo);
      requestAnimationFrame(quadroLenis);
    }
    requestAnimationFrame(quadroLenis);
  }

  // Links do menu (#pacotes...): desliza até a seção, descontando a altura do menu grudado
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (evento) {
      const alvo = document.querySelector(link.getAttribute('href'));
      if (!alvo) return;
      evento.preventDefault();
      rolagem.scrollTo(alvo, { offset: -menu.offsetHeight, duration: 1.4 });
    });
  });
}

const progresso = document.querySelector('.progresso');
function atualizarProgresso() {
  if (!progresso) return;   // a barrinha só existe na página inicial
  const total = document.documentElement.scrollHeight - window.innerHeight;
  // scaleX vai de 0 (nada lido) a 1 (chegou no fim)
  progresso.style.transform = 'scaleX(' + (total > 0 ? window.scrollY / total : 0) + ')';
}
window.addEventListener('scroll', atualizarProgresso, { passive: true });
atualizarProgresso();


/* ---------- 6. LUZ E CELULAR 3D NO TOPO ----------
   Uma "lanterna" framboesa acompanha o mouse no fundo do topo,
   e o celular inclina para o lado do mouse, como se fosse de verdade */
const hero = document.querySelector('.hero');
if (hero && celular && temMouse && !reduzirMovimento) {
  hero.addEventListener('mousemove', function (e) {
    const caixa = hero.getBoundingClientRect();
    hero.style.setProperty('--luz-x', (e.clientX - caixa.left) + 'px');
    hero.style.setProperty('--luz-y', (e.clientY - caixa.top) + 'px');

    const c = celular.getBoundingClientRect();
    // de -1 a 1: onde o mouse está em relação ao meio do celular
    const x = Math.max(-1, Math.min(1, (e.clientX - (c.left + c.width / 2)) / (caixa.width / 2)));
    const y = Math.max(-1, Math.min(1, (e.clientY - (c.top + c.height / 2)) / (caixa.height / 2)));
    celular.style.setProperty('--giro-x', (-y * 12) + 'deg');
    celular.style.setProperty('--giro-y', (x * 16) + 'deg');
  });
  hero.addEventListener('mouseleave', function () {
    celular.style.setProperty('--giro-x', '0deg');
    celular.style.setProperty('--giro-y', '0deg');
  });
}


/* ---------- 7. TÍTULOS PALAVRA POR PALAVRA ----------
   Cada palavra do título vira um <span> separado. Quando o título entra na tela,
   as palavras sobem uma depois da outra, saindo de um desfoque.
   O <em> (a palavra em itálico) é mantido: a gente só quebra o texto de dentro dele */
function quebrarEmPalavras(elemento, contador) {
  Array.from(elemento.childNodes).forEach(function (no) {
    if (no.nodeType === Node.TEXT_NODE) {
      const pedacos = no.textContent.split(/(\s+)/);   // separa mantendo os espaços
      const novo = document.createDocumentFragment();
      pedacos.forEach(function (pedaco) {
        if (!pedaco) return;
        if (/^\s+$/.test(pedaco)) {
          novo.appendChild(document.createTextNode(pedaco));
        } else {
          const span = document.createElement('span');
          span.className = 'palavra';
          span.style.setProperty('--i', contador.n++);
          span.textContent = pedaco;
          novo.appendChild(span);
        }
      });
      no.replaceWith(novo);
    } else if (no.nodeType === Node.ELEMENT_NODE) {
      quebrarEmPalavras(no, contador);   // entra no <em> e faz o mesmo
    }
  });
}

if (!reduzirMovimento && !paginaInicio && 'IntersectionObserver' in window) {
  const vigiaTitulos = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (entrada) {
      if (entrada.isIntersecting) {
        entrada.target.classList.add('visivel');
        vigiaTitulos.unobserve(entrada.target);
      }
    });
  }, { rootMargin: '0px 0px -60px 0px' });

  document.querySelectorAll('main > section:not(.hero) > h2').forEach(function (titulo) {
    quebrarEmPalavras(titulo, { n: 0 });
    titulo.classList.add('titulo-palavras');
    vigiaTitulos.observe(titulo);
  });
}


/* ---------- 8. CARTÕES QUE INCLINAM E BRILHAM ----------
   O cartão gira um pouquinho em 3D para o lado do mouse,
   e uma luz (o "brilho") segue a ponta do mouse por cima dele */
if (temMouse && !reduzirMovimento) {
  // Só nas imagens (prints): os pacotes e diferenciais não são mais cartões
  document.querySelectorAll('.trabalho-print, #modelos .previa').forEach(function (cartao) {
    const brilho = document.createElement('span');
    brilho.className = 'brilho';
    brilho.setAttribute('aria-hidden', 'true');
    cartao.appendChild(brilho);

    cartao.addEventListener('mousemove', function (e) {
      const caixa = cartao.getBoundingClientRect();
      const x = (e.clientX - caixa.left) / caixa.width - 0.5;   // de -0,5 a 0,5
      const y = (e.clientY - caixa.top) / caixa.height - 0.5;
      cartao.style.setProperty('--brilho-x', (x + 0.5) * 100 + '%');
      cartao.style.setProperty('--brilho-y', (y + 0.5) * 100 + '%');
      // "rotate: eixoX eixoY eixoZ ângulo" gira em volta de uma linha inclinada:
      // é o jeito de girar para cima/baixo e para os lados ao mesmo tempo
      const ax = -y * 10;
      const ay = x * 10;
      const angulo = Math.hypot(ax, ay);
      cartao.style.rotate = angulo > 0.01 ? ax + ' ' + ay + ' 0 ' + angulo + 'deg' : '';
    });
    cartao.addEventListener('mouseleave', function () {
      cartao.style.rotate = '';
    });
  });
}


/* ---------- 9. PREÇOS QUE CONTAM ----------
   Quando o preço aparece, "R$ 599,00" conta de 0 até 599 em pouco mais de 1 segundo */
if (!reduzirMovimento && 'IntersectionObserver' in window) {
  const formato = new Intl.NumberFormat('pt-BR');

  const vigiaPrecos = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (entrada) {
      if (!entrada.isIntersecting) return;
      vigiaPrecos.unobserve(entrada.target);
      const el = entrada.target;
      const original = el.textContent;                              // ex.: "R$ 1.500"
      const numero = parseInt((original.match(/[\d.]+/) || ['0'])[0].replace(/\./g, ''), 10); // só a parte inteira: "R$ 599,00" vira 599
      const depois = original.replace(/^R\$\s*[\d.]+/, '');         // o que vem depois, ex.: "/mês"
      const inicio = performance.now();
      const duracao = 1300;

      function passo(agora) {
        const t = Math.min(1, (agora - inicio) / duracao);
        const suave = 1 - Math.pow(1 - t, 3);   // começa rápido e freia no fim
        el.textContent = 'R$ ' + formato.format(Math.round(numero * suave)) + depois;
        if (t < 1) requestAnimationFrame(passo);
        else el.textContent = original;          // no fim, garante o texto exato
      }
      requestAnimationFrame(passo);
    });
  }, { threshold: 0.6 });

  document.querySelectorAll('.preco strong').forEach(function (p) { vigiaPrecos.observe(p); });
}


/* ---------- 10. FAIXA QUE ACELERA ----------
   Quanto mais rápido você rola, mais rápido a faixa corre e mais ela "entorta".
   Quando para, ela volta ao normal devagar */
// As duas faixas (serviços e ramos). A de ramos entorta para o lado contrário: forma um "X"
const faixas = document.querySelectorAll('.faixa');
if (!reduzirMovimento && faixas.length && document.body.getAnimations) {
  let torto = 0;
  let ultimaPosicao = window.scrollY;
  const trilhos = document.querySelectorAll('.faixa-trilho');

  function quadroFaixa() {
    // Sem a Lenis, calculamos a velocidade pela diferença de posição entre um quadro e outro
    const v = rolagem ? velocidade : window.scrollY - ultimaPosicao;
    ultimaPosicao = window.scrollY;

    torto = aproximar(torto, Math.max(-3, Math.min(3, v * 0.15)), 0.1);
    faixas.forEach(function (faixa) {
      const lado = faixa.classList.contains('faixa-ramos') ? -1 : 1;
      faixa.style.setProperty('--torto', (torto * lado).toFixed(2) + 'deg');
    });
    const rapidez = 1 + Math.min(6, Math.abs(v) * 0.25);
    trilhos.forEach(function (trilho) {
      trilho.getAnimations().forEach(function (a) { a.playbackRate = aproximar(a.playbackRate, rapidez, 0.1); });
    });
    requestAnimationFrame(quadroFaixa);
  }
  requestAnimationFrame(quadroFaixa);
}


/* ---------- 11. CURSOR ESPECIAL (só no computador) ----------
   Uma bolinha e um anel seguem o mouse. Em cima de links o anel cresce;
   em cima dos prints dos sites ele vira uma bola framboesa escrito "Ver" */
if (temMouse && !reduzirMovimento) {
  const ponto = document.createElement('div');
  const anel = document.createElement('div');
  ponto.className = 'cursor-ponto';
  anel.className = 'cursor-anel';
  ponto.setAttribute('aria-hidden', 'true');
  anel.setAttribute('aria-hidden', 'true');
  document.body.append(ponto, anel);

  let mx = -100, my = -100, ax = -100, ay = -100;
  window.addEventListener('mousemove', function (e) {
    mx = e.clientX;
    my = e.clientY;
    document.body.classList.add('cursor-ligado');
  }, { passive: true });
  document.addEventListener('mouseleave', function () { document.body.classList.remove('cursor-ligado'); });

  function quadroCursor() {
    ax = aproximar(ax, mx, 0.18);   // o anel "persegue" o mouse com um pouquinho de atraso
    ay = aproximar(ay, my, 0.18);
    ponto.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
    anel.style.transform = 'translate(' + ax + 'px,' + ay + 'px)';
    requestAnimationFrame(quadroCursor);
  }
  requestAnimationFrame(quadroCursor);

  document.addEventListener('mouseover', function (e) {
    const ver = e.target.closest('.trabalho-print, .previa, .celular');
    const link = e.target.closest('a, button, summary');
    anel.classList.toggle('ver', !!ver);
    anel.classList.toggle('link', !ver && !!link);
  });
}


/* ---------- 12. BOTÕES-ÍMÃ ----------
   Quando o mouse passa por cima, o botão é "puxado" um pouquinho na direção dele */
if (temMouse && !reduzirMovimento) {
  document.querySelectorAll('.btn, .whats-flutuante').forEach(function (botao) {
    botao.addEventListener('mousemove', function (e) {
      const caixa = botao.getBoundingClientRect();
      const x = e.clientX - (caixa.left + caixa.width / 2);
      const y = e.clientY - (caixa.top + caixa.height / 2);
      botao.style.translate = (x * 0.25) + 'px ' + (y * 0.35) + 'px';
    });
    botao.addEventListener('mouseleave', function () {
      botao.style.translate = '';
    });
  });
}


/* =========================================================
   NOVIDADES (dezembro de 2026)
   A. Menu em tela cheia
   B. Botões principais: o texto sobe e entra outro
   C. Botão "Ver modelos": bolinha com seta que atravessa
   D. Botão flutuante do WhatsApp com janelinha
   Ficam ANTES do confete (13) de propósito: assim os botões de WhatsApp
   criados aqui também ganham confete, e o cookies.js (que roda depois)
   também os encontra para contar o lead.
   ========================================================= */

// O mesmo link de WhatsApp de todos os botões (lido da página, para não repetir o número aqui)
const linkWhats = document.querySelector('a[href*="wa.me"]');
const enderecoWhats = linkWhats ? linkWhats.href : 'https://wa.me/5553991250329';

// Trava e destrava a rolagem da página por baixo de uma janela aberta
function travarRolagem(travar) {
  document.documentElement.classList.toggle('travada', travar);
  if (rolagem) travar ? rolagem.stop() : rolagem.start();
}

// Prende o Tab dentro de uma janela: do último item volta para o primeiro (e vice-versa).
// Quem navega pelo teclado não "escapa" para a página escondida atrás
function prenderTab(janela, e) {
  if (e.key !== 'Tab') return;
  const itens = Array.from(janela.querySelectorAll('a[href], button')).filter(function (el) { return el.offsetParent !== null; });
  if (!itens.length) return;
  const primeiro = itens[0], ultimo = itens[itens.length - 1];
  if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
  else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
}

// Mostra/esconde com animação: tira o "hidden", espera um quadro e coloca a classe "aberto".
// Para fechar, faz o contrário e só esconde de vez quando a animação acaba
function abrirComAnimacao(el) {
  clearTimeout(el._timer);
  el.hidden = false;
  requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('aberto'); }); });
}
function fecharComAnimacao(el, tempo) {
  el.classList.remove('aberto');
  el._timer = setTimeout(function () { el.hidden = true; }, reduzirMovimento ? 0 : tempo);
}


/* ---------- A. MENU EM TELA CHEIA ----------
   O JavaScript lê os links que já estão no menu de cada página e monta, com eles,
   um menu que cobre a tela toda, com os itens grandes e numerados (01, 02...).
   Sem JavaScript, continua o menu normal de sempre. Fecha no X e na tecla Esc */
const navOriginal = menu && menu.querySelector('nav');
if (navOriginal) {
  const marca = menu.querySelector('.marca');
  const itens = [{ texto: 'Início', href: marca ? marca.getAttribute('href') : 'index.html' }]
    .concat(Array.from(navOriginal.querySelectorAll('a')).map(function (a) {
      return { texto: a.textContent, href: a.getAttribute('href'), atual: a.getAttribute('aria-current') };
    }));

  const abrir = document.createElement('button');
  abrir.type = 'button';
  abrir.className = 'menu-abrir';
  abrir.setAttribute('aria-expanded', 'false');
  abrir.setAttribute('aria-controls', 'menu-cheio');
  abrir.innerHTML = '<span class="menu-abrir-texto">Menu</span><span class="menu-risquinhos" aria-hidden="true"><i></i><i></i></span>';
  menu.appendChild(abrir);
  menu.classList.add('menu-com-botao');   // o CSS esconde os links antigos só quando o botão existe

  const cheio = document.createElement('div');
  cheio.className = 'menu-cheio';
  cheio.id = 'menu-cheio';
  cheio.hidden = true;
  cheio.setAttribute('role', 'dialog');
  cheio.setAttribute('aria-modal', 'true');
  cheio.setAttribute('aria-label', 'Menu');
  cheio.innerHTML =
    '<div class="menu-cheio-topo">' +
      '<span class="marca" aria-hidden="true">Nyweb</span>' +
      '<button type="button" class="menu-fechar" aria-label="Fechar menu"><span aria-hidden="true">×</span></button>' +
    '</div>' +
    '<nav aria-label="Menu principal"><ol class="menu-cheio-lista">' +
      itens.map(function (item, i) {
        return '<li style="--i:' + i + '"><a href="' + item.href + '"' + (item.atual ? ' aria-current="page"' : '') + '>' +
          '<span class="menu-num">' + String(i + 1).padStart(2, '0') + '</span>' +
          '<span class="menu-item-texto">' + item.texto + '</span></a></li>';
      }).join('') +
    '</ol></nav>' +
    '<div class="menu-cheio-pe">' +
      '<a class="btn btn-principal" href="' + enderecoWhats + '" target="_blank" rel="noopener">Pedir orçamento</a>' +
      '<a class="menu-insta" href="https://www.instagram.com/sounyweb/" target="_blank" rel="noopener">Instagram</a>' +
    '</div>';
  document.body.appendChild(cheio);
  const fechar = cheio.querySelector('.menu-fechar');

  function abrirMenu() {
    abrir.setAttribute('aria-expanded', 'true');
    abrirComAnimacao(cheio);
    travarRolagem(true);
    fechar.focus();
  }
  function fecharMenu() {
    abrir.setAttribute('aria-expanded', 'false');
    fecharComAnimacao(cheio, 500);
    travarRolagem(false);
    abrir.focus();   // o foco volta para o botão que abriu
  }
  abrir.addEventListener('click', abrirMenu);
  fechar.addEventListener('click', fecharMenu);
  cheio.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') fecharMenu();
    prenderTab(cheio, e);
  });
  // Clicou num link que leva para outro ponto DESTA página (ex.: #topo): fecha o menu antes
  cheio.querySelectorAll('nav a').forEach(function (a) {
    a.addEventListener('click', function () {
      if (a.getAttribute('href').charAt(0) === '#') fecharMenu();
    });
  });
}


/* ---------- B. TEXTO QUE SOBE NOS BOTÕES PRINCIPAIS ----------
   Cada botão verde ganha duas "camadas" de texto, uma em cima da outra.
   Ao passar o mouse, a primeira sobe e some, e a segunda ("Bora começar") sobe no lugar.
   A segunda tem aria-hidden: o leitor de tela continua lendo só o texto original.
   Para trocar a frase de um botão específico, é só colocar data-troca="..." nele */
document.querySelectorAll('.btn-principal').forEach(function (botao) {
  const original = botao.textContent.trim();
  const outra = botao.dataset.troca || 'Bora começar';
  botao.textContent = '';
  const rolo = document.createElement('span');
  rolo.className = 'btn-rolo';
  const a = document.createElement('span');
  const b = document.createElement('span');
  a.textContent = original;
  b.textContent = outra;
  b.setAttribute('aria-hidden', 'true');
  rolo.append(a, b);
  botao.appendChild(rolo);
});


/* ---------- C. "VER MODELOS": BOLINHA COM SETA ----------
   Os botões de contorno que levam para modelos.html ganham uma bolinha com seta.
   Ao passar o mouse, a bolinha atravessa o botão de um lado ao outro (o movimento é do CSS) */
document.querySelectorAll('.btn-secundario[href$="modelos.html"]').forEach(function (botao) {
  const texto = document.createElement('span');
  texto.className = 'btn-bola-texto';
  texto.textContent = botao.textContent.trim();
  botao.textContent = '';
  botao.classList.add('btn-bola');
  botao.innerHTML = '<span class="btn-bola-seta" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  botao.appendChild(texto);
});


/* ---------- D. BOTÃO FLUTUANTE DO WHATSAPP COM JANELINHA ----------
   1. O botão tem uma bolinha vermelha com "1", como uma mensagem não lida.
      Some no primeiro clique e não volta (o navegador lembra, até em outras páginas).
   2. O clique abre uma janelinha com o fundo desfocado, a minha foto, o meu nome
      e o botão "Iniciar conversa", que vai direto para o WhatsApp.
   3. Com a janelinha aberta, o botão flutuante vira um X.
   LEAD: abrir a janelinha NÃO conta (data-sem-lead). Quem conta é o "Iniciar conversa",
   uma vez por clique, pelo mesmo código de sempre (cookies.js).
   Sem JavaScript, o botão continua levando direto para o WhatsApp. */
const flutuante = document.querySelector('.whats-flutuante');
if (flutuante) {
  const CHAVE_VISTO = 'nyweb-zap-visto';
  let visto = false;
  try { visto = !!localStorage.getItem(CHAVE_VISTO); } catch (e) {}

  flutuante.setAttribute('data-sem-lead', '');          // abrir a janelinha não é lead
  flutuante.setAttribute('role', 'button');
  flutuante.setAttribute('aria-expanded', 'false');
  flutuante.setAttribute('aria-controls', 'zap-janela');
  flutuante.setAttribute('aria-label', 'Abrir conversa no WhatsApp');
  flutuante.removeAttribute('target');
  // O ícone do WhatsApp que já existe + um X (o CSS mostra um ou outro)
  flutuante.insertAdjacentHTML('beforeend',
    '<svg class="zap-x" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>' +
    (visto ? '' : '<span class="zap-aviso" aria-hidden="true">1</span>'));

  const janela = document.createElement('div');
  janela.className = 'zap-janela';
  janela.id = 'zap-janela';
  janela.hidden = true;
  janela.setAttribute('role', 'dialog');
  janela.setAttribute('aria-modal', 'true');
  janela.setAttribute('aria-labelledby', 'zap-nome');
  janela.innerHTML =
    '<div class="zap-fundo" data-fechar></div>' +
    '<div class="zap-cartao">' +
      '<div class="zap-topo">' +
        '<span class="zap-foto"><img src="img/nycolle-avatar.webp" alt="" width="56" height="56"></span>' +
        '<div><p class="zap-nome" id="zap-nome">Nycolle</p><p class="zap-sub">Nyweb · criação de sites</p></div>' +
      '</div>' +
      '<p class="zap-balao">Me chama no WhatsApp e eu respondo pessoalmente.</p>' +
      '<a class="btn btn-principal zap-iniciar" href="' + enderecoWhats + '" target="_blank" rel="noopener">Iniciar conversa</a>' +
    '</div>';
  document.body.appendChild(janela);
  const iniciar = janela.querySelector('.zap-iniciar');

  function abrirZap() {
    flutuante.classList.add('aberto');
    flutuante.setAttribute('aria-expanded', 'true');
    flutuante.setAttribute('aria-label', 'Fechar janela do WhatsApp');
    abrirComAnimacao(janela);
    iniciar.focus();
    // A bolinha "1" some no primeiro clique, e o navegador lembra
    const aviso = flutuante.querySelector('.zap-aviso');
    if (aviso) aviso.remove();
    try { localStorage.setItem(CHAVE_VISTO, '1'); } catch (e) {}
  }
  function fecharZap(devolverFoco) {
    flutuante.classList.remove('aberto');
    flutuante.setAttribute('aria-expanded', 'false');
    flutuante.setAttribute('aria-label', 'Abrir conversa no WhatsApp');
    fecharComAnimacao(janela, 350);
    if (devolverFoco) flutuante.focus();
  }

  flutuante.addEventListener('click', function (e) {
    e.preventDefault();   // não vai para o WhatsApp: abre (ou fecha) a janelinha
    janela.hidden || !janela.classList.contains('aberto') ? abrirZap() : fecharZap(true);
  });
  // role="button": a barra de espaço também precisa funcionar, como num botão de verdade
  flutuante.addEventListener('keydown', function (e) {
    if (e.key === ' ') { e.preventDefault(); flutuante.click(); }
  });
  janela.querySelector('[data-fechar]').addEventListener('click', function () { fecharZap(true); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !janela.hidden) fecharZap(true);
  });
  janela.addEventListener('keydown', function (e) {
    // Tab circula entre o "Iniciar conversa" e o X do botão flutuante
    if (e.key === 'Tab') { e.preventDefault(); flutuante.focus(); }
  });
  flutuante.addEventListener('keydown', function (e) {
    if (e.key === 'Tab' && !janela.hidden) { e.preventDefault(); iniciar.focus(); }
  });
  // Clicou em "Iniciar conversa": o WhatsApp abre em outra aba e a janelinha fecha sozinha
  iniciar.addEventListener('click', function () { setTimeout(function () { fecharZap(false); }, 600); });
}


/* ---------- 13. CONFETE NO WHATSAPP ----------
   Clicou em qualquer botão de WhatsApp: estoura um confete colorido de onde foi o clique.
   (O WhatsApp abre em outra aba normalmente; o confete é só a comemoração) */
if (!reduzirMovimento && document.body.animate) {
  const cores = ['#b4235a', '#ffb3cf', '#0f7a3f', '#f4c542', '#23202b'];
  const enfeites = ['💬', '✨', '💖'];

  // O botão flutuante fica de fora: ele só abre a janelinha (o confete vem no "Iniciar conversa")
  document.querySelectorAll('a[href*="wa.me"]:not(.whats-flutuante)').forEach(function (botao) {
    botao.addEventListener('click', function (e) {
      const caixa = botao.getBoundingClientRect();
      // Pelo teclado (Enter) não tem posição de clique: usa o meio do botão
      const x = e.clientX || caixa.left + caixa.width / 2;
      const y = e.clientY || caixa.top + caixa.height / 2;

      for (let i = 0; i < 34; i++) {
        const peca = document.createElement('span');
        peca.className = 'confete';
        peca.setAttribute('aria-hidden', 'true');
        if (i % 6 === 0) {
          peca.textContent = enfeites[i % enfeites.length];
          peca.classList.add('confete-emoji');
        } else {
          peca.style.background = cores[i % cores.length];
        }
        peca.style.left = x + 'px';
        peca.style.top = y + 'px';
        document.body.appendChild(peca);

        const angulo = Math.random() * Math.PI * 2;
        const distancia = 70 + Math.random() * 140;
        const dx = Math.cos(angulo) * distancia;
        const dy = Math.sin(angulo) * distancia - 60;   // -60: o confete sobe antes de cair
        const giro = (Math.random() - 0.5) * 720;

        peca.animate([
          { transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 },
          { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) rotate(' + giro + 'deg)', opacity: 1, offset: 0.6 },
          { transform: 'translate(calc(-50% + ' + dx * 1.1 + 'px), calc(-50% + ' + (dy + 120) + 'px)) rotate(' + giro * 1.5 + 'deg) scale(0.6)', opacity: 0 }
        ], { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' })
          .onfinish = function () { peca.remove(); };
      }
    });
  });
}



/* ---------- 14. O SITE QUE É CRIADO AO ROLAR ----------
   A seção .montagem é alta (5 telas). Enquanto ela passa, o "palco" fica parado na tela.
   A cada 1/5 do caminho, avança uma fase da criação do site dentro do celular:
     0 rascunho cinza → 1 cores, nome e título sendo digitados → 2 a foto
     → 3 preços e botão → 4 a mensagem do cliente chega.
   Os botões "Veja com o seu negócio" trocam o site que está sendo criado.
   Funciona igual no celular, porque depende só da rolagem (não do mouse) */

// Os sites de exemplo. Para mudar um texto, preço, cor ou foto, é só mexer aqui
const NEGOCIOS = {
  salao: {
    nome: 'Studio Aurora', sub: 'Salão de beleza · Rio Grande',
    titulo: 'Seu cabelo do jeito', destaque: 'que você sonhou',
    foto: 'img/montagem/salao.webp',
    precos: [['Corte feminino', 'R$ 60'], ['Escova', 'R$ 45'], ['Mão e pé', 'R$ 60']],
    botao: 'Agendar pelo WhatsApp',
    msg: 'Oi! Vi o site. Tem horário pra escova no sábado?',
    cores: { fundo: '#fff8f6', cor: '#a8325e', texto: '#2b2228', suave: '#7a6b73' }
  },
  padaria: {
    nome: 'Forno da Vila', sub: 'Padaria e confeitaria · Rio Grande',
    titulo: 'Pão quentinho', destaque: 'saindo do forno',
    foto: 'img/montagem/padaria.webp',
    precos: [['Pão francês (kg)', 'R$ 18'], ['Cuca de uva', 'R$ 32'], ['Bolo de festa', 'R$ 90']],
    botao: 'Fazer pedido no WhatsApp',
    msg: '10 pães e 1 cuca de uva, para buscar às 17h 🥖',
    cores: { fundo: '#f8f1e5', cor: '#9a4a1c', texto: '#33200f', suave: '#6d5643' }
  },
  oficina: {
    nome: 'Garagem Sul', sub: 'Mecânica e revisão · Rio Grande',
    titulo: 'Seu carro em', destaque: 'boas mãos',
    foto: 'img/montagem/oficina.webp',
    precos: [['Troca de óleo', 'R$ 120'], ['Alinhamento', 'R$ 80'], ['Revisão completa', 'R$ 350']],
    botao: 'Agendar revisão',
    msg: 'Oi! Dá para revisar o carro amanhã de manhã?',
    cores: { fundo: '#f4f5f7', cor: '#c0392b', texto: '#1d2026', suave: '#5c6370' }
  },
  petshop: {
    nome: 'Amigo Fiel', sub: 'Rações e pet shop · Rio Grande',
    titulo: 'Tudo para o seu', destaque: 'melhor amigo',
    foto: 'img/montagem/petshop.webp',
    precos: [['Ração 15 kg', 'R$ 189'], ['Banho e tosa', 'R$ 70'], ['Entrega no bairro', 'Grátis']],
    botao: 'Pedir pelo WhatsApp',
    msg: 'Oi! Vocês entregam ração no Cassino hoje?',
    cores: { fundo: '#fffaf0', cor: '#c2551a', texto: '#2b2118', suave: '#6b5a4a' }
  }
};

const montagem = document.querySelector('.montagem');
if (montagem) {
  const miniCelular = montagem.querySelector('.mini-celular');
  const miniTela = montagem.querySelector('.mini-tela');
  const campo = function (nome) { return montagem.querySelector('[data-campo="' + nome + '"]'); };
  const botoesNegocio = montagem.querySelectorAll('[data-negocio]');
  let negocio = NEGOCIOS.salao;
  let fase = -1;             // em que fase da criação o celular está (-1 = tela vazia)
  let digitacao = 0;         // número da digitação atual: se mudar, a anterior para

  // Coloca no celular os textos, a foto e as cores do negócio escolhido
  function preencher(n) {
    negocio = n;
    campo('nome').textContent = n.nome;
    campo('sub').textContent = n.sub;
    campo('titulo').textContent = n.titulo;
    campo('destaque').textContent = n.destaque;
    campo('foto').src = n.foto;
    n.precos.forEach(function (item, i) {
      campo('p' + i).textContent = item[0];
      campo('v' + i).textContent = item[1];
    });
    campo('botao').textContent = n.botao;
    campo('msg').textContent = n.msg;
    miniCelular.style.setProperty('--m-fundo', n.cores.fundo);
    miniCelular.style.setProperty('--m-cor', n.cores.cor);
    miniCelular.style.setProperty('--m-texto', n.cores.texto);
    miniCelular.style.setProperty('--m-suave', n.cores.suave);
  }

  // Digita o nome e o título letra por letra, com o cursor piscando
  function digitar() {
    const esta = ++digitacao;
    const partes = [
      [campo('nome'), negocio.nome],
      [campo('titulo'), negocio.titulo],
      [campo('destaque'), negocio.destaque]
    ];
    partes.forEach(function (p) { p[0].textContent = ''; });
    let parte = 0, letra = 0;
    (function proximaLetra() {
      if (esta !== digitacao) return;              // começou outra digitação: esta para
      if (parte >= partes.length) return;
      const el = partes[parte][0], texto = partes[parte][1];
      el.classList.add('digitando');
      letra++;
      el.textContent = texto.slice(0, letra);
      if (letra >= texto.length) {                 // terminou esta parte: passa para a próxima
        el.classList.remove('digitando');
        parte++;
        letra = 0;
      }
      setTimeout(proximaLetra, 38);
    })();
  }

  // Termina a digitação na hora (texto completo), por exemplo ao voltar a rolagem
  function pararDigitacao() {
    digitacao++;
    montagem.querySelectorAll('.digitando').forEach(function (el) { el.classList.remove('digitando'); });
    campo('nome').textContent = negocio.nome;
    campo('titulo').textContent = negocio.titulo;
    campo('destaque').textContent = negocio.destaque;
  }

  // Os botões "Salão / Padaria / Oficina / Pet shop"
  botoesNegocio.forEach(function (botao) {
    botao.addEventListener('click', function () {
      botoesNegocio.forEach(function (b) { b.setAttribute('aria-pressed', String(b === botao)); });
      preencher(NEGOCIOS[botao.dataset.negocio]);
      reiniciarAnimacao(miniTela, 'trocando');
      if (fase >= 1 && !reduzirMovimento) digitar();
    });
  });

  if (!reduzirMovimento) {
    montagem.classList.add('montagem-ativa');   // só com esta classe o CSS esconde os blocos e gruda o palco

    const etapas = montagem.querySelectorAll('[data-etapa]');
    const barra = montagem.querySelector('.montagem-barra i');
    const TOTAL = etapas.length;
    let pedido = false;
    let mouseX = 0, mouseY = 0;   // de -1 a 1: onde está o mouse em relação ao meio do celular
    let progressoAtual = 0;

    // O celular começa virado de lado e vai ficando de frente conforme a criação avança.
    // O mouse (no computador) inclina mais um pouquinho
    function girarCelular() {
      const resta = 1 - Math.min(1, progressoAtual / 0.55);   // 1 no começo, 0 a partir de 55%
      miniCelular.style.setProperty('--giro-y', (-24 * resta + mouseX * 10) + 'deg');
      miniCelular.style.setProperty('--giro-x', (8 * resta - mouseY * 8) + 'deg');
      miniCelular.style.setProperty('--giro-z', (-3 * resta) + 'deg');
    }

    function mudarFase(nova) {
      if (nova === fase) return;
      const anterior = fase;
      fase = nova;
      // Classes somadas: na fase 2 a tela tem "f0 f1 f2"
      for (let f = 0; f <= 4; f++) miniTela.classList.toggle('f' + f, f <= fase);
      if (fase >= 1 && anterior < 1) digitar();        // chegou nas cores: digita o nome e o título
      else if (fase < 1) pararDigitacao();
    }

    function medirMontagem() {
      pedido = false;
      const caixa = montagem.getBoundingClientRect();
      const caminho = caixa.height - window.innerHeight;          // quanto dá para rolar dentro da seção
      const andou = Math.min(Math.max(-caixa.top, 0), caminho);   // quanto já rolou (entre 0 e o caminho)
      const progresso = caminho > 0 ? andou / caminho : 1;        // de 0 a 1
      progressoAtual = progresso;

      barra.style.transform = 'scaleX(' + progresso + ')';
      girarCelular();

      // Enquanto a seção ainda está chegando na tela, o celular fica em branco (fase -1);
      // a primeira fase começa quando o palco encosta no topo; a última, um pouco antes do fim
      const etapa = Math.min(TOTAL - 1, Math.floor(progresso * TOTAL * 1.05));
      mudarFase(caixa.top > window.innerHeight * 0.25 ? -1 : etapa);

      etapas.forEach(function (el) {
        const n = Number(el.dataset.etapa);
        el.classList.toggle('ativa', n === etapa);
        el.classList.toggle('feita', n < etapa);
      });
      montagem.dataset.etapa = fase;   // o CSS usa isso para, no fim, mostrar a mensagem e "vibrar" o celular
    }

    // requestAnimationFrame: mede no máximo uma vez por quadro, mesmo rolando rápido
    function pedirMedida() {
      if (!pedido) {
        pedido = true;
        requestAnimationFrame(medirMontagem);
      }
    }
    window.addEventListener('scroll', pedirMedida, { passive: true });
    window.addEventListener('resize', pedirMedida);

    if (temMouse) {
      const cena = montagem.querySelector('.montagem-palco');
      cena.addEventListener('mousemove', function (e) {
        const c = miniCelular.getBoundingClientRect();
        mouseX = Math.max(-1, Math.min(1, (e.clientX - (c.left + c.width / 2)) / (window.innerWidth / 2)));
        mouseY = Math.max(-1, Math.min(1, (e.clientY - (c.top + c.height / 2)) / (window.innerHeight / 2)));
        girarCelular();
      });
      cena.addEventListener('mouseleave', function () {
        mouseX = 0;
        mouseY = 0;
        girarCelular();
      });
    }

    medirMontagem();
  }
}


/* ---------- 15. ABERTURA CINEMATOGRÁFICA: O VÍDEO QUE ANDA COM A ROLAGEM ----------
   O vídeo foi cortado em 144 fotos (pasta img/abertura). Conforme a pessoa rola,
   medimos quanto da seção .cine já passou (de 0 a 1) e desenhamos no <canvas>
   a foto correspondente. Rolou para cima? O vídeo volta.
   No celular usamos as fotos da pasta "mobile", menores e mais leves */
const cine = document.querySelector('.cine');
if (cine && !reduzirMovimento) {
  const canvas = cine.querySelector('.cine-canvas');
  const pincel = canvas.getContext('2d');
  const TOTAL_QUADROS = 144;
  const pasta = window.matchMedia('(max-width: 760px)').matches ? 'mobile' : 'desktop';
  // Quadro 7 -> "img/abertura/desktop/f_0007.webp" (padStart completa com zeros na frente)
  const endereco = function (i) {
    return 'img/abertura/' + pasta + '/f_' + String(i + 1).padStart(4, '0') + '.webp';
  };
  const quadros = new Array(TOTAL_QUADROS);
  const momentos = cine.querySelectorAll('.momento');
  let alvoQuadro = 0;      // o quadro que a rolagem pede
  let quadroAtual = 0;     // o quadro que está sendo mostrado (vai "chegando" no alvo, fica macio)
  let desenhado = -1;      // o último quadro desenhado (para não redesenhar o mesmo)

  cine.classList.add('cine-ativa');

  function carregar(i) {
    if (quadros[i]) return;
    const img = new Image();
    img.decoding = 'async';
    img.src = endereco(i);
    img.onload = function () {
      if (desenhado === -1) desenhar(Math.round(quadroAtual), true);
    };
    quadros[i] = img;
  }

  // Carrega em "passadas": 1 a cada 8 fotos, depois 1 a cada 4, a cada 2 e o resto.
  // Assim o filme inteiro fica "rascunhado" logo, mesmo se a pessoa rolar rápido
  const fila = [];
  [8, 4, 2, 1].forEach(function (passo) {
    for (let i = 0; i < TOTAL_QUADROS; i += passo) if (!fila.includes(i)) fila.push(i);
  });
  let posFila = 0;
  // Para não gastar a internet de quem nem rolou: depois que a página carrega,
  // baixa só o "rascunho" (1 a cada 8). O resto vem quando a pessoa começa a rolar
  let limite = Math.ceil(TOTAL_QUADROS / 8);
  let loteLigado = false;
  function lote() {
    for (let n = 0; n < 6 && posFila < limite; n++) carregar(fila[posFila++]);
    loteLigado = posFila < limite;
    if (loteLigado) setTimeout(lote, 40);
  }
  function carregarTudo() {
    limite = fila.length;
    if (!loteLigado) lote();
  }
  if (document.readyState === 'complete') lote();
  else window.addEventListener('load', function () { if (!loteLigado) lote(); });
  ['scroll', 'wheel', 'touchstart', 'keydown'].forEach(function (gesto) {
    window.addEventListener(gesto, carregarTudo, { once: true, passive: true });
  });

  function pronto(i) {
    return quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
  }
  // Se a foto pedida ainda não chegou, usa a mais próxima que já chegou
  function maisProximo(i) {
    for (let d = 0; d < TOTAL_QUADROS; d++) {
      if (i - d >= 0 && pronto(i - d)) return i - d;
      if (i + d < TOTAL_QUADROS && pronto(i + d)) return i + d;
    }
    return -1;
  }

  function desenhar(i, forcar) {
    const j = maisProximo(i);
    if (j < 0 || (j === desenhado && !forcar)) return;
    const img = quadros[j];
    const cw = canvas.width, ch = canvas.height;
    // "cover": aumenta a foto até cobrir o canvas inteiro e centraliza (corta o que sobra)
    const escala = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * escala, h = img.naturalHeight * escala;
    // Na vertical, corta mais embaixo que em cima (0.35 em vez de 0.5):
    // o texto já cobre a parte de baixo, e assim o topo do celular aparece inteiro
    pincel.drawImage(img, (cw - w) / 2, (ch - h) * 0.35, w, h);
    // Primeira foto desenhada: o canvas aparece por cima da capa
    if (desenhado === -1) cine.classList.add('pronto');
    desenhado = j;
  }

  // O canvas tem o tamanho da tela (vezes a densidade da tela, para ficar nítido)
  function ajustarCanvas() {
    document.documentElement.style.setProperty('--altura-menu', menu.offsetHeight + 'px');
    const densidade = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * densidade);
    canvas.height = Math.round(canvas.clientHeight * densidade);
    desenhar(Math.round(quadroAtual), true);
  }

  function progressoCine() {
    // O palco gruda logo abaixo do menu: por isso descontamos a altura dele
    const alturaMenu = menu.offsetHeight;
    const caixa = cine.getBoundingClientRect();
    const caminho = cine.offsetHeight - (window.innerHeight - alturaMenu);
    return Math.min(1, Math.max(0, (alturaMenu - caixa.top) / (caminho || 1)));
  }

  function quadroCine() {
    const p = progressoCine();
    alvoQuadro = p * (TOTAL_QUADROS - 1);
    quadroAtual = aproximar(quadroAtual, alvoQuadro, 0.18);
    if (Math.abs(alvoQuadro - quadroAtual) < 0.05) quadroAtual = alvoQuadro;
    desenhar(Math.round(quadroAtual));

    // Acende o texto do trecho atual (data-de / data-ate, de 0 a 1)
    const andou = quadroAtual / (TOTAL_QUADROS - 1);
    momentos.forEach(function (m) {
      const de = parseFloat(m.dataset.de), ate = parseFloat(m.dataset.ate);
      m.classList.toggle('ativo', andou >= de && (andou < ate || ate >= 1));
    });
    cine.classList.toggle('andou', p > 0.02);
    requestAnimationFrame(quadroCine);
  }

  window.addEventListener('resize', ajustarCanvas);
  ajustarCanvas();
  requestAnimationFrame(quadroCine);
}
