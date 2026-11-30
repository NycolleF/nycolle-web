/* =========================================================
   Efeitos especiais da TopGear (Início, Serviços e História)

   1. Frasco de óleo Motul em 3D, com o rótulo tirado da FOTO REAL
      dos frascos da oficina. Gira conforme a rolagem.
   2. Disco de freio em 3D com pinça vermelha: gira e "esquenta"
      (fica alaranjado) conforme a pessoa rola, como numa freada.
   3. Palavras gigantes que passam na frente e atrás das fotos.
   4. Raio-X do carro, 5. mural de avaliações e 6. pneu 3D (Início).

   O 3D usa a biblioteca Three.js, que só é baixada quando uma cena
   chega perto da tela. Se algo falhar (navegador antigo, sem placa
   de vídeo), fica a foto de reserva: ninguém vê um buraco na tela.
   ========================================================= */

// Tudo fica dentro desta função para os nomes não se misturarem com os do topgear.js
(function () {

const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const URL_THREE = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';

/* ---------- Ajudantes ---------- */

// Baixa o Three.js uma vez só, mesmo que duas cenas peçam
let promessaThree = null;
function carregarThree() {
  if (!promessaThree) promessaThree = import(URL_THREE);
  return promessaThree;
}

// Chama "funcao" quando o elemento estiver a uma tela de distância
function quandoChegarPerto(elemento, funcao) {
  const vigia = new IntersectionObserver(function (entradas) {
    if (entradas[0].isIntersecting) {
      vigia.disconnect();
      funcao().catch(function (erro) { console.warn('Efeito 3D não carregou; fica a foto.', erro); });
    }
  }, { rootMargin: '100% 0px' });
  vigia.observe(elemento);
}

// Quanto do caminho a seção já percorreu na tela (0 = entrando por baixo, 1 = saindo por cima)
function progressoNaTela(elemento) {
  const caixa = elemento.getBoundingClientRect();
  const total = window.innerHeight + caixa.height;
  return Math.min(1, Math.max(0, (window.innerHeight - caixa.top) / total));
}

// Liga a rolagem a uma função, sem pesar: no máximo uma vez por quadro
function aoRolar(funcao) {
  let pendente = false;
  function pedir() {
    if (pendente) return;
    pendente = true;
    requestAnimationFrame(function () { pendente = false; funcao(); });
  }
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', pedir);
  funcao();
}

// Um "estúdio de fotografia" invisível que o metal e o plástico refletem.
// Sem isso, metal em 3D fica preto e sem graça.
function criarReflexos(THREE, renderizador) {
  const estudio = new THREE.Scene();
  const parede = new THREE.Mesh(
    new THREE.BoxGeometry(20, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0x8a7f74, side: THREE.BackSide })
  );
  estudio.add(parede);
  // Painéis de luz (são eles que viram os brilhos no metal)
  [[0, 9, 0, 14, 4], [-9, 2, 3, 4, 10], [9, 3, -2, 4, 8], [0, 2, 9, 10, 3]].forEach(function (p) {
    const painel = new THREE.Mesh(new THREE.PlaneGeometry(p[3], p[4]), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    painel.position.set(p[0], p[1], p[2]);
    painel.lookAt(0, 0, 0);
    estudio.add(painel);
  });
  const pmrem = new THREE.PMREMGenerator(renderizador);
  return pmrem.fromScene(estudio, 0.04).texture;
}

// Cria o renderizador e a câmera presos a um <canvas>, que se ajustam ao tamanho dele
function prepararCena(THREE, canvas, distancia) {
  const renderizador = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderizador.outputColorSpace = THREE.SRGBColorSpace;
  renderizador.toneMapping = THREE.ACESFilmicToneMapping;
  const cena = new THREE.Scene();
  cena.environment = criarReflexos(THREE, renderizador);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.2, distancia);

  function ajustar() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderizador.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderizador.render(cena, camera);
  }
  new ResizeObserver(ajustar).observe(canvas);
  ajustar();
  return { renderizador: renderizador, cena: cena, camera: camera };
}

