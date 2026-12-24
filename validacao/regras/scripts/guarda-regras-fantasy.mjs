#!/usr/bin/env node
// Guarda das regras do Fantasy em texto (comojogar-1511, 15/11): todo texto de regra do Fantasy (capitão, vice, reserva, reserva
// de ouro, desempate, "um gol vale…") e todo multiplicador escrito ("1,5×", "×1,25", "1,5 vez", "50% a mais", "×2") moram em
// UM arquivo, packages/eco/src/regras-fantasy.js, que monta os números a partir de MULT_CAPITAO/MULT_VICE e da tabela de scouts.
// Fora dele a guarda falha: quem precisa do texto importa de lá. Comentário de código não conta (o código é lido como o JS lê:
// string com " // " e linha de template começando com "*" contam como texto).
// Blog (conteudo/) e o documento de regras vigente são texto editorial/jurídico fora do código: a guarda proíbe neles o que é
// ERRADO ("×2", "dobra", "50% a mais", "substitui o pior titular"…) e confere o que está escrito (multiplicador, tabela de
// pontos, reserva com a condição do negativo). Versões datadas do jurídico (_historico) são congeladas e não entram.
// Cartola (módulo cartola e Dicas Cartola) tem o capitão dele e fica de fora.
// Uso: node scripts/guarda-regras-fantasy.mjs   (sai 1 com achado)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MULT_CAPITAO, MULT_VICE, multTela } from "../packages/eco/src/regras.js";
import { SCOUTS_FANTASY } from "../packages/eco/src/scouts.js";

