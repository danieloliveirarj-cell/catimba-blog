// node --test test/  — a validação copiada do site barra o que o site barra (artigo que fura não chega na main)
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { furosDaMarca } from "../validacao/guarda.mjs";
import { lerArtigo, lerPasta } from "../validacao/validar.mjs";
import { spawnSync } from "node:child_process";

const ARTIGOS = new URL("../artigos/", import.meta.url).pathname;
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), "blog-"));
after(() => fs.rmSync(DIR, { recursive: true, force: true }));
const base = fs.readFileSync(path.join(ARTIGOS, "catimba-fantasy.md"), "utf8");
fs.copyFileSync(path.join(ARTIGOS, "catimba-fantasy.jpg"), path.join(DIR, "catimba-fantasy.jpg"));
const escrever = (slug, texto) => fs.writeFileSync(path.join(DIR, `${slug}.md`), texto.replace("slug: catimba-fantasy", `slug: ${slug}`));

test("palavras proibidas, inclusive bet dentro da palavra", () => {
  for (const t of ["aposta", "odds", "bet365", "Betin", "superbet", "bônus", "prêmio", "saque", "depósito", "R$ 10", "50 reais"]) assert.ok(furosDaMarca(t).length, t);
  for (const t of ["alfabeto", "beterraba", "versão beta", "fantasy game"]) assert.deepEqual(furosDaMarca(t), [], t);
});

test("artigo bom passa; com palavra proibida, sem campo ou com nome errado, não", () => {
  escrever("bom", base);
  escrever("furado", `${base}\nFaça sua ap*os*ta.\n`);
  escrever("sem-capa", base.replace(/^capa:.*$/m, "capa: nao-existe.jpg"));
  fs.writeFileSync(path.join(DIR, "nome-errado.md"), base);
  assert.equal(lerArtigo("bom.md", DIR).erros, undefined);
  assert.ok(lerArtigo("furado.md", DIR).erros.some((e) => /aposta/.test(e)));
  assert.ok(lerArtigo("sem-capa.md", DIR).erros.some((e) => /capa/.test(e)));
  assert.ok(lerArtigo("nome-errado.md", DIR).erros.some((e) => /catimba-fantasy\.md/.test(e)));
  assert.deepEqual(lerPasta(DIR).lista.map((a) => a.slug), ["bom"]);
});

test("vídeo do YouTube e imagem no texto: o formato certo passa; id torto, imagem sem descrição ou sem arquivo, não", () => {
  const com = (corpo) => { escrever("midia", `${base}\n${corpo}\n`); return lerArtigo("midia.md", DIR); };
  for (const u of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://youtu.be/dQw4w9WgXcQ", "https://youtube.com/shorts/dQw4w9WgXcQ"]) assert.match(com(`\n[Vídeo](${u})`).artigo.html, /class="blog-video/, u);
  assert.match(com("\n![Time em campo](catimba-fantasy.jpg)").artigo.html, /class="blog-imagem"/);
  assert.match(com("\n[Vídeo](https://youtu.be/curto)").erros.join(), /não é o endereço de um vídeo/);
  assert.match(com("\n![](catimba-fantasy.jpg)").erros.join(), /sem descrição/);
  assert.match(com("\n![x](nao-existe.jpg)").erros.join(), /não está na pasta/);
  fs.rmSync(path.join(DIR, "midia.md"));
});

test("o checar reprova o que a publicação recusaria: regra errada do Fantasy, arquivo acima de 8 MB, nome e pasta", () => {
  const repo = path.join(DIR, "repo"), raiz = path.join(ARTIGOS, "..");
  for (const p of ["scripts", "validacao"]) fs.cpSync(path.join(raiz, p), path.join(repo, p), { recursive: true });
  fs.mkdirSync(path.join(repo, "artigos"));
  for (const f of fs.readdirSync(ARTIGOS)) if (f.startsWith("catimba-fantasy")) fs.copyFileSync(path.join(ARTIGOS, f), path.join(repo, "artigos", f));
  const checar = () => { const r = spawnSync(process.execPath, ["scripts/checar.mjs"], { cwd: repo, encoding: "utf8" }); return [r.status, r.stderr]; };
  assert.deepEqual(checar(), [0, ""]);
  fs.appendFileSync(path.join(repo, "artigos/catimba-fantasy.md"), "\nO capitão vale pontos em dobro.\n");
  fs.writeFileSync(path.join(repo, "artigos/pesada.jpg"), Buffer.alloc(8 * 1048576 + 1));
  fs.writeFileSync(path.join(repo, "artigos/Foto 1.jpg"), "x");
  fs.mkdirSync(path.join(repo, "artigos/pasta"));
  const [st, erro] = checar();
  assert.equal(st, 1);
  for (const re of [/capitão em dobro/, /pesada\.jpg: 9 MB/, /Foto 1\.jpg: nome fora/, /artigos\/pasta: só arquivo/]) assert.match(erro, re);
});

test("exceção única da marca: só o nome exato BetinGamer passa (Daniel 24/12)", () => {
  for (const t of ["O BetinGamer publicou um vídeo", "BetinGamer: o convite", "**BetinGamer**", "[canal](https://www.youtube.com/@BetinGamer)"]) assert.deepEqual(furosDaMarca(t), [], t);
  for (const t of ["Betingamer", "betingamer", "BETINGAMER", "Betin", "Betin Gamer", "BetinGamers", "BetinGamerbet", "BetinGamer e bet365", "BetinGamer bet"]) assert.ok(furosDaMarca(t).length, t);
});
