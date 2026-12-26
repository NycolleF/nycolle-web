/* =========================================================
   N3D.JS
   O "N" da Nyweb em 3D, na abertura da página inicial.
   Este arquivo só é baixado quando o inicio.js pede (e só se o aparelho
   tiver WebGL e a pessoa não tiver pedido "menos movimento").

   - A letra é desenhada como uma forma (Shape) e "esticada" em 3D (ExtrudeGeometry),
     com as bordas arredondadas (bevel), num vinho brilhante com verniz (clearcoat).
   - RoomEnvironment cria reflexos de uma "sala clara", que dão o brilho de verdade.
   - Duas luzes coloridas (framboesa e verde) passeiam em volta: é a luz em movimento.
   - Gira com o mouse (estado.x / estado.y) e com a rolagem (estado.rolagem, de 0 a 1).
   - No celular: menos detalhes, resolução menor e sem antisserrilhado, para ficar leve.
   - Fora da tela ou com a aba escondida, para de desenhar (não gasta bateria).
   ========================================================= */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function iniciarN3D(canvas, opcoes) {
  const celular = opcoes.celular;
  const estado = opcoes.estado;

  const renderizador = new THREE.WebGLRenderer({
    canvas: canvas,
    alpha: true,               // fundo transparente: o fundo vinho vem do CSS
    antialias: !celular,
    powerPreference: 'high-performance'
  });
  renderizador.setPixelRatio(Math.min(window.devicePixelRatio || 1, celular ? 1.5 : 2));
  renderizador.toneMapping = THREE.ACESFilmicToneMapping;
  renderizador.toneMappingExposure = 1.05;
  renderizador.outputColorSpace = THREE.SRGBColorSpace;

  const cena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderizador);
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 6.4);

  /* ----- A letra N -----
     Duas pernas e a diagonal, com a diagonal paralela dos dois lados.
     Medidas: largura 1, altura 1,2, perna 0,27 */
  const L = 1, P = 0.27, A = 1.2;
  const pontos = [
    [0, 0], [P, 0], [P, A * 0.58], [L - P, 0], [L, 0],
    [L, A], [L - P, A], [L - P, A * 0.42], [P, A], [0, A]
  ];
  const forma = new THREE.Shape();
  pontos.forEach(function (p, i) { i ? forma.lineTo(p[0], p[1]) : forma.moveTo(p[0], p[1]); });
  forma.closePath();

  const geometria = new THREE.ExtrudeGeometry(forma, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.05,
    bevelSegments: celular ? 3 : 8,
    curveSegments: 1
  });
  geometria.center();

  const material = new THREE.MeshPhysicalMaterial({
    color: 0x5c0d2a,          // vinho
    metalness: 0.2,
    roughness: 0.16,
    clearcoat: 1,             // verniz por cima: é o que dá o brilho "de carro novo"
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.15
  });

  const letra = new THREE.Mesh(geometria, material);
  letra.scale.setScalar(1.6);
  const grupo = new THREE.Group();
  grupo.add(letra);
  cena.add(grupo);

  /* ----- Luzes ----- */
  const chave = new THREE.DirectionalLight(0xfff1e6, 1.3);
  chave.position.set(3, 4, 5);
  cena.add(chave);
  const luzRosa = new THREE.PointLight(0xff4f8b, 11, 12);
  const luzVerde = new THREE.PointLight(0x2fd38a, 9, 12);
  cena.add(luzRosa, luzVerde);

  /* ----- Tamanho: acompanha o tamanho do canvas na página ----- */
  function medir() {
    const caixa = canvas.getBoundingClientRect();
    if (!caixa.width || !caixa.height) return;
    renderizador.setSize(caixa.width, caixa.height, false);
    camera.aspect = caixa.width / caixa.height;
    camera.updateProjectionMatrix();
  }
  medir();
  if ('ResizeObserver' in window) new ResizeObserver(medir).observe(canvas);
  else window.addEventListener('resize', medir);

  /* ----- Movimento -----
     "aproximar" faz cada valor ir chegando no alvo aos poucos: o giro fica macio */
  function aproximar(de, para, quanto) { return de + (para - de) * quanto; }
  const relogio = new THREE.Clock();
  let giroX = 0, giroY = -0.45;
  let rodando = false, naTela = true, avisou = false;

  function quadro() {
    if (!rodando) return;
    const t = relogio.getElapsedTime();
    const r = estado.rolagem;   // 0 = topo da página, 1 = a abertura já saiu da tela

    const alvoY = -0.45 + estado.x * 0.7 + Math.sin(t * 0.5) * 0.18 + r * Math.PI * 1.1;
    const alvoX = estado.y * 0.35 + Math.sin(t * 0.35) * 0.06 + r * 0.45;
    giroY = aproximar(giroY, alvoY, 0.06);
    giroX = aproximar(giroX, alvoX, 0.06);
    grupo.rotation.set(giroX, giroY, 0);
    grupo.position.y = Math.sin(t * 0.9) * 0.06 + r * 0.9;

    luzRosa.position.set(Math.cos(t * 0.6) * 3, Math.sin(t * 0.8) * 2, 2.5);
    luzVerde.position.set(-Math.cos(t * 0.45 + 2) * 3, -1.5 + Math.sin(t * 0.5), 2);

    renderizador.render(cena, camera);
    if (!avisou) { avisou = true; opcoes.pronto(); }   // primeiro quadro pronto: troca a imagem pelo 3D
    requestAnimationFrame(quadro);
  }

  function conferir() {
    const deveRodar = naTela && !document.hidden;
    if (deveRodar && !rodando) { rodando = true; requestAnimationFrame(quadro); }
    else if (!deveRodar) rodando = false;
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entradas) {
      naTela = entradas[0].isIntersecting;
      conferir();
    }).observe(canvas);
  }
  document.addEventListener('visibilitychange', conferir);
  conferir();
}
