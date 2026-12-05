(() => {
  const S = window.SITE || {};
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celular = matchMedia("(max-width: 760px)").matches;

  /* ── Rolagem macia (Lenis, se carregou) ───────────────────────────────── */
  let lenis = null;
  if (!reduzir && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  // Âncoras da mesma página rolam suave
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const alvo = document.querySelector(a.getAttribute("href"));
    if (!alvo) return;
    e.preventDefault();
    lenis ? lenis.scrollTo(alvo, { offset: -70 }) : alvo.scrollIntoView({ behavior: "smooth" });
  }));

  /* ── Rolagem que toca o vídeo (só no início) ──────────────────────────── */
  const cine = document.querySelector(".cine");
  const canvas = cine && cine.querySelector(".cine-canvas");
  if (cine && canvas && S.frames && S.frames.total) {
    const ctx = canvas.getContext("2d");
    const total = (celular && S.frames.totalMobile) || S.frames.total;
    const padrao = celular ? S.frames.mobile : S.frames.desktop;
    const src = (i) => padrao.replace("{n}", String(i + 1).padStart(4, "0"));
    const quadros = new Array(total);
    const momentos = [...cine.querySelectorAll(".momento")];
    let atual = 0, desenhado = -1;

    const carregar = (i) => {
      if (quadros[i]) return quadros[i];
      const img = new Image();
      img.decoding = "async";
      img.src = src(i);
      img.onload = () => { if (Math.round(atual) === i || desenhado === -1) desenhar(i, true); };
      return (quadros[i] = img);
    };
    carregar(0);
    if (!reduzir) {
      const fila = [];
      for (const passo of [8, 4, 2, 1]) for (let i = 0; i < total; i += passo) if (!fila.includes(i)) fila.push(i);
      let k = 0;
      const lote = () => { for (let n = 0; n < 6 && k < fila.length; n++) carregar(fila[k++]); if (k < fila.length) setTimeout(lote, 40); };
      lote();
    }
    const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
    const maisProximo = (i) => { for (let d = 0; d < total; d++) { if (pronto(i - d)) return i - d; if (pronto(i + d)) return i + d; } return -1; };
    function desenhar(i, forcar) {
      const j = maisProximo(i);
      if (j < 0 || (j === desenhado && !forcar)) return;
      const img = quadros[j], cw = canvas.width, ch = canvas.height;
      const escala = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * escala, h = img.naturalHeight * escala;
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      desenhado = j;
    }
    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width === w && canvas.height === h) return; // a barra do navegador só subiu ou desceu
      canvas.width = w; canvas.height = h;
      desenhado = -1; desenhar(Math.round(atual), true);
    };
    const progresso = () => {
      const r = cine.getBoundingClientRect(), curso = cine.offsetHeight - canvas.clientHeight;
      return Math.min(1, Math.max(0, -r.top / (curso || 1)));
    };
    const atualizarMomentos = (p) => {
      for (const m of momentos) {
        const de = parseFloat(m.dataset.de || 0), ate = parseFloat(m.dataset.ate || 1);
        m.classList.toggle("ativo", p >= de && (p < ate || (ate >= 1 && p >= 1)));
      }
      cine.classList.toggle("andou", p > 0.02);
    };
    const quadro = () => {
      const alvo = progresso() * (total - 1);
      atual += (alvo - atual) * 0.14;
      if (Math.abs(alvo - atual) < 0.05) atual = alvo;
      desenhar(Math.round(atual));
      atualizarMomentos(atual / (total - 1));
      requestAnimationFrame(quadro);
    };
    addEventListener("resize", ajustar);
    ajustar();
    if (reduzir) atualizarMomentos(0); else requestAnimationFrame(quadro);
  }

  /* ── Parallax leve ────────────────────────────────────────────────────── */
  const moveis = reduzir || celular ? [] : [...document.querySelectorAll(".arte, [data-parallax]")];
  if (moveis.length) {
    const mover = () => {
      for (const a of moveis) {
        const r = a.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        a.style.transform = `translate3d(0, ${(c * -50).toFixed(1)}px, 0) scale(1.06)`;
      }
      requestAnimationFrame(mover);
    };
    requestAnimationFrame(mover);
  }

  /* ── Topo, menu do celular, botão do WhatsApp ─────────────────────────── */
  const topo = document.querySelector(".topo");
  const whats = document.querySelector(".whats");
  const formEl = document.querySelector(".form");
  let formNaTela = false;
  const limiar = cine ? innerHeight * 0.6 : 120;
  const aoRolar = () => {
    topo && topo.classList.toggle("rolou", scrollY > 40);
    whats && whats.classList.toggle("visivel", scrollY > limiar && !formNaTela);
  };
  if (formEl) new IntersectionObserver(([e]) => { formNaTela = e.isIntersecting; aoRolar(); }).observe(formEl);
  addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  const botaoMenu = document.querySelector(".menu-botao");
  const telaMenu = document.querySelector(".menu-tela");
  if (botaoMenu) botaoMenu.addEventListener("click", () => {
    const aberto = document.body.classList.toggle("menu-aberto");
    botaoMenu.setAttribute("aria-expanded", aberto);
    botaoMenu.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
    telaMenu && telaMenu.setAttribute("aria-hidden", !aberto);
    lenis && (aberto ? lenis.stop() : lenis.start());
  });

  /* ── Transição suave entre páginas ────────────────────────────────────── */
  const temVT = "startViewTransition" in document && CSS.supports("view-transition-name: a");
  if (!temVT && !reduzir) document.querySelectorAll('a[href$=".html"]').forEach((a) => a.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || a.target === "_blank") return;
    e.preventDefault();
    document.body.classList.add("saindo");
    setTimeout(() => (location.href = a.href), 280);
  }));
  addEventListener("pageshow", () => document.body.classList.remove("saindo"));

  /* ── Revelar e ano ────────────────────────────────────────────────────── */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
  }), { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
  document.querySelectorAll(".revelar").forEach((el, i) => { el.style.transitionDelay = `${(i % 3) * 0.08}s`; io.observe(el); });
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ── Aberto agora? (horário de Rio Grande) ────────────────────────────── */
  const status = document.querySelectorAll("[data-aberto]");
  if (status.length) {
    const partes = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", weekday: "short", hour: "numeric", minute: "numeric", hour12: false })
      .formatToParts(new Date()).map((p) => [p.type, p.value]));
    const dia = partes.weekday, min = (parseInt(partes.hour, 10) % 24) * 60 + parseInt(partes.minute, 10);
    const semana = ["Mon", "Tue", "Wed", "Thu", "Fri"].includes(dia);
    let txt, aberto = false;
    if (semana && min >= 480 && min < 1110) { aberto = true; txt = "Aberto agora · fecha às 18h30"; }
    else if (dia === "Sat" && min >= 480 && min < 720) { aberto = true; txt = "Aberto agora · fecha às 12h"; }
    else txt = (semana && min < 480) || (dia === "Sat" && min < 480) ? "Fechado agora · abre às 8h" : dia === "Fri" || dia === "Sat" ? "Fechado agora · abre segunda às 8h" : dia === "Sun" ? "Fechado agora · abre segunda às 8h" : "Fechado agora · abre amanhã às 8h";
    if (dia === "Fri" && min >= 1110) txt = "Fechado agora · abre sábado às 8h";
    status.forEach((el) => { el.textContent = txt; el.classList.toggle("fechado", !aberto); });
  }

  /* ── Formulário → WhatsApp (ou e-mail, se configurado) ───────────────── */
  if (formEl && S.contato) {
    const st = formEl.querySelector(".form-status");
    const botao = formEl.querySelector("button[type=submit]");
    const avisar = (txt, tipo) => { st.textContent = txt; st.className = `form-status campo--inteiro ${tipo || ""}`; };
    formEl.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (formEl.elements._honey.value) return;
      let valido = true;
      formEl.querySelectorAll("[required]").forEach((c) => {
        const ok = c.type === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.value) : c.value.trim().length > 1;
        c.closest(".campo").classList.toggle("erro", !ok);
        if (!ok) valido = false;
      });
      if (!valido) return avisar("Confere os campos destacados.", "falha");
      const dados = Object.fromEntries(new FormData(formEl));
      delete dados._honey;

      if (S.contato.modo === "whatsapp" || !S.contato.email) {
        const num = String((S.whatsapp && S.whatsapp.numero) || "").replace(/\D/g, "");
        const linhas = [(S.whatsapp && S.whatsapp.mensagem) || "Olá, vim pelo site.", "", `Nome: ${dados.nome}`, `Carro: ${dados.carro}`,
          dados.servico ? `Serviço: ${dados.servico}` : "", dados.mensagem ? `Detalhes: ${dados.mensagem}` : ""].filter((l, i) => l || i === 1);
        window.open(`https://wa.me/${num}?text=${encodeURIComponent(linhas.join("\n"))}`, "_blank", "noopener");
        return avisar("Abrimos o WhatsApp com a tua mensagem. É só tocar em enviar.", "ok");
      }

      const assunto = S.contato.assunto || `Novo contato pelo site ${S.nome || ""}`;
      const url = S.contato.web3formsChave ? "https://api.web3forms.com/submit" : `https://formsubmit.co/ajax/${encodeURIComponent(S.contato.email)}`;
      const corpo = S.contato.web3formsChave
        ? { access_key: S.contato.web3formsChave, subject: assunto, from_name: S.nome, ...dados }
        : { _subject: assunto, _template: "table", _captcha: "false", ...dados };
      botao.disabled = true; avisar("Enviando…");
      try {
        const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(corpo) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.success === false || j.success === "false") throw new Error(j.message || r.status);
        formEl.reset(); avisar("Recebemos teu contato. Em breve a gente fala contigo.", "ok");
      } catch (e) {
        avisar("Não foi possível enviar agora. Chama a gente no WhatsApp.", "falha");
      } finally { botao.disabled = false; }
    });
  }
})();
