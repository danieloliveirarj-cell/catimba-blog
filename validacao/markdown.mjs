/**
 * Markdown do blog → HTML, sem dependência: TODO o texto é escapado antes de virar tag, então HTML cru no .md sai como
 * texto (nunca <script>, <iframe>, onerror…). Só o que o README do blog promete: ## e ### (o # vira ##: o H1 é o
 * título do artigo), parágrafo, lista com - ou 1., citação com >, linha com ---, **negrito**, *itálico*, `código` e
 * [link](endereço). Link só http(s), caminho do site (/…) ou #âncora; link pra fora abre em aba nova com rel="noopener".
 * Duas convenções de página (pedido da revisão, 29/10): a seção "## Perguntas frequentes" vira cards (cada ### + resposta)
 * e sai também como FAQPage; o último parágrafo que é só um link vira o botão de chamada (.blog-botao).
 * Mídia no meio do texto (23/12), sempre sozinha no parágrafo: [Título](link de vídeo do YouTube) vira o vídeo (.blog-video: a
 * capa parada; o player só entra no toque, Blog.tsx; sem JS é o link) e ![descrição](arquivo.jpg) vira a imagem (.blog-imagem),
 * se o `imagem` de quem chama achar o arquivo. Fora do formato vira `erros`, nunca uma página pela metade.
 * Tabela (23/12): linhas com | … |, a 2ª só com traços (|---|---|). Vira .blog-tabela, que rola sozinha na tela estreita.
 */
// U+E000 é o marcador interno de código e link (inline): no texto, vira entidade
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/\uE000/g, "&#xE000;");
const HOST_DO_SITE = /^https?:\/\/(?:www\.)?catimbascores\.com\.br(?:[/?#]|$)/i;
// sem retrocesso (01/11): texto do link sem [ ] e endereço sem ( ) nem espaço — cada tentativa para no próximo colchete ou
// parêntese, então 150 mil "[" custam linear e não quadrático (a validação roda síncrona na carga do servidor)
const LINK = /\[([^[\]]+)\]\(([^()\s]+)\)/g;
const FAQ = /^perguntas frequentes$/i;

function link(texto, url, classe = "") {
  const u = url.replace(/&amp;/g, "&");
  const c = classe ? ` class="${classe}"` : "";
  if (/^https?:\/\//i.test(u)) {
    return HOST_DO_SITE.test(u) ? `<a${c} href="${esc(u)}">${texto}</a>` : `<a${c} href="${esc(u)}" target="_blank" rel="nofollow ugc noopener">${texto}</a>`;
  }
  // caminho do site: "/" seguido de algo que não é "/" nem "\" (o navegador lê "//x" e "/\x" como outro domínio)
  if (/^\/(?![/\\])|^#/.test(u)) return `<a${c} href="${esc(u)}">${texto}</a>`;
  return texto;
}

// negrito e itálico sem * dentro: a busca para no próximo *, nunca volta (linear)
const enfase = (s) => s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*\w])\*(?!\s)([^*]+)\*(?!\w)/g, "$1<em>$2</em>");