// Liga o "desenhar" a cada quadro, mas só enquanto a seção está visível (economiza bateria)
function animarEnquantoVisivel(secao, renderizador, desenhar) {
  if (reduzirMovimento) {
    desenhar();
    aoRolar(desenhar);
    return;
  }
  let visivel = true;
  new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; }).observe(secao);
  renderizador.setAnimationLoop(function (t) { if (visivel) desenhar(t); });
}

// Arrastar para girar (mouse ou dedo). Devolve uma função que diz quanto foi girado.
function girarArrastando(canvas, aoMudar) {
  let extra = 0, arrastando = false, ultimoX = 0;
  canvas.addEventListener('pointerdown', function (e) { arrastando = true; ultimoX = e.clientX; });
  window.addEventListener('pointerup', function () { arrastando = false; });
  window.addEventListener('pointermove', function (e) {
    if (!arrastando) return;
    extra += (e.clientX - ultimoX) * 0.012;
    ultimoX = e.clientX;
    if (aoMudar) aoMudar();
  });
  return function () { return extra; };
}

// Sombra macia embaixo do objeto: um degradê redondo deitado no "chão"
function criarSombra(THREE, largura, altura, y) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(60,20,10,0.45)');
  grad.addColorStop(1, 'rgba(60,20,10,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const sombra = new THREE.Mesh(
    new THREE.PlaneGeometry(largura, altura),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })
  );
  sombra.rotation.x = -Math.PI / 2;
  sombra.position.y = y;
  return sombra;
}


/* =========================================================
   1. FRASCO DE ÓLEO
   ========================================================= */

// Rótulo de reserva, desenhado à mão num canvas (imita o rótulo real)
function desenharRotulo() {
  const c = document.createElement('canvas');
  c.width = 400;
  c.height = 648;
  const g = c.getContext('2d');
  const fundo = g.createRadialGradient(240, 130, 20, 220, 240, 480);
  fundo.addColorStop(0, '#ffb347');
  fundo.addColorStop(0.25, '#f2521d');
  fundo.addColorStop(0.55, '#7a1408');
  fundo.addColorStop(1, '#140405');
  g.fillStyle = fundo;
  g.fillRect(0, 0, 400, 648);
  g.fillStyle = '#fff';
  g.font = 'italic 800 120px "DM Sans", Arial, sans-serif';
  g.fillText('8100', 26, 160);
  g.font = '700 54px "DM Sans", Arial, sans-serif';
  g.fillText('ECO-lite', 30, 225);
  g.fillRect(30, 250, 340, 2);
  g.font = '500 19px "DM Sans", Arial, sans-serif';
  ['CHRYSLER MS-6395', 'FIAT 9.55535-CR1', 'FORD WSS-M2C947-A', 'GM dexos1'].forEach(function (linha, i) {
    g.fillText(linha, 30, 300 + i * 30);
  });
  g.fillRect(24, 450, 352, 96);
  g.fillStyle = '#e30613';
  g.fillRect(31, 457, 338, 82);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.font = 'italic 900 66px Arial, sans-serif';
  g.fillText('MOTUL', 200, 521);
  g.textAlign = 'left';
  g.font = '500 20px "DM Sans", Arial, sans-serif';
  g.fillText('SAE 0W-20', 30, 590);
  g.textAlign = 'right';
  g.fillText('100% Synthetic', 370, 610);
  return c;
}
const secaoOleo = document.getElementById('oleo-3d');

