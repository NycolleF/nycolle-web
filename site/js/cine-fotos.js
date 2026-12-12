/* =========================================================
   CINE-FOTOS.JS
   Movimento dos modelos "cinematográficos com fotos".
   1. Abertura: enquanto a pessoa rola, as fotos trocam com zoom lento
      e os textos ("momentos") entram e saem, como cenas de um filme.
   2. Capa, cortinas e pausas: fotos que se afastam, abrem e flutuam.
   3. Topo que fica sólido, botão do WhatsApp, aparecer ao rolar,
      e o formulário que abre o WhatsApp com a mensagem pronta.
   As configurações de cada site ficam em window.SITE, no próprio HTML.
   ========================================================= */
(() => {
  const S = window.SITE || {};
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const limitar = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ── 1. Abertura ─────────────────────────────────────────────────────── */
  const abertura = document.querySelector(".abertura");
  if (abertura && !reduzir) {
    const cenas = [...abertura.querySelectorAll(".cena")];
    const imgs = cenas.map((c) => c.querySelector("img"));
    const momentos = [...abertura.querySelectorAll(".momento")];
    const n = cenas.length;
    let atual = 0;

    const progresso = () => {
      const r = abertura.getBoundingClientRect();
      const curso = abertura.offsetHeight - innerHeight;
      return limitar(-r.top / (curso || 1), 0, 1);
    };

    const quadro = () => {
      const alvo = progresso();
      atual += (alvo - atual) * 0.1;               // suaviza: sensação de câmera, não de slide
      if (Math.abs(alvo - atual) < 0.0004) atual = alvo;

      const t = atual * n;                         // cada foto ocupa um trecho igual da rolagem
      cenas.forEach((cena, i) => {
        const local = t - i;                       // < 0 ainda não chegou; 0 a 1 em cena; > 1 já passou
        // cada foto nova aparece por cima da anterior, num cruzamento suave
        if (i > 0) cena.style.opacity = limitar((local + 0.22) / 0.3, 0, 1).toFixed(3);
        // zoom lento + leve subida enquanto a foto está em cena
        const z = limitar((local + 0.22) / 1.3, 0, 1);
        imgs[i].style.transform = `scale(${(1.02 + z * 0.16).toFixed(4)}) translateY(${(-z * 2.2).toFixed(2)}%)`;
      });

      for (const m of momentos) {
        const de = parseFloat(m.dataset.de || 0), ate = parseFloat(m.dataset.ate || 1);
        m.classList.toggle("ativo", atual >= de && (atual < ate || (ate >= 1 && atual >= 1)));
      }
      abertura.classList.toggle("andou", atual > 0.02);
      abertura.style.setProperty("--p", atual.toFixed(4));
      requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
  } else if (abertura) {
    const primeiro = abertura.querySelector(".momento");
    primeiro && primeiro.classList.add("ativo");
  }

  /* ── 2. Capa, cortinas e pausas ──────────────────────────────────────── */
  const capa = document.querySelector(".capa");
  const cortinas = [...document.querySelectorAll(".cortina")];
  const pausas = [...document.querySelectorAll(".pausa")];
  const mover = () => {
    const h = innerHeight;
    if (capa) capa.style.setProperty("--s", limitar(scrollY / (capa.offsetHeight || 1), 0, 1).toFixed(3));
    for (const c of cortinas) {
      const r = c.getBoundingClientRect();
      if (r.bottom < -100 || r.top > h + 100) continue;
      // abre da borda de baixo até um terço da tela
      c.style.setProperty("--abre", limitar((h - r.top) / (h * 0.6), 0, 1).toFixed(3));
      c.style.setProperty("--y", `${(((r.top + r.height / 2) - h / 2) / h * -6).toFixed(2)}%`);
    }
    for (const p of pausas) {
      const r = p.getBoundingClientRect();
      if (r.bottom < 0 || r.top > h) continue;
      p.style.setProperty("--y", `${(((r.top + r.height / 2) - h / 2) / h * -8).toFixed(2)}%`);
    }
  };
  if (!reduzir) {
    addEventListener("scroll", () => requestAnimationFrame(mover), { passive: true });
    addEventListener("resize", mover);
    mover();
  }

  /* ── 3. Topo, WhatsApp, aparecer, ano ────────────────────────────────── */
  const topo = document.querySelector(".topo");
  const zap = document.querySelector(".zap");
  const primeiraFoto = abertura || capa;
  const form = document.querySelector(".form");
  let formNaTela = false; // o botão flutuante some para não cobrir o "Enviar"
  const aoRolar = () => {
    const fimDaFoto = primeiraFoto ? primeiraFoto.offsetTop + primeiraFoto.offsetHeight - 90 : 0;
    topo && topo.classList.toggle("solido", scrollY > fimDaFoto);
    zap && zap.classList.toggle("visivel", scrollY > innerHeight * 0.5 && !formNaTela);
  };
  if (form) new IntersectionObserver(([e]) => { formNaTela = e.isIntersecting; aoRolar(); }).observe(form);
  addEventListener("scroll", aoRolar, { passive: true });
  addEventListener("load", aoRolar);   // página aberta já rolada (link com #, recarregar)
  aoRolar();

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll(".revelar").forEach((el) => io.observe(el));
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ── Formulário → WhatsApp ───────────────────────────────────────────── */
  if (form && S.whatsapp) {
    const status = form.querySelector(".form-status");
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (form.elements._honey && form.elements._honey.value) return; // robô
      let valido = true;
      form.querySelectorAll("[required]").forEach((c) => {
        const ok = c.value.trim().length > 1;
        c.closest(".campo").classList.toggle("erro", !ok);
        if (!ok) valido = false;
      });
      if (!valido) { status.textContent = "Confira os campos destacados."; status.className = "form-status falha"; return; }
      const linhas = [S.whatsapp.mensagem, ""];
      form.querySelectorAll("input:not(.pote), select, textarea").forEach((c) => {
        const rotulo = form.querySelector(`label[for="${c.id}"]`);
        if (c.value.trim()) linhas.push(`${rotulo ? rotulo.textContent : c.name}: ${c.value.trim()}`);
      });
      const num = String(S.whatsapp.numero).replace(/\D/g, "");
      window.open(`https://wa.me/${num}?text=${encodeURIComponent(linhas.join("\n"))}`, "_blank", "noopener");
      status.textContent = "Abrimos o WhatsApp com a sua mensagem. É só tocar em enviar.";
      status.className = "form-status ok";
    });
  }
})();