// ── vídeo e imagem ──
const HOST_YT = /^https?:\/\/(?:(?:www\.|m\.)?youtube\.com|youtu\.be)\//i;
// só o endereço de um vídeo; canal, playlist e busca seguem link comum
const VIDEO = /^https?:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch|shorts|embed|live)(?=[/?#]|$)|youtu\.be\/)/i;
const ID_YT = "[\\w-]{11}(?![\\w-])";
const PARTES = [new RegExp(`^/watch/?\\?(?:[^#]*&)?v=(${ID_YT})`), new RegExp(`^/(shorts)/(${ID_YT})`)];
/** Endereço de vídeo do YouTube: { id, vertical }; endereço de vídeo sem um id de 11 caracteres: { erro }; outro link: null. */
export function videoDoYoutube(url) {
  if (!VIDEO.test(url)) return null;
  const curto = new RegExp(`^https?://youtu\\.be/(${ID_YT})`, "i").exec(url);
  if (curto) return { id: curto[1], vertical: false };
  const resto = url.replace(HOST_YT, "/");
  const [w, sh] = PARTES.map((re) => re.exec(resto));
  if (w) return { id: w[1], vertical: false };
  return sh ? { id: sh[2], vertical: true } : { erro: `"${url}" não é o endereço de um vídeo do YouTube (use youtube.com/watch?v=…, youtu.be/… ou youtube.com/shorts/…)` };
}
/** O texto sem os endereços de vídeo: o id é sorteado e pode formar uma palavra proibida (guarda.mjs) por acaso. */
export const semEnderecoDeVideo = (texto) => texto.replace(/https?:\/\/[^\s()]+/g, (u) => (videoDoYoutube(u)?.id ? "video" : u));
export const miniaturaDe = (id) => `yt-${id}.jpg`;

const SO_LINK = /^\[([^[\]]+)\]\(([^()\s]+)\)$/;
const SO_IMAGEM = /^!\[([^[\]]*)\]\(([^()\s]*)\)$/;
const IMAGEM_SOLTA = /!\[[^[\]]*\]\([^()\n]*/;
export const LARGURAS_IMAGEM = [600, 900, 1200];
const TAMANHOS_IMAGEM = "(min-width: 672px) 640px, calc(100vw - 32px)";

function videoHtml(titulo, v, temMiniatura) {
  const img = temMiniatura ? `<img src="/blog/capa/${miniaturaDe(v.id)}" alt="" width="${v.vertical ? 720 : 1280}" height="${v.vertical ? 1280 : 720}" loading="lazy">` : "";
  const url = `https://www.youtube.com/${v.vertical ? "shorts/" : "watch?v="}${v.id}`;
  return `<figure class="blog-video${v.vertical ? " blog-video-vertical" : ""}"><a href="${url}" data-video="${v.id}" aria-label="Assistir ao vídeo: ${esc(textoPuro(titulo))}" target="_blank" rel="nofollow noopener">${img}<span aria-hidden="true"></span></a>` +
    `<figcaption>${inline(titulo)}</figcaption></figure>`;
}
function imagemHtml(alt, arquivo, m) {
  const fontes = m.capas ? Object.entries(m.capas).map(([f, nomes]) => `<source type="image/${f}" srcset="${nomes.map((n, i) => `/blog/capa/${n} ${LARGURAS_IMAGEM[i]}w`).join(", ")}" sizes="${TAMANHOS_IMAGEM}">`).join("") : "";
  return `<p class="blog-imagem${m.altura > m.largura ? " blog-imagem-alta" : ""}"><picture>${fontes}<img src="/blog/capa/${arquivo}" alt="${alt}" width="${m.largura}" height="${m.altura}" loading="lazy"></picture></p>`;
}
/** Parágrafo só de mídia → o bloco dela; outro parágrafo: null. `midia` junta videos, imagens e erros do artigo. */
function blocoDeMidia(fonte, midia) {
  const im = SO_IMAGEM.exec(fonte);
  if (im) {
    const alt = im[1].trim();
    if (!alt) midia.erros.push(`imagem "${textoPuro(im[2])}" sem descrição: escreva o que ela mostra entre os colchetes, ![descrição](arquivo.jpg)`);
    const m = midia.imagem(textoPuro(im[2]));
    if (m?.erro) midia.erros.push(m.erro);
    if (!alt || !m || m.erro) return null;
    midia.imagens.push(im[2]);
    return { tipo: "imagem", fonte: "", html: imagemHtml(alt, im[2], m) };
  }
  const l = SO_LINK.exec(fonte);
  const v = l && videoDoYoutube(l[2].replace(/&amp;/g, "&"));
  if (!v) return null;
  if (v.erro) return midia.erros.push(v.erro), null;
  midia.videos.push(v);
  return { tipo: "video", fonte: "", html: videoHtml(l[1], v, midia.temMiniatura(v.id)) };
}

// recebe o texto JÁ escapado; código e link viram marcador antes do negrito/itálico (que nunca entra num href)
function inline(t) {
  const guardados = [];
  const guardar = (html) => `\uE000${guardados.push(html) - 1}\uE000`;
  let s = t.replace(/`([^`]+)`/g, (_m, c) => guardar(`<code>${c}</code>`));
  s = s.replace(LINK, (_m, txt, url) => guardar(link(enfase(txt), url)));
  return enfase(s).replace(/\uE000(\d+)\uE000/g, (_m, i) => guardados[i]);
}

// texto puro (FAQPage): sem marcação de markdown e sem as entidades do escape
const textoPuro = (t) =>
  t.replace(LINK, "$1").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/`([^`]+)`/g, "$1")
    .replace(/&#xE000;/g, "\uE000").replace(/&#124;/g, "|").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

// "## Título ##" sem regex com .+? (o "\s*#*$" voltava a cada letra): corta os # e espaços do fim à mão
function titulo(l) {
  const m = /^(#{1,3})[ \t]+(\S.*)$/.exec(l);
  if (!m) return null;
  let fim = m[2].length;
  while (fim > 0 && m[2][fim - 1] === "#") fim--;
  while (fim > 0 && (m[2][fim - 1] === " " || m[2][fim - 1] === "\t")) fim--;
  const texto = fim ? m[2].slice(0, fim) : m[2].trimEnd();
  return [l, m[1], texto];
}

const LISTA = { ul: /^\s*[-*]\s+(.*)$/, ol: /^\s*\d+[.)]\s+(.*)$/ };

// ── tabela ── células entre barras; \| é a barra no texto
const LINHA_TABELA = /^\s*\|/;
const celulas = (l) => l.trim().replace(/\\\|/g, "&#124;").replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
const ehDivisoria = (l) => LINHA_TABELA.test(l ?? "") && celulas(l).every((c) => /^:?-+:?$/.test(c));
/** Cabeçalho e linhas → { fonte, html }. 1ª coluna sem título no cabeçalho = nome de cada linha (<th scope="row">). Linha com menos ou mais
 *  colunas que o cabeçalho é erro: a célula iria para baixo do título errado. */
function tabela(cab, linhas, midia) {
  for (const l of linhas) if (l.length !== cab.length) midia.erros.push(`tabela com linha de ${l.length} colunas e cabeçalho de ${cab.length}: "${textoPuro(l.join(" | ")).slice(0, 60)}"`);
  const nomeDaLinha = !cab[0];
  const topo = cab.map((c) => (c ? `<th scope="col">${inline(c)}</th>` : "<td></td>")).join("");
  const corpo = linhas.map((l) => `<tr>${l.map((c, i) => (i === 0 && nomeDaLinha ? `<th scope="row">${inline(c)}</th>` : `<td>${inline(c)}</td>`)).join("")}</tr>`).join("");
  return {
    tipo: "tabela",
    fonte: linhas.map((l) => l.join(", ")).join("; "),
    html: `<div class="blog-tabela" role="region" aria-label="Tabela" tabindex="0"><table><thead><tr>${topo}</tr></thead><tbody>${corpo}</tbody></table></div>`,
  };
}

// blocos: { tipo: "h"|"p"|"ul"|"ol"|"cit"|"hr"|"tabela", nivel?, fonte (texto escapado), html }
function blocos(md, midia) {
  const naoSolta = (t) => IMAGEM_SOLTA.test(t.replace(/`[^`]+`/g, "")) && midia.erros.push(`imagem fora do formato: ${textoPuro(IMAGEM_SOLTA.exec(t.replace(/`[^`]+`/g, ""))[0]).slice(0, 80)}… Use ![descrição](arquivo.jpg) sozinha, com uma linha em branco antes e outra depois, e nome de arquivo sem espaço`);
  const linhas = esc(md.replace(/\r\n?/g, "\n")).split("\n");
  const out = [];
  let par = [];
  const fecharPar = () => {
    const fonte = par.join(" ");
    par = [];
    if (!fonte) return;
    const m = blocoDeMidia(fonte, midia);
    if (!m && !SO_IMAGEM.test(fonte)) naoSolta(fonte);
    out.push(m ?? { tipo: "p", fonte, html: `<p>${inline(fonte)}</p>` });
  };
  for (let i = 0; i < linhas.length; i++) {
    const l = linhas[i];
    const tit = titulo(l);
    if (!l.trim()) fecharPar();
    else if (tit) {
      fecharPar();
      const n = Math.max(2, tit[1].length);
      out.push({ tipo: "h", nivel: n, fonte: tit[2], html: `<h${n}>${inline(tit[2])}</h${n}>` });
    } else if (/^\s*(?:-{3,}|\*{3,})\s*$/.test(l)) {
      fecharPar();
      out.push({ tipo: "hr", fonte: "", html: "<hr>" });
    } else if (LINHA_TABELA.test(l)) {
      fecharPar();
      const ls = [];
      while (i < linhas.length && LINHA_TABELA.test(linhas[i])) ls.push(linhas[i++]);
      i--;
      if (ls.length > 2 && ehDivisoria(ls[1])) out.push(tabela(celulas(ls[0]), ls.slice(2).map(celulas), midia));
      else {
        midia.erros.push(`tabela fora do formato: "${textoPuro(ls[0]).slice(0, 60)}". Use o cabeçalho, uma linha |---|---| e as linhas embaixo, todas com | no começo`);
        out.push({ tipo: "p", fonte: ls.join(" "), html: `<p>${inline(ls.join(" "))}</p>` });
      }
    } else if (/^&gt;\s?/.test(l)) {
      fecharPar();
      const cit = [];
      while (i < linhas.length && /^&gt;\s?/.test(linhas[i])) cit.push(linhas[i++].replace(/^&gt;\s?/, ""));
      i--;
      out.push({ tipo: "cit", fonte: cit.join(" "), html: `<blockquote><p>${inline(cit.join(" "))}</p></blockquote>` });
    } else if (LISTA.ul.test(l) || LISTA.ol.test(l)) {
      fecharPar();
      const tipo = LISTA.ul.test(l) ? "ul" : "ol";
      const itens = [];
      while (i < linhas.length && LISTA[tipo].test(linhas[i])) itens.push(LISTA[tipo].exec(linhas[i++])[1]);
      i--;
      out.push({ tipo, fonte: itens.join(" "), html: `<${tipo}>${itens.map((x) => `<li>${inline(x)}</li>`).join("")}</${tipo}>` });
    } else par.push(l.trim());
  }
  fecharPar();
  for (const b of out) if (["h", "ul", "ol", "cit", "tabela"].includes(b.tipo)) naoSolta(b.fonte);
  return out;
}

// "## Perguntas frequentes": cada ### abre um card; o que vem até o próximo ### (ou ##) é a resposta
function secaoFaq(bs, i, faq) {
  const titulo = bs[i];
  const cards = [];
  let j = i + 1;
  for (; j < bs.length && !bs[j].cta && !(bs[j].tipo === "h" && bs[j].nivel === 2); j++) {
    if (bs[j].tipo === "h") cards.push({ pergunta: bs[j], resposta: [] });
    else cards.at(-1)?.resposta.push(bs[j]);
  }
  for (const c of cards) faq.push({ pergunta: textoPuro(c.pergunta.fonte), resposta: c.resposta.map((b) => textoPuro(b.fonte)).filter(Boolean).join(" ") });
  const html =
    `<section class="blog-faq" aria-labelledby="perguntas-frequentes"><h2 id="perguntas-frequentes">${inline(titulo.fonte)}</h2>` +
    `<div class="blog-faq-cards">${cards.map((c) => `<div class="blog-faq-card"><h3>${inline(c.pergunta.fonte)}</h3>${c.resposta.map((b) => b.html).join("")}</div>`).join("")}</div></section>`;
  return { html, fim: j };
}

/** { html, faq: [{ pergunta, resposta }], videos: [{ id, vertical }], imagens: [arquivo], erros: [texto] } do corpo do artigo.
 *  `imagem(arquivo)` → { largura, altura, capas } ou { erro } (validar.mjs); `temMiniatura(id)` = a capa do vídeo está na pasta. */
export function artigoParaHtml(md, { imagem = (a) => ({ erro: `imagem "${a}" não está na pasta do artigo` }), temMiniatura = () => false } = {}) {
  const midia = { videos: [], imagens: [], erros: [], imagem, temMiniatura };
  const bs = blocos(md, midia);
  const ultimo = bs.at(-1);
  const soLink = ultimo?.tipo === "p" && SO_LINK.exec(ultimo.fonte);
  if (soLink) {
    const a = link(inline(soLink[1]), soLink[2], "blog-botao");
    // `cta`: fecha a seção de perguntas, senão o botão cairia dentro do último cartão (8 de 15 artigos, 23/12)
    if (a.startsWith("<a")) Object.assign(ultimo, { cta: true, html: `<p class="blog-cta">${a}</p>` });
  }
  const faq = [];
  const html = [];
  for (let i = 0; i < bs.length; i++) {
    if (bs[i].tipo === "h" && bs[i].nivel === 2 && FAQ.test(textoPuro(bs[i].fonte).trim())) {
      const s = secaoFaq(bs, i, faq);
      html.push(s.html);
      i = s.fim - 1;
    } else html.push(bs[i].html);
  }
  return { html: html.join("\n"), faq, videos: midia.videos, imagens: midia.imagens, erros: midia.erros };
}

export const markdownParaHtml = (md) => artigoParaHtml(md).html;