if (secaoOleo) {
  let progressoOleo = 0;

  // A seção é alta e o palco fica grudado: o progresso vai de 0 a 1 enquanto ele está grudado
  aoRolar(function () {
    const caixa = secaoOleo.getBoundingClientRect();
    const percurso = caixa.height - window.innerHeight;
    progressoOleo = percurso > 0 ? Math.min(1, Math.max(0, -caixa.top / percurso)) : 0;
    secaoOleo.style.setProperty('--progresso', progressoOleo.toFixed(3));
    // 4 etiquetas: acendem em 12%, 34%, 56% e 78% do caminho
    const passo = progressoOleo < 0.12 ? 0 : Math.min(4, 1 + Math.floor((progressoOleo - 0.12) / 0.22));
    secaoOleo.dataset.passo = reduzirMovimento ? 4 : passo;
  });

  quandoChegarPerto(secaoOleo, async function () {
    const canvas = secaoOleo.querySelector('.oleo-canvas');
    if (!canvas || !window.WebGLRenderingContext) return;
    const THREE = await carregarThree();

    // O rótulo é um recorte da foto real (img/topgear/oleo-motul-8100.jpg):
    // o frasco do meio, do "8100" até o "100% Synthetic".
    // Se a foto não puder ser usada (ex.: site aberto direto do computador, sem servidor),
    // o rótulo é desenhado à mão no lugar.
    let foto;
    try {
      foto = await new THREE.TextureLoader().loadAsync('img/topgear/oleo-motul-8100.jpg');
      const X = 404, Y = 346, L_RECORTE = 132, A_RECORTE = 290, LADO = 900;   // em pixels da foto
      foto.repeat.set(L_RECORTE / LADO, A_RECORTE / LADO);
      foto.offset.set(X / LADO, 1 - (Y + A_RECORTE) / LADO);
    } catch (erro) {
      await document.fonts.ready;
      foto = new THREE.CanvasTexture(desenharRotulo());
    }
    foto.colorSpace = THREE.SRGBColorSpace;

    const palco = prepararCena(THREE, canvas, 9.2);
    const cena = palco.cena;

    // Luzes: uma geral, uma principal e uma vermelha por trás (contorno)
    cena.add(new THREE.HemisphereLight(0xfff4e6, 0x3a2a22, 0.8));
    const principal = new THREE.DirectionalLight(0xffffff, 1.8);
    principal.position.set(3, 4, 5);
    cena.add(principal);
    const contorno = new THREE.DirectionalLight(0xff4a2a, 3);
    contorno.position.set(-4, 2, -4);
    cena.add(contorno);

    const frasco = new THREE.Group();

    // Corpo: o desenho de frente do frasco (com o ombro inclinado), "esticado" em profundidade
    const L = 0.62, BASE = -1.3, OMBRO = 0.6, TOPO = 1.0;
    const forma = new THREE.Shape();
    forma.moveTo(-L, BASE);
    forma.lineTo(L, BASE);
    forma.lineTo(L, 0.85);
    forma.lineTo(0.46, TOPO);
    forma.lineTo(0.0, TOPO);
    forma.lineTo(-L, OMBRO);
    forma.closePath();
    const corpoGeo = new THREE.ExtrudeGeometry(forma, {
      depth: 0.5, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 6, curveSegments: 12
    });
    corpoGeo.translate(0, 0, -0.25);
    const plasticoPreto = new THREE.MeshPhysicalMaterial({
      color: 0x0e0e10, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.3, envMapIntensity: 0.6
    });
    frasco.add(new THREE.Mesh(corpoGeo, plasticoPreto));

    // Gargalo e tampa vermelha com ranhuras
    const gargalo = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.22, 40), plasticoPreto);
    gargalo.position.set(0.23, TOPO + 0.18, 0);
    frasco.add(gargalo);
    const vermelho = new THREE.MeshPhysicalMaterial({ color: 0xd8232a, roughness: 0.35, clearcoat: 0.8, envMapIntensity: 0.7 });
    const tampa = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.34, 48), vermelho);
    tampa.position.set(0.23, TOPO + 0.45, 0);
    frasco.add(tampa);
    for (let i = 0; i < 3; i++) {
      const aro = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.012, 8, 48), vermelho);
      aro.rotation.x = Math.PI / 2;
      aro.position.set(0.23, TOPO + 0.34 + i * 0.08, 0);
      frasco.add(aro);
    }

    // Rótulo da frente com a foto real, envernizado (clearcoat) para brilhar como o plástico
    const rotulo = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.78),
      new THREE.MeshPhysicalMaterial({ map: foto, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.2, envMapIntensity: 0.5 })
    );
    rotulo.position.set(0, -0.4, 0.351);
    frasco.add(rotulo);

    frasco.position.y = -0.05;
    cena.add(frasco);
    cena.add(criarSombra(THREE, 3, 1.1, -1.55));

    let giroAtual = -0.5;
    const giroExtra = girarArrastando(canvas, reduzirMovimento ? function () { desenhar(); } : null);
    function desenhar(tempo) {
      // A rolagem leva o frasco de -30° até uma volta inteira; a "mola" suaviza o caminho
      const alvo = -0.5 + progressoOleo * Math.PI * 2 + giroExtra();
      giroAtual += (alvo - giroAtual) * (reduzirMovimento ? 1 : 0.08);
      frasco.rotation.y = giroAtual;
      frasco.rotation.z = reduzirMovimento ? 0 : Math.sin(progressoOleo * Math.PI) * -0.12;
      if (!reduzirMovimento && tempo) frasco.position.y = -0.05 + Math.sin(tempo / 900) * 0.05;  // flutua de leve
      palco.renderizador.render(cena, palco.camera);
    }
    animarEnquantoVisivel(secaoOleo, palco.renderizador, desenhar);
    secaoOleo.classList.add('pronto');
  });
}


