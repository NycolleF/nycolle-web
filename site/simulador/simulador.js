/* =========================================================
   SIMULADOR.JS: a lógica do simulador
   ---------------------------------------------------------
   Ideia geral, em 4 partes:
     1. ESTADO: um objeto guarda tudo o que a pessoa escolheu.
     2. MONTAR: cria o site de exemplo dentro da "tela", com os dados do ramos.js.
     3. ATUALIZAR: quando a pessoa digita ou clica, muda só o que precisa
        (texto, cores, imagens), sem refazer tudo.
     4. WHATSAPP: monta a mensagem pronta no botão "Quero esse site".

   SEGURANÇA: tudo o que a pessoa digita entra na página com textContent,
   que trata o conteúdo como texto puro. Nunca usamos innerHTML com isso,
   porque innerHTML interpreta código e abriria espaço para ataques (XSS).
   ========================================================= */

// As chaves { } criam um "bloco": as variáveis daqui não vazam para o resto do site
{
  const WHATS = '5553991250329';
  const RAMOS = window.RAMOS;
  // A mesma lógica serve a versão em inglês (/en/simulator/, lang="en")
  const EN = document.documentElement.lang === 'en';
  const t = (pt, en) => EN ? en : pt;

  // Atalho para achar um elemento na página: $('#tela') em vez de document.querySelector('#tela')
  const $ = (seletor, raiz = document) => raiz.querySelector(seletor);

  // A pessoa pediu ao aparelho para "reduzir movimento"? (configuração de acessibilidade)
  const pedeMenosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Tamanho "de verdade" de cada tela, em pixels. A moldura depois é encolhida para caber.
  const TAMANHOS = {
    celular: { largura: 390, altura: 800 },
    computador: { largura: 1280, altura: 800 }
  };

  // Elementos da página que vamos usar várias vezes
  const campoNome = $('#f-nome');
  const campoCidade = $('#f-cidade');
  const cor1 = $('#f-cor1');
  const cor2 = $('#f-cor2');
  const tela = $('#tela');
  const aparelho = $('#aparelho');
  const encaixe = $('#encaixe');
  const palco = $('#palco');
  const botoesQuero = [$('#btn-quero'), $('#btn-quero-barra')];

  /* =========================================================
     1. ESTADO: tudo o que a pessoa escolheu fica aqui
     ========================================================= */
  const primeiroRamo = Object.keys(RAMOS)[0];
  const estado = {
    nome: '',
    cidade: '',
    whats: '',              // opcionais: aparecem no contato da prévia
    insta: '',
    ramo: primeiroRamo,
    paleta: 0,              // número da combinação pronta, ou 'propria'
    principal: RAMOS[primeiroRamo].paletas[0].principal,
    destaque: RAMOS[primeiroRamo].paletas[0].destaque,
    logo: null,             // endereço temporário da imagem (blob:...), só existe neste navegador
    foto: null,
    modo: 'celular'
  };

  /* =========================================================
     FERRAMENTAS PEQUENAS
     ========================================================= */

  // el() cria um elemento HTML de forma segura.
  // Exemplo: el('p', { classe: 'frase', texto: 'Olá' }) cria <p class="frase">Olá</p>
  // O texto entra sempre por textContent (seguro).
  function el(tag, opcoes = {}, filhos = []) {
    const no = document.createElement(tag);
    if (opcoes.classe) no.className = opcoes.classe;
    if (opcoes.texto != null) no.textContent = opcoes.texto;
    // "modelo" guarda um texto com {nome} e {cidade}, que é preenchido depois
    if (opcoes.modelo) no.dataset.modelo = opcoes.modelo;
    if (opcoes.attrs) {
      for (const [nome, valor] of Object.entries(opcoes.attrs)) no.setAttribute(nome, valor);
    }
    for (const filho of [].concat(filhos)) if (filho) no.append(filho);
    return no;
  }

  // Nome e cidade que aparecem na prévia (se a pessoa ainda não digitou, um texto de exemplo)
  const nomeMostrado = () => estado.nome.trim() || t('Sua Empresa', 'Your Business');
  const cidadeMostrada = () => estado.cidade.trim() || t('Sua Cidade', 'Your City');

  // WhatsApp: guarda só os números e mostra no formato (53) 99999-9999
  function formatarTelefone(texto) {
    // Em inglês o número pode ser de qualquer país: só tira o que não é de telefone
    if (EN) return texto.replace(/[^\d+() -]/g, '').slice(0, 20);
    const d = texto.replace(/\D/g, '').slice(0, 11);
    if (d.length <= 2) return d;
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }
  // Instagram: tira o @, espaços e símbolos que não existem em nomes de usuário
  const limparInstagram = texto => texto.replace(/[^A-Za-z0-9._]/g, '').slice(0, 30);

  const whatsMostrado = () => formatarTelefone(estado.whats) || t('Seu número aqui', 'Your number here');
  const instaMostrado = () => '@' + (limparInstagram(estado.insta) || paraEndereco(nomeMostrado()));

  // Troca {nome}, {cidade}, {whats} e {insta} pelos valores.
  // O resultado vai para textContent, então é seguro.
  const preencher = modelo => modelo
    .replaceAll('{nome}', nomeMostrado())
    .replaceAll('{cidade}', cidadeMostrada())
    .replaceAll('{whats}', whatsMostrado())
    .replaceAll('{insta}', instaMostrado());

  // Iniciais para o "monograma" (quando não há logo): "Atelier Carvalho" vira "AC"
  function iniciais(texto) {
    const palavras = texto.trim().split(/\s+/).filter(p => p.length > 2 || texto.trim().split(/\s+/).length === 1);
    return (palavras.slice(0, 2).map(p => p[0]).join('') || texto[0] || 'S').toUpperCase();
  }

  // "Atelier Carvalho" vira "ateliercarvalho" (para o endereço falso www....com.br)
  function paraEndereco(texto) {
    return texto
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // tira acentos
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')                         // tira espaços e símbolos
      .slice(0, 30) || t('suaempresa', 'yourbusiness');
  }

  /* ---------- Cores e contraste ----------
     Para o texto ficar sempre legível, calculamos se ele deve ser claro ou escuro
     em cima de cada cor. A conta é a mesma usada pelas regras de acessibilidade (WCAG). */
  function hexParaRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbParaHex(rgb) {
    return '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  }
  function luminancia(hex) {
    const [r, g, b] = hexParaRgb(hex).map(v => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contraste(a, b) {
    const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
    return (claro + 0.05) / (escuro + 0.05);
  }
  // Mistura duas cores: t = 0 fica igual à primeira, t = 1 vira a segunda
  function misturar(hexA, hexB, t) {
    const a = hexParaRgb(hexA), b = hexParaRgb(hexB);
    return rgbParaHex(a.map((v, i) => v + (b[i] - v) * t));
  }
  const CLARO = '#ffffff';
  const ESCURO = '#16120f';
  const FUNDO_SITE = '#f6f2ec';
  // Qual cor de texto (clara ou escura) lê melhor em cima de "fundo"?
  const textoSobre = fundo => contraste(fundo, CLARO) >= contraste(fundo, ESCURO) ? CLARO : ESCURO;
  // Escurece a cor aos poucos até ela ficar legível em cima do fundo claro do site
  function legivelNoClaro(hex, minimo) {
    let cor = hex;
    for (let t = 0.1; contraste(cor, FUNDO_SITE) < minimo && t <= 1; t += 0.1) cor = misturar(hex, ESCURO, t);
    return cor;
  }

  /* =========================================================
     2. MONTAR O SITE DE EXEMPLO
     Cria todas as partes do site com el(). Só roda no começo
     e quando a pessoa troca de ramo.
     ========================================================= */
  const ICONE_WHATS = 'M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.04 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.43 9.43 0 0 1-1.45-5.03c0-5.2 4.24-9.44 9.45-9.44 2.52 0 4.9.99 6.68 2.77a9.38 9.38 0 0 1 2.76 6.68c0 5.21-4.24 9.44-9.45 9.44zm8.04-17.48A11.3 11.3 0 0 0 12.04.7C5.77.7.67 5.8.67 12.07c0 2 .52 3.96 1.52 5.68L.57 23.7l6.08-1.6a11.3 11.3 0 0 0 5.39 1.37h.01c6.27 0 11.37-5.1 11.37-11.37 0-3.04-1.18-5.9-3.33-8.05z';

  // SVG precisa de createElementNS (é outro "idioma" dentro do HTML)
  function iconeWhats() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('fill', 'currentColor');
    path.setAttribute('d', ICONE_WHATS);
    svg.append(path);
    return svg;
  }

  // A marca da empresa: logo enviada OU monograma com as iniciais, mais o nome
  function marca() {
    return el('span', { classe: 's-marca' }, [
      el('span', { classe: 's-logo-chip' }, el('img', { classe: 's-logo', attrs: { alt: '', hidden: '' } })),
      el('span', { classe: 's-monograma', attrs: { 'aria-hidden': 'true' } }),
      el('span', { classe: 's-marca-nome', modelo: '{nome}' })
    ]);
  }

  // Números com dois dígitos: 1 vira "01" (usado nos cartões e nos passos)
  const doisDigitos = n => String(n).padStart(2, '0');

  function montarSite() {
    const r = RAMOS[estado.ramo];
    // Atraso das animações em sequência: o 1º item entra, depois o 2º, e assim por diante
    const atraso = (i, passo = 90) => ({ style: `--atraso:${i * passo}ms` });

    // ----- Topo (menu) -----
    const topo = el('header', { classe: 's-topo' }, [
      marca(),
      el('nav', { classe: 's-nav', attrs: { 'aria-label': t('Menu do site de exemplo', 'Sample website menu') } },
        r.menu.map(item => el('span', { texto: item }))),
      el('span', { classe: 's-btn-topo', texto: r.abertura.botaoTopo }),
      el('span', { classe: 's-hamburguer', attrs: { 'aria-hidden': 'true' } }, [el('i'), el('i')])
    ]);

    // ----- Abertura -----
    const fotoAbertura = el('img', {
      classe: 's-abertura-img',
      attrs: { src: r.abertura.foto, alt: r.abertura.alt, width: '1500', height: '1000', fetchpriority: 'high' }
    });
    const abertura = el('section', { classe: 's-abertura' }, [
      el('div', { classe: 's-abertura-foto' }, fotoAbertura),
      el('div', { classe: 's-veu', attrs: { 'aria-hidden': 'true' } }),
      el('div', { classe: 's-abertura-conteudo' }, [
        el('p', { classe: 's-chamada entra', modelo: r.abertura.chamada }),
        el('h2', { classe: 's-titulo entra', modelo: '{nome}' }),
        el('p', { classe: 's-frase entra', texto: r.abertura.frase }),
        el('div', { classe: 's-acoes entra' }, [
          el('span', { classe: 's-btn s-btn-destaque', texto: r.abertura.botao }),
          el('span', { classe: 's-btn s-btn-linha', texto: r.abertura.botao2 })
        ])
      ]),
      el('span', { classe: 's-rolar', attrs: { 'aria-hidden': 'true' } }, [el('span', { texto: t('Role', 'Scroll') }), el('i')])
    ]);

    // ----- Faixa que corre (os itens aparecem 2 vezes para o "loop" não ter emenda) -----
    const itensFaixa = [...r.faixa, ...r.faixa].map((t, i) =>
      el('span', { texto: t, attrs: i >= r.faixa.length ? { 'aria-hidden': 'true' } : {} }));
    const faixa = el('div', { classe: 's-faixa' }, el('div', { classe: 's-faixa-trilho' }, itensFaixa));

    // ----- Sobre + diferenciais -----
    const sobre = el('section', { classe: 's-sobre' }, [
      el('p', { classe: 's-rotulo rv', texto: t('Sobre nós', 'About us') }),
      el('p', { classe: 's-sobre-texto rv', modelo: r.sobre }),
      el('ul', { classe: 's-difs' }, r.diferenciais.map((d, i) =>
        el('li', { classe: 'rv', attrs: atraso(i) }, [
          el('span', { classe: 's-dif-num', texto: doisDigitos(i + 1) }),
          el('h3', { texto: d.titulo }),
          el('p', { texto: d.texto })
        ])))
    ]);

    // ----- Serviços -----
    const servicos = el('section', { classe: 's-servicos' }, [
      el('div', { classe: 's-cabeca' }, [
        el('p', { classe: 's-rotulo rv', texto: r.servicosRotulo }),
        el('h3', { classe: 's-h rv', modelo: r.servicosTitulo })
      ]),
      el('div', { classe: 's-cards' }, r.servicos.map((s, i) =>
        el('article', { classe: 's-card rv', attrs: atraso(i) }, [
          el('div', { classe: 's-card-foto' }, el('img', { attrs: { src: s.foto, alt: s.alt, loading: 'lazy', width: '900', height: '1100' } })),
          el('span', { classe: 's-card-num', texto: doisDigitos(i + 1) }),
          el('h4', { texto: s.titulo }),
          el('p', { texto: s.texto })
        ])))
    ]);

    // ----- Como funciona (passos) -----
    const passos = el('section', { classe: 's-passos' }, [
      el('div', { classe: 's-cabeca' }, [
        el('p', { classe: 's-rotulo rv', texto: t('Como funciona', 'How it works') }),
        el('h3', { classe: 's-h rv', modelo: r.passosTitulo })
      ]),
      el('ol', { classe: 's-linha' }, r.passos.map((p, i) =>
        el('li', { classe: 'rv', attrs: atraso(i, 110) }, [
          el('span', { classe: 's-passo-num', texto: doisDigitos(i + 1) }),
          el('h4', { texto: p.titulo }),
          el('p', { texto: p.texto })
        ])))
    ]);

    // ----- Galeria -----
    const galeria = el('section', { classe: 's-galeria' }, [
      el('div', { classe: 's-cabeca' }, [
        el('p', { classe: 's-rotulo rv', texto: r.galeriaRotulo }),
        el('h3', { classe: 's-h rv', modelo: r.galeriaTitulo })
      ]),
      el('div', { classe: 's-mosaico' }, r.galeria.map((g, i) =>
        el('figure', { classe: 'rv rv-cortina', attrs: atraso(i, 80) }, [
          el('img', { attrs: { src: g.foto, alt: g.alt, loading: 'lazy', width: '1000', height: '668' } }),
          el('figcaption', { texto: g.legenda })
        ])))
    ]);

    // ----- Depoimento (sempre com o selo de exemplo) -----
    const d = r.depoimento;
    const depoimento = el('section', { classe: 's-depo' }, [
      el('span', { classe: 's-selo rv', texto: d.selo }),
      el('blockquote', { classe: 'rv' }, el('p', { modelo: d.texto })),
      el('p', { classe: 's-depo-autor rv' }, [
        el('strong', { modelo: d.autor }), el('span', { modelo: ' · ' + d.detalhe })
      ]),
      el('p', { classe: 's-depo-nota rv', texto: d.nota })
    ]);

    // ----- Perguntas frequentes -----
    // <details> e <summary> são do próprio HTML: abrem e fecham sem precisar de JavaScript
    const perguntas = el('section', { classe: 's-faq' }, [
      el('div', { classe: 's-cabeca' }, [
        el('p', { classe: 's-rotulo rv', texto: t('Dúvidas', 'Questions') }),
        el('h3', { classe: 's-h rv', texto: t('Perguntas frequentes', 'Frequently asked questions') })
      ]),
      el('div', { classe: 's-faq-lista' }, r.perguntas.map((q, i) => {
        const item = el('details', { classe: 'rv', attrs: atraso(i, 70) }, [
          el('summary', {}, [el('span', { modelo: q.p }), el('i', { attrs: { 'aria-hidden': 'true' } })]),
          el('p', { modelo: q.r })
        ]);
        if (i === 0) item.open = true; // a primeira já começa aberta, para mostrar que abre
        return item;
      }))
    ]);

    // ----- Onde estamos + horários -----
    // O "mapa" é um desenho feito só com CSS (sem serviço de mapa, sem custo)
    const local = el('section', { classe: 's-local' }, [
      el('div', { classe: 's-mapa rv', attrs: { 'aria-hidden': 'true' } }, [
        el('span', { classe: 's-mapa-rua s-rua-1' }), el('span', { classe: 's-mapa-rua s-rua-2' }),
        el('span', { classe: 's-mapa-rua s-rua-3' }), el('span', { classe: 's-mapa-quadra' }),
        el('span', { classe: 's-pino' }, el('span', { classe: 's-pino-nome', modelo: '{nome}' }))
      ]),
      el('div', { classe: 's-local-info' }, [
        el('p', { classe: 's-rotulo rv', texto: t('Onde estamos', 'Where we are') }),
        el('h3', { classe: 's-h rv', modelo: '{cidade}' }),
        el('ul', { classe: 's-horarios rv' }, r.horarios.map(([dia, hora]) =>
          el('li', {}, [el('span', { texto: dia }), el('strong', { texto: hora })])))
      ])
    ]);

    // ----- Contato -----
    const contato = el('section', { classe: 's-contato' }, [
      el('h3', { classe: 's-h rv', texto: r.contato.titulo }),
      el('p', { classe: 'rv', texto: r.contato.texto }),
      el('span', { classe: 's-btn s-btn-destaque s-btn-grande rv' }, [iconeWhats(), r.contato.botao]),
      el('ul', { classe: 's-contato-info rv' }, [
        el('li', {}, [el('span', { texto: t('Atendimento', 'Service area') }), el('strong', { modelo: t('{cidade} e região', '{cidade} and nearby') })]),
        el('li', {}, [el('span', { texto: 'WhatsApp' }), el('strong', { modelo: '{whats}' })]),
        el('li', {}, [el('span', { texto: 'Instagram' }), el('strong', { modelo: '{insta}' })])
      ])
    ]);

    // ----- Rodapé -----
    const rodape = el('footer', { classe: 's-rodape' }, [
      marca(),
      el('p', { modelo: '© ' + new Date().getFullYear() + ' {nome} · {cidade}' }),
      el('p', { classe: 's-feito', texto: t('Site feito pela Nyweb', 'Website by Nyweb') })
    ]);

    // Botão do WhatsApp que fica "grudado" no canto da tela da prévia
    const flutuante = el('div', { classe: 's-flutuante', attrs: { 'aria-hidden': 'true' } },
      el('span', { classe: 's-whats' }, iconeWhats()));

    // Junta tudo e coloca dentro da tela (replaceChildren apaga o site antigo antes).
    // data-estilo muda a letra dos títulos conforme o ramo (serifa ou grotesca).
    const site = el('div', { classe: 's', attrs: { 'data-estilo': r.estilo } },
      [topo, abertura, faixa, sobre, servicos, passos, galeria, depoimento, perguntas, local, contato, rodape, flutuante]);
    tela.replaceChildren(site);
    tela.scrollTop = 0;

    atualizarTextos();
    atualizarImagens();
    observarAnimacoes();
    // Um instante depois, liga as animações de entrada da abertura
    requestAnimationFrame(() => requestAnimationFrame(() => site.classList.add('pronto')));
  }

  /* =========================================================
     3. ATUALIZAR (roda a cada letra digitada ou clique)
     ========================================================= */
  function atualizarTextos() {
    const nome = nomeMostrado();
    // Todo elemento com data-modelo recebe o texto preenchido (sempre por textContent)
    tela.querySelectorAll('[data-modelo]').forEach(no => {
      no.textContent = preencher(no.dataset.modelo);
    });
    tela.querySelectorAll('.s-monograma').forEach(no => { no.textContent = iniciais(nome); });

    // Tamanho do título: quanto maior a palavra mais comprida, menor a letra (para não estourar)
    const maiorPalavra = Math.max(4, ...nome.split(/\s+/).map(p => p.length));
    tela.style.setProperty('--maior-palavra', maiorPalavra);

    $('#endereco').textContent = `www.${paraEndereco(nome)}${t('.com.br', '.com')}`;
    atualizarWhatsApp();
  }

  function aplicarCores() {
    const { principal, destaque } = estado;
    // Variáveis CSS: o simulador.css usa var(--p), var(--d) etc. para pintar a prévia.
    // Mudar a variável aqui repinta o site inteiro de uma vez.
    const s = tela.style;
    s.setProperty('--p', principal);
    s.setProperty('--d', destaque);
    s.setProperty('--sobre-p', textoSobre(principal));
    s.setProperty('--sobre-d', textoSobre(destaque));
    s.setProperty('--p-texto', legivelNoClaro(principal, 7));
    s.setProperty('--d-texto', legivelNoClaro(destaque, 4.5));
    atualizarWhatsApp();
  }

  function atualizarImagens() {
    // Logo: se a pessoa enviou, mostra a imagem e esconde o monograma
    tela.querySelectorAll('.s-marca').forEach(m => {
      const img = $('.s-logo', m);
      if (estado.logo) { img.src = estado.logo; img.hidden = false; }
      else { img.removeAttribute('src'); img.hidden = true; }
      m.classList.toggle('com-logo', !!estado.logo);
    });
    // Foto: troca a foto da abertura
    const r = RAMOS[estado.ramo];
    const foto = $('.s-abertura-img', tela);
    if (foto) {
      foto.src = estado.foto || r.abertura.foto;
      foto.alt = estado.foto ? t('Foto enviada por você', 'Photo you uploaded') : r.abertura.alt;
    }
  }

  /* ---------- Animações ao rolar ----------
     IntersectionObserver avisa quando um elemento entra na área visível.
     Aqui a "área visível" é a tela da prévia (root: tela), não a página. */
  let observador = null;
  function observarAnimacoes() {
    const itens = tela.querySelectorAll('.rv');
    if (observador) observador.disconnect();
    // Movimento reduzido (ou navegador antigo): mostra tudo direto, sem animar
    if (pedeMenosMovimento.matches || !('IntersectionObserver' in window)) {
      itens.forEach(i => i.classList.add('visivel'));
      return;
    }
    observador = new IntersectionObserver(entradas => {
      entradas.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('visivel');
          observador.unobserve(e.target); // anima uma vez só
        }
      });
    }, { root: tela, threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    itens.forEach(i => observador.observe(i));
  }

  // Ao rolar dentro da prévia: o menu ganha fundo e a foto da abertura anda mais devagar (efeito "parallax")
  let agendado = false;
  tela.addEventListener('scroll', () => {
    if (agendado) return;
    agendado = true;
    // requestAnimationFrame: espera o próximo quadro da tela, para não pesar
    requestAnimationFrame(() => {
      agendado = false;
      const y = tela.scrollTop;
      const site = $('.s', tela);
      if (!site) return;
      site.classList.toggle('rolou', y > 40);
      if (!pedeMenosMovimento.matches) {
        const foto = $('.s-abertura-foto', tela);
        if (foto && y < 1000) foto.style.transform = `translateY(${y * 0.35}px)`;
      }
    });
  }, { passive: true });

  /* ---------- Celular x computador ---------- */
  function ajustarEscala() {
    const t = TAMANHOS[estado.modo];
    const layoutComputador = window.matchMedia('(min-width: 1000px)').matches;
    let altura = t.altura;
    // Num celular de verdade, a moldura de celular "encolhe" na altura para caber inteira
    // na tela (descontando a barra de botões e o topo da prévia), sem ficar com letra miúda.
    if (!layoutComputador && estado.modo === 'celular') {
      const escalaPrevista = Math.min(1, palco.clientWidth / (t.largura + 24));
      altura = Math.round(Math.min(t.altura, Math.max(560, (window.innerHeight - 200) / escalaPrevista - 24)));
    }
    tela.style.width = t.largura + 'px';
    tela.style.height = altura + 'px';
    tela.style.setProperty('--altura-tela', altura + 'px');

    // offsetWidth = tamanho da moldura SEM o encolhimento (o transform não conta)
    const larguraNatural = aparelho.offsetWidth;
    const alturaNatural = aparelho.offsetHeight;
    let escala = palco.clientWidth / larguraNatural;
    // No computador a prévia fica fixa ao lado do formulário: ela também precisa caber na altura
    if (layoutComputador) {
      escala = Math.min(escala, palco.clientHeight / alturaNatural);
    }
    escala = Math.min(escala, 1);
    aparelho.style.transform = `scale(${escala})`;
    // O "encaixe" ocupa o espaço já encolhido, para o resto da página não ficar com buraco
    encaixe.style.width = larguraNatural * escala + 'px';
    encaixe.style.height = alturaNatural * escala + 'px';
  }

  function trocarModo(modo) {
    estado.modo = modo;
    aparelho.dataset.modo = modo;
    document.querySelectorAll('[data-modo]').forEach(b => {
      if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', String(b.dataset.modo === modo));
    });
    ajustarEscala();
  }

  /* =========================================================
     FORMULÁRIO: passos 2 e 3 (criados a partir do ramos.js)
     ========================================================= */
  function montarRamos() {
    const lista = $('#lista-ramos');
    lista.replaceChildren(...Object.entries(RAMOS).map(([chave, r]) => {
      const radio = el('input', { attrs: { type: 'radio', name: 'ramo', value: chave, id: 'ramo-' + chave } });
      radio.checked = chave === estado.ramo;
      radio.addEventListener('change', () => {
        estado.ramo = chave;
        estado.paleta = 0;
        Object.assign(estado, { principal: r.paletas[0].principal, destaque: r.paletas[0].destaque });
        montarPaletas();
        aplicarCores();
        montarSite();
      });
      return el('label', { classe: 'ramo', attrs: { for: 'ramo-' + chave } }, [
        radio,
        el('span', { classe: 'ramo-icone', texto: r.icone, attrs: { 'aria-hidden': 'true' } }),
        el('span', { texto: r.nome })
      ]);
    }));
  }

  function montarPaletas() {
    const r = RAMOS[estado.ramo];
    const lista = $('#lista-paletas');
    lista.replaceChildren(...r.paletas.map((p, i) => {
      const botao = el('button', { classe: 'paleta', attrs: { type: 'button', 'aria-pressed': String(estado.paleta === i) } }, [
        el('span', { classe: 'amostras', attrs: { 'aria-hidden': 'true', style: `--a:${p.principal};--b:${p.destaque}` } }),
        el('span', { texto: p.nome })
      ]);
      botao.addEventListener('click', () => {
        estado.paleta = i;
        estado.principal = p.principal;
        estado.destaque = p.destaque;
        // Os seletores de "cor própria" passam a começar desta combinação
        cor1.value = p.principal;
        cor2.value = p.destaque;
        marcarPaleta();
        aplicarCores();
      });
      return botao;
    }));
    marcarPaleta();
  }

  // Deixa marcada (aria-pressed) só a combinação escolhida
  function marcarPaleta() {
    document.querySelectorAll('.paleta').forEach((b, i) => b.setAttribute('aria-pressed', String(estado.paleta === i)));
    $('.cor-propria').classList.toggle('ativa', estado.paleta === 'propria');
  }

  // Cor própria: qualquer mudança nos seletores vira "cores próprias"
  [cor1, cor2].forEach(campo => campo.addEventListener('input', () => {
    estado.paleta = 'propria';
    estado.principal = cor1.value;
    estado.destaque = cor2.value;
    marcarPaleta();
    aplicarCores();
  }));

  /* =========================================================
     PASSO 4: LOGO E FOTO (só no navegador)
     URL.createObjectURL cria um endereço temporário "blob:..." que aponta
     para o arquivo DENTRO do aparelho da pessoa. Nada sobe para a internet.
     ========================================================= */
  const erroEnvio = $('#erro-envio');
  const LIMITE = 15 * 1024 * 1024; // 15 MB

  function receberImagem(campo, chave, rotulo) {
    const arquivo = campo.files[0];
    if (!arquivo) return;
    erroEnvio.textContent = '';
    if (!arquivo.type.startsWith('image/')) {
      erroEnvio.textContent = t('Esse arquivo não é uma imagem. Tente um JPG, PNG ou WebP.', 'That file is not an image. Try a JPG, PNG or WebP.');
      campo.value = '';
      return;
    }
    if (arquivo.size > LIMITE) {
      erroEnvio.textContent = t('Imagem muito grande (máximo 15 MB).', 'Image too large (15 MB maximum).');
      campo.value = '';
      return;
    }
    // Se já tinha uma imagem, libera a memória dela antes de trocar
    if (estado[chave]) URL.revokeObjectURL(estado[chave]);
    estado[chave] = URL.createObjectURL(arquivo);
    mostrarMiniatura(chave, rotulo);
    atualizarImagens();
    atualizarWhatsApp();
  }

  function mostrarMiniatura(chave, rotulo) {
    const caixa = $('#caixa-' + chave);
    let mini = $('.miniatura', caixa);
    if (estado[chave]) {
      if (!mini) { mini = el('img', { classe: 'miniatura', attrs: { alt: '' } }); caixa.prepend(mini); }
      mini.src = estado[chave];
      $('.caixa-texto', caixa).textContent = t('Trocar ', 'Change ') + rotulo;
    } else {
      if (mini) mini.remove();
      $('.caixa-texto', caixa).textContent = t('Enviar ', 'Upload ') + rotulo;
    }
    caixa.classList.toggle('preenchida', !!estado[chave]);
    $(`[data-remover="${chave}"]`).hidden = !estado[chave];
  }

  $('#f-logo').addEventListener('change', e => receberImagem(e.target, 'logo', 'logo'));
  $('#f-foto').addEventListener('change', e => receberImagem(e.target, 'foto', t('foto', 'photo')));
  document.querySelectorAll('[data-remover]').forEach(botao => botao.addEventListener('click', () => {
    const chave = botao.dataset.remover;
    URL.revokeObjectURL(estado[chave]);
    estado[chave] = null;
    $('#f-' + chave).value = '';
    mostrarMiniatura(chave, chave === 'foto' ? t('foto', 'photo') : chave);
    atualizarImagens();
    atualizarWhatsApp();
    $('#caixa-' + chave).focus?.();
  }));

  /* =========================================================
     4. WHATSAPP: a mensagem pronta
     encodeURIComponent "traduz" o texto (acentos, espaços, quebras de linha)
     para caber dentro de um link sem quebrar nada.
     ========================================================= */
  function montarMensagem() {
    const r = RAMOS[estado.ramo];
    const cores = estado.paleta === 'propria'
      ? `${t('cores próprias', 'custom colors')} (${estado.principal} ${t('e', 'and')} ${estado.destaque})`
      : `${r.paletas[estado.paleta].nome} (${estado.principal} ${t('e', 'and')} ${estado.destaque})`;
    return [
      t('Olá, Nycolle! Fiz a simulação no seu site e quero esse site.', 'Hi, Nycolle! I used the simulator on your website and I want this site.'),
      '',
      `${t('Empresa', 'Business')}: ${estado.nome.trim() || t('(não informado)', '(not provided)')}`,
      `${t('Cidade', 'City')}: ${estado.cidade.trim() || t('(não informada)', '(not provided)')}`,
      `${t('Ramo', 'Industry')}: ${r.nome}`,
      `${t('Cores', 'Colors')}: ${cores}`,
      // Instagram só entra na mensagem se a pessoa preencheu
      limparInstagram(estado.insta) ? `Instagram: @${limparInstagram(estado.insta)}` : null,
      `Logo: ${estado.logo ? t('tenho, envio aqui na conversa', 'I have one, I will send it here') : t('ainda não enviei', 'not sent yet')}`
    ].filter(linha => linha !== null).join('\n');
  }

  function atualizarWhatsApp() {
    const link = `https://wa.me/${WHATS}?text=${encodeURIComponent(montarMensagem())}`;
    botoesQuero.forEach(b => { b.href = link; });
  }

  // Antes de abrir o WhatsApp, confere se o nome foi preenchido
  const erroNome = $('#erro-nome');
  botoesQuero.forEach(botao => botao.addEventListener('click', e => {
    if (estado.nome.trim()) return; // tudo certo: o link abre normalmente
    e.preventDefault();
    // Impede o cookies.js de contar este clique como pedido (ele roda depois deste código)
    e.stopImmediatePropagation();
    erroNome.textContent = t('Digite o nome da empresa para a gente montar sua mensagem.', 'Enter your business name so we can prepare your message.');
    campoNome.setAttribute('aria-invalid', 'true');
    campoNome.scrollIntoView({ behavior: pedeMenosMovimento.matches ? 'auto' : 'smooth', block: 'center' });
    campoNome.focus({ preventScroll: true });
  }));

  /* =========================================================
     LIGANDO TUDO
     ========================================================= */
  campoNome.addEventListener('input', () => {
    estado.nome = campoNome.value;
    if (estado.nome.trim()) { erroNome.textContent = ''; campoNome.removeAttribute('aria-invalid'); }
    atualizarTextos();
  });
  campoCidade.addEventListener('input', () => {
    estado.cidade = campoCidade.value;
    atualizarTextos();
  });
  // WhatsApp: enquanto digita, o próprio campo já ganha a máscara (53) 99999-9999
  const campoWhats = $('#f-whats');
  campoWhats.addEventListener('input', () => {
    campoWhats.value = formatarTelefone(campoWhats.value);
    estado.whats = campoWhats.value;
    atualizarTextos();
  });
  const campoInsta = $('#f-insta');
  campoInsta.addEventListener('input', () => {
    estado.insta = campoInsta.value;
    atualizarTextos();
  });
  // Enter no formulário não recarrega a página
  $('#painel').addEventListener('submit', e => e.preventDefault());

  document.querySelectorAll('button[data-modo]').forEach(b =>
    b.addEventListener('click', () => trocarModo(b.dataset.modo)));

  // ResizeObserver: quando o espaço da prévia muda (girar o celular, redimensionar a janela), reencaixa
  new ResizeObserver(ajustarEscala).observe(palco);
  // Mudou só a altura da janela (ex.: a barra do navegador do celular sumiu)? Reencaixa também
  window.addEventListener('resize', ajustarEscala);

  // Ano do rodapé
  $('#ano').textContent = new Date().getFullYear();

  // Se o navegador lembrou o que estava digitado (ao voltar para a página), aproveita
  estado.nome = campoNome.value;
  estado.cidade = campoCidade.value;
  estado.whats = campoWhats.value;
  estado.insta = campoInsta.value;

  montarRamos();
  montarPaletas();
  aplicarCores();
  montarSite();
  ajustarEscala();
}
