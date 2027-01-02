// Gera a versão em inglês do site (pasta site/en/) a partir das páginas em português.
//
// Como usar, depois de mudar um texto em português:
//   1. node ingles/gerar.mjs
//   2. Se aparecer "SEM TRADUÇÃO", coloque o texto em ingles/paginas.txt (ou simulador.txt) e rode de novo.
// Nos .txt: uma linha em português, a linha de baixo em inglês, e uma linha vazia entre os pares.
// Não edite os arquivos de site/en/ direto: eles são refeitos do zero toda vez.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
const SITE = join(AQUI, "..", "site");
const PAGINAS = {
  "index.html": "index.html",
  "modelos.html": "templates.html",
  "recursos.html": "features.html",
  "pacotes.html": "pricing.html",
  "como-funciona.html": "how-it-works.html",
  "sobre.html": "about.html",
  "contato.html": "contact.html",
  "privacidade.html": "privacy.html",
  "simulador/index.html": "simulator/index.html",
};
const WHATS = "https://wa.me/5553991250329?text=" + encodeURIComponent("Hi, Nycolle! I found your website and I'd like a quote.");
const WHATS_SIM = "https://wa.me/5553991250329?text=" + encodeURIComponent("Hi, Nycolle! I used the simulator and I'd like a website for my industry.");

const ler = (c) => readFileSync(c, "utf8").replace(/\r\n/g, "\n");
function dicionario(arquivo) {
  const mapa = new Map();
  for (const bloco of ler(join(AQUI, arquivo)).trim().split(/\n\s*\n/)) {
    const linhas = bloco.split("\n").filter((l) => !l.startsWith("##"));
    if (!linhas.length) continue;
    if (linhas.length !== 2) throw new Error(`${arquivo}: cada par precisa de 2 linhas:\n${bloco}`);
    if (mapa.has(linhas[0].trim()) && mapa.get(linhas[0].trim()) !== linhas[1].trim()) throw new Error("Repetido: " + linhas[0]);
    mapa.set(linhas[0].trim(), linhas[1].trim());
  }
  return mapa;
}
const paginas = dicionario("paginas.txt");
const simulador = dicionario("simulador.txt");
const faltando = new Map();

function traduzir(texto, onde, dic = paginas) {
  const limpo = texto.replace(/\s+/g, " ").trim();
  if (!/[A-Za-zÀ-ú]{2}/.test(limpo.replace(/&\w+;/g, ""))) return texto.replace(/(R\$ [\d.]+),00/g, "$1");
  const ingles = dic.get(limpo) ?? paginas.get(limpo);
  if (ingles === undefined) {
    faltando.set(limpo, onde);
    return texto;
  }
  return texto.match(/^\s*/)[0] + ingles + texto.match(/\s*$/)[0];
}

const ATRIBUTOS = ["alt", "aria-label", "title", "placeholder", "data-legenda", "data-alt", "data-produto"];
const CAMINHOS = ["href", "src", "srcset", "poster", "data-foto", "action"];

// "../modelos.html#x" visto de simulador/ -> endereço certo visto de en/simulator/
function caminho(valor, daPasta, paraCima) {
  if (/^(https?:|mailto:|#|\/)/.test(valor)) {
    if (valor.includes("wa.me/") && valor.includes("simulador")) return WHATS_SIM;
    return valor.includes("wa.me/") ? WHATS : valor;
  }
  const [, arq, resto] = /^([^?#]*)(.*)$/.exec(valor);
  const partes = (daPasta + arq).split("/");
  const limpo = [];
  for (const p of partes) p === ".." ? limpo.pop() : limpo.push(p);
  let alvo = limpo.join("/");
  const pagina = alvo === "" || alvo.endsWith("/") ? alvo + "index.html" : alvo;
  if (PAGINAS[pagina]) {
    const en = PAGINAS[pagina].replace(/index\.html$/, "");
    return (paraCima.slice(3) + en || "./") + resto;
  }
  return paraCima + alvo + resto;
}

function traduzirJson(v, onde, chave = "") {
  if (Array.isArray(v)) return v.map((x) => traduzirJson(x, onde));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, traduzirJson(x, onde, k)]));
  return ["name", "text", "description"].includes(chave) ? traduzir(v, onde) : v;
}

