// Só roda quando o endereço não é um arquivo do site (ex.: "/" ou "/casa-lenho/").
// Abre o index.html da pasta, como o GitHub Pages fazia.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.endsWith("/")) {
      const pasta = await env.ASSETS.fetch(new URL(url.pathname + "/index.html", url));
      if (pasta.ok) return Response.redirect(url.origin + url.pathname + "/" + url.search, 301);
      return env.ASSETS.fetch(request);
    }
    return env.ASSETS.fetch(new URL(url.pathname + "index.html", url), request);
  },
};
