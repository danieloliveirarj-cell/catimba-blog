/**
 * Quem assina no blog (24/12): um .md por pessoa em autores/ do repositório do conteúdo, com a foto ao lado. A página mora em
 * /blog/autor-<slug> (um nível só, como o artigo: a borda não muda). `rascunho: true` = a pessoa ainda não aprovou: fica fora do ar.
 * Vai copiado, sem mudar um byte, pro repositório do conteúdo, como o validar.mjs.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { furosDaMarca, textoDoHtml } from "./guarda.mjs";
import { artigoParaHtml } from "./markdown.mjs";
import { lerFrontmatter, tamanhoImagem } from "./validar.mjs";

const CAMPOS = ["nome", "slug", "cargo", "bio", "atualizado", "rascunho"];
const FOTO = { lado: 320, bytes: 150 * 1024 };
/** Perfis que a página mostra: campo do frontmatter → nome e endereço aceito. */
export const REDES = {
  instagram: ["Instagram", /^https:\/\/www\.instagram\.com\/[\w.]+\/$/],
  linkedin: ["LinkedIn", /^https:\/\/www\.linkedin\.com\/in\/[\w%-]+\/$/],
  youtube: ["YouTube", /^https:\/\/www\.youtube\.com\/@[\w.-]+$/],
};
export const paginaDoAutor = (slug) => `autor-${slug}`;

/** Lê e valida um perfil. { autor } ou { erros: [texto] }. */
export function lerAutor(arquivo, dir) {
  const texto = readFileSync(path.join(dir, arquivo), "utf8");
  const fm = lerFrontmatter(texto);
  if (!fm) return { erros: ["falta o frontmatter (bloco entre --- no começo do arquivo)"] };
  const { meta, corpo } = fm;
  const erros = CAMPOS.filter((c) => !meta[c]).map((c) => `falta o campo "${c}"`);
  if (meta.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(meta.slug)) erros.push(`slug "${meta.slug}" inválido: só a-z, 0-9 e hífen`);
  if (meta.slug && `${meta.slug}.md` !== arquivo) erros.push(`o arquivo tem que se chamar ${meta.slug}.md`);
  if (meta.nome && meta.nome.length > 45) erros.push("nome com mais de 45 caracteres");
  if (meta.bio && (meta.bio.length < 50 || meta.bio.length > 160)) erros.push(`bio com ${meta.bio.length} caracteres (50 a 160)`);
  if (meta.atualizado && !/^\d{4}-\d{2}-\d{2}$/.test(meta.atualizado)) erros.push(`"atualizado" no formato AAAA-MM-DD`);
  if (meta.rascunho && !["true", "false"].includes(meta.rascunho)) erros.push(`"rascunho" é true ou false`);
  for (const [c, [nome, re]] of Object.entries(REDES)) if (meta[c] && !re.test(meta[c])) erros.push(`endereço do ${nome} fora do formato: ${meta[c]}`);
  if (meta.foto) {
    const f = path.join(dir, meta.foto);
    if (meta.foto !== `autor-${meta.slug}.webp` || !existsSync(f)) erros.push(`a foto tem que ser autor-${meta.slug}.webp, na pasta autores`);
    else {
      const t = tamanhoImagem(readFileSync(f));
      if (!t || t.largura !== t.altura || t.largura < FOTO.lado) erros.push(`a foto tem que ser quadrada, com ${FOTO.lado} px ou mais`);
      if (statSync(f).size > FOTO.bytes) erros.push(`foto acima de ${FOTO.bytes / 1024} KB`);
    }
  }
  if (!corpo.trim()) erros.push("o perfil está sem texto");
  const { html, erros: deMidia } = artigoParaHtml(corpo);
  erros.push(...deMidia);
  const vistos = new Set();
  for (const f of [...furosDaMarca(texto), ...furosDaMarca(textoDoHtml(html).replace(/[*_`~]/g, ""))]) {
    if (vistos.has(f.trecho)) continue;
    vistos.add(f.trecho);
    erros.push(`"${f.trecho}" (${f.regra}) não pode no blog`);
  }
  if (erros.length) return { erros };
  const redes = Object.entries(REDES).filter(([c]) => meta[c]).map(([c, [nome]]) => ({ nome, url: meta[c] }));
  return { autor: { nome: meta.nome, slug: meta.slug, pagina: paginaDoAutor(meta.slug), cargo: meta.cargo, bio: meta.bio, foto: meta.foto || null, atualizado: meta.atualizado, rascunho: meta.rascunho === "true", redes, html } };
}

/** A pasta inteira: { lista (por nome), rejeitados: [{ arquivo, erros }] }. Sem a pasta = ninguém. */
export function lerAutores(dir) {
  const lista = [], rejeitados = [];
  if (!existsSync(dir)) return { lista, rejeitados };
  for (const arquivo of readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "README.md").sort()) {
    const r = lerAutor(arquivo, dir);
    if (r.erros) rejeitados.push({ arquivo, erros: r.erros });
    else lista.push(r.autor);
  }
  return { lista: lista.sort((a, b) => a.nome.localeCompare(b.nome)), rejeitados };
}