/* =========================================================
   2. DISCO DE FREIO
   ========================================================= */
const secaoFreio = document.getElementById('freio-3d');

if (secaoFreio) {
  let progressoFreio = 0;
  aoRolar(function () {
    progressoFreio = progressoNaTela(secaoFreio);
    secaoFreio.style.setProperty('--progresso', progressoFreio.toFixed(3));
  });

  quandoChegarPerto(secaoFreio, async function () {
    const canvas = secaoFreio.querySelector('.freio-canvas');
    if (!canvas || !window.WebGLRenderingContext) return;
    const THREE = await carregarThree();
    const palco = prepararCena(THREE, canvas, 7.4);
    const cena = palco.cena;

    cena.add(new THREE.HemisphereLight(0xffffff, 0x443322, 0.6));
    const principal = new THREE.DirectionalLight(0xffffff, 2.2);
    principal.position.set(4, 5, 6);
    cena.add(principal);

    const roda = new THREE.Group();          // tudo que gira junto
    const conjunto = new THREE.Group();      // roda + pinça, inclinados para aparecer de 3/4
    conjunto.add(roda);

    // O disco: um círculo com um furo no meio e furinhos de ventilação, "esticado" em espessura
    const R = 1.45;
    const disco = new THREE.Shape();
    disco.absarc(0, 0, R, 0, Math.PI * 2, false);
    const furoCentro = new THREE.Path();
    furoCentro.absarc(0, 0, 0.5, 0, Math.PI * 2, true);
    disco.holes.push(furoCentro);
    [0.82, 1.02, 1.22].forEach(function (raio, anel) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + anel * 0.17;
        const furo = new THREE.Path();
        furo.absarc(Math.cos(a) * raio, Math.sin(a) * raio, 0.045, 0, Math.PI * 2, true);
        disco.holes.push(furo);
      }
    });
    const discoGeo = new THREE.ExtrudeGeometry(disco, {
      depth: 0.22, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 48
    });
    discoGeo.translate(0, 0, -0.11);
    // emissive = a cor que o próprio material "emite": é ela que deixa o disco em brasa
    const aco = new THREE.MeshStandardMaterial({
      color: 0xb9bdc4, metalness: 1, roughness: 0.32, emissive: 0xff4a10, emissiveIntensity: 0
    });
    roda.add(new THREE.Mesh(discoGeo, aco));

    // O "chapéu" do meio, com os 5 furos dos parafusos da roda
    const acoEscuro = new THREE.MeshStandardMaterial({ color: 0x6d7178, metalness: 1, roughness: 0.45 });
    const chapeu = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.36, 48), acoEscuro);
    chapeu.rotation.x = Math.PI / 2;
    chapeu.position.z = 0.2;
    roda.add(chapeu);
    const furoMaterial = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.8 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const parafuso = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 20), furoMaterial);
      parafuso.rotation.x = Math.PI / 2;
      parafuso.position.set(Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0.38);
      roda.add(parafuso);
    }
    const centro = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 32), furoMaterial);
    centro.rotation.x = Math.PI / 2;
    centro.position.z = 0.385;
    roda.add(centro);

    // A pinça vermelha: um pedaço de anel "abraçando" o disco no alto à direita (ela não gira)
    const pinca = new THREE.Shape();
    const A1 = 0.2, A2 = 1.25;           // de onde até onde ela vai (em radianos)
    pinca.absarc(0, 0, 1.68, A1, A2, false);
    pinca.absarc(0, 0, 0.98, A2, A1, true);
    pinca.closePath();
    const pincaGeo = new THREE.ExtrudeGeometry(pinca, {
      depth: 0.5, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 5, curveSegments: 32
    });
    pincaGeo.translate(0, 0, -0.25);
    const pintura = new THREE.MeshPhysicalMaterial({ color: 0xc81e28, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });
    conjunto.add(new THREE.Mesh(pincaGeo, pintura));

    // O nome TopGear pintado na pinça (desenhado num canvas e colado por cima)
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.font = 'italic 700 44px Fraunces, Georgia, serif';
    g.textAlign = 'center';
    g.fillText('TopGear', 128, 46);
    const nome = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.155),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true })
    );
    const meio = (A1 + A2) / 2, raioNome = 1.33;
    nome.position.set(Math.cos(meio) * raioNome, Math.sin(meio) * raioNome, 0.34);
    nome.rotation.z = meio - Math.PI / 2;
    conjunto.add(nome);

    conjunto.rotation.set(0.12, -0.55, 0);
    cena.add(conjunto);

    // Brilho laranja que aparece junto com o calor
    const brasa = new THREE.PointLight(0xff6a1a, 0, 6);
    brasa.position.set(0, -0.6, 1.4);
    cena.add(brasa);

    const corFria = new THREE.Color(0xb9bdc4), corQuente = new THREE.Color(0x3a2622);
    let giro = 0, ultimoTempo = 0;
    const giroExtra = girarArrastando(canvas, reduzirMovimento ? function () { desenhar(); } : null);
    function desenhar(tempo) {
      // Quanto mais a pessoa rola, mais voltas e mais calor (o pico é no meio da seção)
      const calor = reduzirMovimento ? 0.1 : Math.pow(Math.sin(progressoFreio * Math.PI), 3);
      const alvo = progressoFreio * Math.PI * 6 + giroExtra();
      giro += (alvo - giro) * (reduzirMovimento ? 1 : 0.1);
      if (!reduzirMovimento && tempo) {         // e gira devagarinho sozinho, como roda em movimento
        giro += (tempo - ultimoTempo) * 0.0002;
        ultimoTempo = tempo;
      }
      roda.rotation.z = -giro;
      // Disco quente de verdade escurece e brilha laranja: mistura a cor do aço com um tom queimado
      aco.color.copy(corFria).lerp(corQuente, calor);
      aco.emissiveIntensity = calor * 0.4;
      brasa.intensity = calor * 5;
      secaoFreio.style.setProperty('--calor', calor.toFixed(3));
      palco.renderizador.render(cena, palco.camera);
    }
    animarEnquantoVisivel(secaoFreio, palco.renderizador, desenhar);
    secaoFreio.classList.add('pronto');
  });
}


