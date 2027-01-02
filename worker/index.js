// Roda em três casos:
// 1. Vídeos (/video/...): entrega o vídeo em pedaços quando o navegador pede (cabeçalho Range).
//    O iPhone só toca vídeo assim; sem isso o vídeo não aparece no Safari.
// 2. Endereço que não é um arquivo do site (ex.: "/" ou "/casa-lenho/"):
//    abre o index.html da pasta, como o GitHub Pages fazia.
// 3. Página inicial ("/"): quem não lê português vai para a versão em inglês (/en/).
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/video/")) return video(request, env, url);
    if (url.pathname === "/") return inicial(request, env, url);
    if (!url.pathname.endsWith("/")) {
      const pasta = await env.ASSETS.fetch(new URL(url.pathname + "/index.html", url));
      if (pasta.ok) return Response.redirect(url.origin + url.pathname + "/" + url.search, 301);
      return env.ASSETS.fetch(request);
    }
    return env.ASSETS.fetch(new URL(url.pathname + "index.html", url), request);
  },
};

async function inicial(request, env, url) {
  if (querIngles(request, url)) {
    return new Response(null, {
      status: 302,
      // url.search mantém o que veio depois do "?" (ex.: utm de campanhas)
      headers: { Location: "/en/" + url.search, "Cache-Control": "private, no-store", Vary: "Accept-Language, Cookie" },
    });
  }
  const pagina = await env.ASSETS.fetch(new URL("/index.html", url), request);
  const resposta = new Response(pagina.body, pagina);
  resposta.headers.set("Vary", "Accept-Language, Cookie");
  return resposta;
}

// Decide o idioma da página inicial. Na dúvida, português.
function querIngles(request, url) {
  // 1º: a escolha feita no botão PT | EN
  const escolha = /(?:^|;\s*)idioma=(pt|en)\b/.exec(request.headers.get("Cookie") || "");
  if (escolha) return escolha[1] === "en";
  // 2º: clique em anúncio do Google continua na página do anúncio, em português
  if (["gclid", "gbraid", "wbraid"].some((p) => url.searchParams.has(p))) return false;
  // 3º: robôs (Google, prévia do WhatsApp...) veem sempre o português; o /en/ eles acham pelo hreflang
  if (/bot|crawl|spider|facebookexternalhit|whatsapp\/|google-|lighthouse/i.test(request.headers.get("User-Agent") || "")) return false;
  // 4º: os idiomas do navegador. Se o português está na lista, a pessoa lê português
  const idiomas = (request.headers.get("Accept-Language") || "").toLowerCase().split(",").map((i) => i.trim().split(";")[0]).filter((i) => i && i !== "*");
  return idiomas.length > 0 && !idiomas.some((i) => i === "pt" || i.startsWith("pt-"));
}

async function video(request, env, url) {
  // Pede o arquivo inteiro, sem Range e sem If-None-Match, e recorta aqui
  const arquivo = await env.ASSETS.fetch(new URL(url.pathname, url));
  if (!arquivo.ok) return arquivo;

  const cabecalhos = new Headers(arquivo.headers);
  cabecalhos.set("Accept-Ranges", "bytes");
  cabecalhos.set("Cache-Control", "public, max-age=86400");
  cabecalhos.delete("Content-Encoding");

  const pedido = request.headers.get("Range");
  const m = pedido && /^bytes=(\d*)-(\d*)$/.exec(pedido.trim());
  if (request.method === "HEAD" && !m) {
    return new Response(null, { status: 200, headers: cabecalhos });
  }
  if (!m) return new Response(arquivo.body, { status: 200, headers: cabecalhos });

  const dados = await arquivo.arrayBuffer();
  const total = dados.byteLength;
  let inicio, fim;
  if (m[1] === "") {               // "bytes=-500": os últimos 500 bytes
    inicio = Math.max(0, total - Number(m[2]));
    fim = total - 1;
  } else {
    inicio = Number(m[1]);
    fim = m[2] === "" ? total - 1 : Math.min(Number(m[2]), total - 1);
  }
  if (!(inicio <= fim) || inicio >= total) {
    cabecalhos.set("Content-Range", `bytes */${total}`);
    cabecalhos.delete("Content-Length");
    return new Response(null, { status: 416, headers: cabecalhos });
  }
  cabecalhos.set("Content-Range", `bytes ${inicio}-${fim}/${total}`);
  cabecalhos.set("Content-Length", String(fim - inicio + 1));
  const corpo = request.method === "HEAD" ? null : dados.slice(inicio, fim + 1);
  return new Response(corpo, { status: 206, headers: cabecalhos });
}