function gerarPagina(pt, en) {
  const pasta = pt.includes("/") ? "simulador/" : "";
  const paraCima = pasta ? "../../" : "../";
  const urlPt = "https://sounyweb.com.br/" + pt.replace(/index\.html$/, "");
  const urlEn = "https://sounyweb.com.br/en/" + en.replace(/index\.html$/, "");
  const dic = pasta ? simulador : paginas;
  let html = ler(join(SITE, pt)).replace(/<!--[\s\S]*?-->\n?/g, "");

  // Páginas que só existem em português (uma por ramo e a de Rio Grande): os links saem
  html = html
    .replace(/<nav aria-label="Sites por ramo[^"]*rodapé">[\s\S]*?<\/nav>\s*/g, "")
    .replace(/<ul class="ramos">[\s\S]*?<\/ul>\s*/g, "")
    .replace(/ *<li><a href="(site-para-|criacao-de-sites-)[^>]*>[^<]*<\/a><\/li>\n/g, "")
    .replace(/ <a href="site-para-[^>]*>[^<]*<\/a>/g, "")
    .replace(/<a href="criacao-de-sites-[^>]*>[^<]*<\/a> · /g, "")
    // Troca de idioma: agora o inglês é o atual
    .replace(/<div class="idioma">.*?<\/div>/, "@@0@@")
    .replace('property="og:locale" content="pt_BR"', 'property="og:locale" content="en_US"');

  // JSON-LD (dados para o Google)
  html = html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (_, a, j, b) => {
    const d = traduzirJson(JSON.parse(j), pt);
    for (const n of d["@graph"] ?? []) {
      if (n["@type"] === "WebSite") Object.assign(n, { "@id": urlEn + "#website", url: urlEn, inLanguage: "en" });
      if (n.areaServed) n.areaServed = "Worldwide";
    }
    if (d["@type"] === "FAQPage") d.inLanguage = "en";
    return a + "\n" + JSON.stringify(d, null, 2) + "\n" + b;
  });

  // Separa em etiquetas e textos. O conteúdo de <script> passa direto
  html = html.replace(/(<script\b[\s\S]*?<\/script>)|(<[^>]+>)|([^<]+)/g, (tudo, script, tag, texto) => {
    if (texto) return traduzir(texto, pt, dic);
    const alvo = script ? /^<script[^>]*>/.exec(script)[0] : tag;
    let novo = alvo.replace(/([\w-]+)="([^"]*)"/g, (todo, nome, valor) => {
      if (ATRIBUTOS.includes(nome)) return `${nome}="${traduzir(valor, pt, dic)}"`;
      if (CAMINHOS.includes(nome)) return `${nome}="${caminho(valor, pasta, paraCima)}"`;
      if (nome === "content" && /(name="description"|og:title|og:description)/.test(alvo)) return `content="${traduzir(valor, pt, dic)}"`;
      return todo;
    });
    return script ? novo + script.slice(alvo.length) : novo;
  });

  html = html
    .replace('<html lang="pt-BR"', `<html lang="en" data-raiz="${paraCima}"`)
    .replace(`rel="canonical" href="${urlPt}"`, `rel="canonical" href="${urlEn}"`)
    .replace(`property="og:url" content="${urlPt}"`, `property="og:url" content="${urlEn}"`)
    .replace("@@0@@", `<div class="idioma"><a href="${paraCima}${pt.replace(/index\.html$/, "")}" hreflang="pt-BR" lang="pt-BR" data-idioma="pt" aria-label="Versão em português">PT</a><span aria-current="true">EN</span></div>`)
    .replace(/(<!DOCTYPE html>\n)/i, "$1<!-- Página gerada por ingles/gerar.mjs a partir de site/" + pt + ". Não edite aqui: mude o português e rode o gerador. -->\n");
  if (pasta) {
    // O número pode ser de qualquer país
    html = html.replace('inputmode="tel" maxlength="16"', 'inputmode="tel" maxlength="20"')
      .replace(/src="[^"]*simulador\/ramos\.js"/, 'src="ramos.js"');
  }
  salvar(en, html);
}

function salvar(nome, texto) {
  const destino = join(SITE, "en", nome);
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, texto);
}

// Os textos dos ramos do simulador
function gerarRamos() {
  const janela = {};
  new Function("window", ler(join(SITE, "simulador/ramos.js")))(janela);
  const andar = (v, chave = "") => {
    if (Array.isArray(v)) return v.map((x) => andar(x, chave));
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, andar(x, k)]));
    if (chave === "foto") return v.startsWith("../") ? "../../" + v.slice(3) : "../../simulador/" + v;
    if (["icone", "estilo", "principal", "destaque"].includes(chave)) return v;
    return traduzir(v, "simulador/ramos.js", simulador);
  };
  salvar("simulator/ramos.js", "// Gerado por ingles/gerar.mjs a partir de site/simulador/ramos.js. Não edite aqui.\nwindow.RAMOS = " + JSON.stringify(andar(janela.RAMOS), null, 2) + ";\n");
}

for (const [pt, en] of Object.entries(PAGINAS)) gerarPagina(pt, en);
gerarRamos();

if (faltando.size) {
  console.log(`SEM TRADUÇÃO (${faltando.size}):`);
  for (const [texto, onde] of faltando) console.log(`[${onde}] ${texto}`);
  process.exitCode = 1;
} else console.log("Pronto: versão em inglês gerada em site/en/, sem textos faltando.");