/* =========================================================
   3. SEÇÕES QUE SÓ PRECISAM SABER "QUANTO JÁ ROLOU"
   Palavras com profundidade (História), raio-x e guincho (Início).
   O JS conta quanto a seção já andou na tela (--progresso, de 0 a 1)
   e o CSS usa isso para mover as coisas.
   ========================================================= */
document.querySelectorAll('.profundidade, .raiox, .socorro').forEach(function (secao) {
  if (reduzirMovimento) return;
  aoRolar(function () {
    secao.style.setProperty('--progresso', progressoNaTela(secao).toFixed(3));
  });
});


/* =========================================================
   4. RAIO-X DO CARRO (Início)
   ========================================================= */
const raiox = document.querySelector('.raiox');

if (raiox) {
  const WHATS = 'https://wa.me/5553991344946?text=';
  // Um "cadastro" de cada parte do carro: título, texto e o pedido pronto do WhatsApp
  const partes = {
    radiador: { num: 1, titulo: 'Radiador', botao: 'Agendar limpeza do radiador', pedido: 'Limpeza do radiador',
      texto: 'Limpa todo o sistema de arrefecimento para o motor não esquentar e durar mais.' },
    correias: { num: 2, titulo: 'Correias', botao: 'Agendar troca de correias', pedido: 'Troca de correias',
      texto: 'Correia rompida pode parar o carro na rua e danificar o motor. A gente avisa a hora certa de trocar.' },
    oleo: { num: 3, titulo: 'Óleo do motor', botao: 'Agendar troca de óleo', pedido: 'Troca de óleo',
      texto: 'Sem fila, com o óleo certo para o teu motor e a troca registrada no histórico do carro.' },
    freios: { num: 4, titulo: 'Freios', botao: 'Agendar revisão dos freios', pedido: 'Pastilha de freio',
      texto: 'Freio fazendo barulho ou demorando para parar? A gente confere pastilhas e discos e mostra o desgaste.' },
    cambio: { num: 5, titulo: 'Câmbio automático', botao: 'Agendar óleo do câmbio', pedido: 'Óleo do câmbio automático',
      texto: 'O fluido velho desgasta o câmbio aos poucos, e um reparo pode passar de R$ 8.000. A troca no tempo certo evita esse susto.' },
    ar: { num: 6, titulo: 'Ar-condicionado', botao: 'Agendar ar-condicionado', pedido: 'Ar-condicionado',
      texto: 'Ar fraco ou sem gelar? A gente encontra o problema e conserta antes do verão do Cassino.' }
  };

  const pontos = raiox.querySelectorAll('.raiox-ponto');
  const cartao = raiox.querySelector('.raiox-cartao');

  function escolher(nome) {
    const p = partes[nome];
    raiox.querySelector('[data-raiox-num]').textContent = p.num;
    raiox.querySelector('[data-raiox-titulo]').textContent = p.titulo;
    raiox.querySelector('[data-raiox-texto]').textContent = p.texto;
    const link = raiox.querySelector('[data-raiox-link]');
    link.textContent = p.botao;
    link.href = WHATS + encodeURIComponent('Olá, TopGear! Quero agendar: ' + p.pedido + '.');
    pontos.forEach(function (b) {
      const ativo = b.dataset.raiox === nome;
      b.classList.toggle('escolhido', ativo);
      b.setAttribute('aria-pressed', ativo ? 'true' : 'false');
    });
    // Reinicia a animação de entrada do cartão
    cartao.classList.remove('trocou');
    void cartao.offsetWidth;
    cartao.classList.add('trocou');
  }
  pontos.forEach(function (b) {
    b.addEventListener('click', function () { escolher(b.dataset.raiox); });
  });
  escolher('oleo');

  // Os pontos acendem quando a linha do scanner passa por eles.
  // O scanner anda de 0% a 100% enquanto o progresso vai de 0,25 a 0,6 (o mesmo cálculo está no CSS).
  aoRolar(function () {
    const p = reduzirMovimento ? 1 : progressoNaTela(raiox);
    const scanner = Math.min(1, Math.max(0, (p - 0.25) / 0.35)) * 100;
    pontos.forEach(function (b) {
      b.classList.toggle('aceso', parseFloat(b.style.getPropertyValue('--x')) <= scanner);
    });
  });
}