const RAIZ_PADRAO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const FONTE = "packages/eco/src/regras-fantasy.js";
const PASTAS = [
  "apps/front/modulos/fantasy/scripts", "apps/front/modulos/fantasy/public", "apps/front/modulos/fantasy/index.html",
  "apps/front/modulos/casca/src", "apps/front/modulos/casca/public", "apps/front/modulos/casca/index.html", "apps/front/build",
  "apps/bff/modulos/fantasy", "apps/bff/modulos/casca", "packages/eco/src", "packages/eco/servidor",
];
const EXT = /\.(ts|tsx|js|jsx|mjs|cjs|html)$/;
const FORA = [/node_modules\//, /\/(test|teste|docs|legal)\//, /\.test\./, /\.d\.ts$/, /\/modulos\/cartola\//, /dicas-cartola/, /^packages\/eco\/src\/regras-cartola\.js$/, /\/dist[^/]*\//, /\.bundle\./, /\/conteudo\//];

const CAPITAO = multTela(MULT_CAPITAO);
const VICE = multTela(MULT_VICE);
const MULT = String.raw`1[.,](?:50?|25)`;

/** Errado em qualquer lugar (código, blog, jurídico vigente): multiplicador/regra que não é a do Fantasy. */
const ERRADOS = [
  [/capit[^\n]{0,30}(?:×\s*2\b(?![,.\d])|(?<![\d,.])\b2\s*×)|(?:×\s*2\b(?![,.\d])|(?<![\d,.])\b2\s*×)[^\n]{0,20}capit|\(×2\)/i, "capitão ×2 (a regra é ×1,5)"],
  [/dobra (?:os )?pontos|pontos? em dobro|vale o dobro/i, "capitão em dobro (a regra é ×1,5)"],
  [/\d+\s*% a mais/i, "multiplicador em porcentagem"],
  [/pior titular|substitui o (?:pior|titular)/i, "regra do ouro com outras palavras"],
];

/** Frase de regra ou multiplicador escrito: só a FONTE pode ter (código). [regex, motivo, escopo?] */
export const PROIBIDOS = [
  ...ERRADOS,
  [/vez o que fizer/i, "multiplicador por extenso"],
  [/uma? vez e meia|um e meio vezes?/i, "multiplicador por extenso"],
  [/\b(?:150|125)\s*%/, "multiplicador em porcentagem"],
  [new RegExp(String.raw`\bx\s*${MULT}\b`, "i"), "multiplicador escrito"],
  [/\$\{[^}]*MULT_(?:CAPITAO|VICE)[^}]*\}\s*%/, "multiplicador em porcentagem montado fora da fonte"],
  [/["'`][^"'`\n]*×[^"'`\n]*["'`]\s*\+\s*(?:LABEL|ROTULO|MULT)_/, "frase do multiplicador montada fora da fonte"],
  [/(?:entra|substitui|assume)[^\n]{0,25}(?:quando|se) o titular/i, "regra do reserva/ouro"],
  [/\b(?:assist[eê]ncia|desarme|defesa)\s+(?:vale|soma)\b|\b(?:assist[eê]ncia|desarme)\b[^\n]{0,12}?\b\d+(?:,\d+)? pontos/i, "pontos por lance"],
  [/herda o ×/i, "herança do multiplicador"],
  [new RegExp(String.raw`\b${MULT}\s*(?:×|x\b)|×\s*${MULT}\b|\b${MULT} vez\b`, "i"), "multiplicador escrito"],
  [new RegExp(String.raw`["'\`]1,(?:5|25)["'\`]|\{\s*["'\`]${MULT}["'\`]\s*\}\s*×`), "multiplicador em string solta (JSX)"],
  [/(?:pontua|vale|valem|multiplica)\w*[^`"'\n]{0,25}\$\{\s*(?:LABEL|ROTULO)_(?:CAPITAO|VICE)\b/, "frase do multiplicador montada fora da fonte"],
  [/\bmultiplicad[ao]s?\b|\bmultiplicador(?:es)?\b/i, "multiplicador por extenso", /modulos\/(?:fantasy|casca\/src\/areas\/fantasy)\/|pontuacao|regras-fantasy/],
  [/entra se o titular|titular da mesma posição/i, "regra do reserva/ouro"],
  [/pontuação negativa|não negativar|não estiver negativo/i, "regra do reserva"],
  [/primeiro o capitão|sai (?:primeiro )?o capitão/i, "desempate do reserva de ouro"],
  [/marque (?:o )?[CV]\b/, "como marcar capitão/vice"],
  [/só salva com|salvar sem capitão/i, "obrigatoriedade de papel"],
  [/\bgol vale\b|\bgol\b[^\n]{0,12}?\b\d+(?:,\d+)? pontos/i, "pontos por lance"],
  [/(?:vice|capitão|reserva de ouro)[^\n]{0,25}obrigat/i, "obrigatoriedade de papel"],
];

/**
 * Código sem comentário, nas mesmas linhas: lê JS/TS como o JS lê (aspas, template com `${}` aninhado, comentário de linha e
 * de bloco). HTML: tira só `<!-- -->`.
 */
export function semComentarios(texto, html = false) {
  if (html) return texto.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, " "));
  let out = "";
  const pilha = []; // "t" = template aberto; número = chaves abertas dentro de um ${ }
  let modo = "c"; // c código · l comentário de linha · b de bloco · ' " aspas · t template
  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i];
    const prox = texto[i + 1];
    if (modo === "l") { if (ch === "\n") { modo = "c"; out += ch; } else out += " "; continue; }
    if (modo === "b") { if (ch === "*" && prox === "/") { modo = "c"; out += "  "; i++; } else out += ch === "\n" ? ch : " "; continue; }
    if (modo === "'" || modo === '"') {
      out += ch;
      if (ch === "\\") { out += prox ?? ""; i++; } else if (ch === modo || ch === "\n") modo = "c";
      continue;
    }
    if (modo === "t") {
      out += ch;
      if (ch === "\\") { out += prox ?? ""; i++; }
      else if (ch === "`") { pilha.pop(); modo = "c"; }
      else if (ch === "$" && prox === "{") { out += "{"; i++; pilha.push(0); modo = "c"; }
      continue;
    }
    if (ch === "/" && prox === "/") { modo = "l"; out += "  "; i++; continue; }
    if (ch === "/" && prox === "*") { modo = "b"; out += "  "; i++; continue; }
    if (ch === "/" && /(?:^|[(,=:[!&|?{};+\-*%<>~^]|\breturn|\btypeof)\s*$/.test(out.slice(-40))) {
      // regex literal: aspas e barras dentro dela não abrem string nem comentário
      let j = i + 1;
      let classe = false;
      for (; j < texto.length && texto[j] !== "\n"; j++) {
        if (texto[j] === "\\") { j++; continue; }
        if (texto[j] === "[") classe = true;
        else if (texto[j] === "]") classe = false;
        else if (texto[j] === "/" && !classe) break;
      }
      if (texto[j] === "/") { out += texto.slice(i, j + 1); i = j; continue; }
    }
    out += ch;
    if (ch === "'" || ch === '"') modo = ch;
    else if (ch === "`") { modo = "t"; pilha.push("t"); }
    else if (ch === "{" && typeof pilha.at(-1) === "number") pilha[pilha.length - 1]++;
    else if (ch === "}" && typeof pilha.at(-1) === "number") {
      if (pilha.at(-1) === 0) { pilha.pop(); modo = "t"; } else pilha[pilha.length - 1]--;
    }
  }
  return out;
}

function listar(raiz, alvo) {
  const abs = path.join(raiz, alvo);
  if (!fs.existsSync(abs)) return [];
  if (fs.statSync(abs).isFile()) return [alvo];
  return fs.readdirSync(abs, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => path.relative(raiz, path.join(e.parentPath ?? e.path, e.name)).split(path.sep).join("/"));
}

const arquivos = (raiz) =>
  [...new Set(PASTAS.flatMap((d) => listar(raiz, d)))].filter((f) => EXT.test(f) && f !== FONTE && !FORA.some((re) => re.test(f)));

function achar(lista, texto, f, achados, original = texto) {
  const linhas = original.split("\n");
  texto.split("\n").forEach((l, i) => {
    for (const [re, motivo, escopo] of lista)
      if ((!escopo || escopo.test(f)) && re.test(l)) achados.push({ arquivo: f, linha: i + 1, motivo, texto: (linhas[i] ?? l).trim().slice(0, 140) });
  });
}

/** Texto de regra fora da fonte, no código: [{ arquivo, linha, motivo, texto }]. */
export function varrer(raiz = RAIZ_PADRAO) {
  const achados = [];
  for (const f of arquivos(raiz)) {
    const original = fs.readFileSync(path.join(raiz, f), "utf8");
    achar(PROIBIDOS, semComentarios(original, f.endsWith(".html")), f, achados, original);
  }
  return achados;
}

const sinal = (n) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${String(Math.abs(n)).replace(".", ",")}`;
const scoutDoNome = (nome) => {
  const n = nome.toLowerCase().replace(/\s*\(.*\)\s*/, "").trim();
  return SCOUTS_FANTASY.filter((s) => n.startsWith(s.nome.toLowerCase())).sort((a, b) => b.nome.length - a.nome.length)[0];
};

export const BLOG = "apps/bff/modulos/casca/conteudo/blog";
export const REGRAS_VIGENTES = "apps/bff/modulos/casca/shared/legal/regras-fantasy.mjs";

/** Blog e regras vigentes: nada de regra errada, e o que está escrito bate com a regra (posts do Fantasy e o jurídico).
 *  `blog`: a pasta dos posts em `raiz` (no catimba-blog, "artigos"; esta guarda vai copiada para o CI de lá). */
export function conferirEscritos(raiz = RAIZ_PADRAO, { blog = BLOG } = {}) {
  const erros = [];
  const posts = listar(raiz, blog).filter((f) => f.endsWith(".md") && !f.endsWith("README.md"));
  for (const f of [...posts, ...listar(raiz, REGRAS_VIGENTES)]) {
    const texto = fs.readFileSync(path.join(raiz, f), "utf8");
    const doFantasy = !posts.includes(f) || /fantasy/.test(path.basename(f));
    if (doFantasy) achar(ERRADOS, texto, f, erros);
    texto.split("\n").forEach((l, i) => {
      const erro = (motivo) => erros.push({ arquivo: f, linha: i + 1, motivo, texto: l.trim().slice(0, 140) });
      const tabela = /\["linha", "[^"]*\(([A-Z]+)\)[^"]*", \{ valor: "([^"]+)" \}\]/.exec(l);
      if (tabela) {
        const s = SCOUTS_FANTASY.find((x) => x.sigla === tabela[1]);
        if (!s || tabela[2] !== sinal(s.pts)) erro(`pontos de ${tabela[1]} ${tabela[2]} (a tabela é ${s ? sinal(s.pts) : "sem essa sigla"})`);
      }
      if (/capit|vice/i.test(l)) // "4 × 1,3" de uma conta de scouts não é multiplicador de papel
        for (const m of l.matchAll(/(\d+,\d+)\s*×|×\s*(\d+,\d+)/g)) {
          const n = m[1] ?? m[2];
          const quer = /vice/i.test(l) ? (/capit/i.test(l) ? [CAPITAO, VICE] : [VICE]) : [CAPITAO]; // linha com os dois: vale um ou outro
          if (!quer.includes(n)) erro(`multiplicador ${n} (a regra é ${quer.join(" ou ")})`);
        }
      if (!doFantasy) return; // post do Cartola: tabela e reserva são as do Cartola
      const lista = /^- \*\*(.+?):\*\* ([+−-]\d+(?:,\d+)?)\s*$/.exec(l);
      const s = lista && scoutDoNome(lista[1]);
      if (s && lista[2].replace("-", "−") !== sinal(s.pts)) erro(`${lista[1]} ${lista[2]} (a tabela é ${sinal(s.pts)})`);
      if (/reserva/i.test(l) && /\b(?:entra|assume)\b/i.test(l) && /titular/i.test(l) && !/ouro/i.test(l) && !/negativ/i.test(l)) erro("reserva sem a condição de não estar negativo");
    });
  }
  return erros;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const todos = [...varrer(), ...conferirEscritos()];
  for (const a of todos) console.error(`✗ ${a.arquivo}:${a.linha} — ${a.motivo}: ${a.texto}`);
  console.log(todos.length ? `guarda-regras-fantasy: ${todos.length} achado(s). Texto de regra do Fantasy só em ${FONTE}.` : "guarda-regras-fantasy: ok");
  process.exit(todos.length ? 1 : 0);
}