/* =========================================================
   5. MURAL DE AVALIAÇÕES (Início)
   Copia cada fileira uma vez, para a faixa parecer infinita
   ========================================================= */
document.querySelectorAll('.mural-fileira').forEach(function (fileira) {
  const trilho = fileira.querySelector('.mural-trilho');
  const copia = trilho.cloneNode(true);
  copia.setAttribute('aria-hidden', 'true');
  copia.removeAttribute('aria-label');
  fileira.appendChild(copia);
});


/* =========================================================
   6. PNEU 3D QUE ATRAVESSA A TELA (Início)
   ========================================================= */
const secaoPneu = document.getElementById('pneu-3d');

if (secaoPneu) {
  let progressoPneu = 0.5;
  aoRolar(function () { progressoPneu = progressoNaTela(secaoPneu); });

  quandoChegarPerto(secaoPneu, async function () {
    const canvas = secaoPneu.querySelector('.pneu-canvas');
    if (!canvas || !window.WebGLRenderingContext) return;
    const THREE = await carregarThree();
    const palco = prepararCena(THREE, canvas, 9);
    const cena = palco.cena;
    palco.camera.fov = 22;
    palco.camera.position.set(0, 0.3, 9);
    palco.camera.updateProjectionMatrix();

    cena.add(new THREE.HemisphereLight(0xffffff, 0x443322, 0.7));
    const principal = new THREE.DirectionalLight(0xffffff, 2);
    principal.position.set(3, 5, 6);
    cena.add(principal);

    const RAIO = 1;                       // raio externo do pneu
    const pneu = new THREE.Group();
    const giro = new THREE.Group();       // o que gira (pneu + roda)
    pneu.add(giro);

    // Borracha: o "perfil" do pneu (meio corte) girado em volta do eixo, como num torno
    const perfil = [];
    const LARG = 0.36;                    // metade da largura do pneu
    for (let i = 0; i <= 16; i++) {
      const a = -Math.PI / 2 + (i / 16) * Math.PI;
      perfil.push(new THREE.Vector2(0.86 + Math.cos(a) * 0.14, Math.sin(a) * LARG));
    }
    perfil.unshift(new THREE.Vector2(0.62, -LARG * 0.9));
    perfil.push(new THREE.Vector2(0.62, LARG * 0.9));
    const borracha = new THREE.MeshStandardMaterial({ color: 0x1c1c20, roughness: 0.85, metalness: 0 });
    const pneuGeo = new THREE.LatheGeometry(perfil, 64);
    pneuGeo.rotateX(Math.PI / 2);         // deita o eixo para o pneu ficar "de pé" de frente para a câmera
    giro.add(new THREE.Mesh(pneuGeo, borracha));

    // Gomos da banda de rodagem: blocos em volta, em duas fileiras desencontradas
    const gomoGeo = new THREE.BoxGeometry(0.06, 0.1, 0.2);
    for (let i = 0; i < 44; i++) {
      for (let lado = -1; lado <= 1; lado += 2) {
        const a = (i / 44) * Math.PI * 2 + (lado > 0 ? Math.PI / 44 : 0);
        const gomo = new THREE.Mesh(gomoGeo, borracha);
        gomo.position.set(Math.cos(a) * RAIO, Math.sin(a) * RAIO, lado * 0.15);
        gomo.rotation.z = a;
        giro.add(gomo);
      }
    }

    // Roda (aro) prateada com 5 raios e a calota vermelha com "TG"
    const prata = new THREE.MeshStandardMaterial({ color: 0xd9dde3, metalness: 1, roughness: 0.25 });
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 12, 64), prata);
    aro.position.z = 0.2;
    giro.add(aro);
    const fundoRoda = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 64), new THREE.MeshStandardMaterial({ color: 0x2a2c31, metalness: 0.6, roughness: 0.5 }));
    fundoRoda.rotation.x = Math.PI / 2;
    fundoRoda.position.z = 0.02;
    giro.add(fundoRoda);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const raioRoda = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.13, 0.08), prata);
      raioRoda.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.17);
      raioRoda.rotation.z = a;
      giro.add(raioRoda);
    }
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#b3202a';
    g.beginPath(); g.arc(64, 64, 64, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff';
    g.font = 'italic 700 60px Fraunces, Georgia, serif';
    g.textAlign = 'center';
    g.fillText('TG', 64, 84);
    const calota = new THREE.Mesh(
      new THREE.CircleGeometry(0.16, 48),
      new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 0.3, metalness: 0.2 })
    );
    calota.position.z = 0.22;
    giro.add(calota);

    pneu.rotation.y = -0.35;              // um pouco de lado, para ver que é 3D
    cena.add(pneu);
    cena.add(criarSombra(THREE, 2.6, 0.7, -RAIO - 0.01));
    const sombra = cena.children[cena.children.length - 1];

    function desenhar() {
      // Largura visível da cena (em unidades 3D) na distância do pneu
      const cam = palco.camera;
      const alturaVisivel = 2 * cam.position.z * Math.tan((cam.fov * Math.PI) / 360);
      const larguraVisivel = alturaVisivel * cam.aspect;
      // Vai de fora da tela (esquerda) até fora da tela (direita)
      const p = reduzirMovimento ? 0.5 : progressoPneu;
      const x = -larguraVisivel / 2 - RAIO * 1.5 + p * (larguraVisivel + RAIO * 3);
      pneu.position.x = x;
      sombra.position.x = x;
      // Rolar sem escorregar: o ângulo é a distância andada dividida pelo raio
      giro.rotation.z = -x / RAIO;
      palco.renderizador.render(cena, cam);
    }
    animarEnquantoVisivel(secaoPneu, palco.renderizador, desenhar);
    secaoPneu.classList.add('pronto');
  });
}

})();
