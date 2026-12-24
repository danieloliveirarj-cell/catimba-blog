// Scouts dos dois jogos em JS puro (1.53.0): a ÚNICA tabela — Fantasy (linha do jogador, ficha, filtros, aba Regras, como
// jogar, pesos do cerco), a tabela pública da casca (/pontuacao) e a ordem do Cartola importam daqui. Tipos em scouts.d.ts.
//
// ORDEM FIXA (Daniel 13/11): positivos primeiro, depois negativos, sempre nesta sequência — nunca pela quantidade.
import { slugComE } from "./texto.js";
import { ORDEM_POSICOES } from "./posicoes.js";

const GOL = ["GOALKEEPER"];
const DEFESA = ORDEM_POSICOES.filter((p) => p === "GOALKEEPER" || p === "FULLBACK" || p === "DEFENDER");

/**
 * Catimba Fantasy: chave da API, sigla e nome oficiais (aba Regras), pontos por unidade e `so` (posições que pontuam; sem =
 * todas). `grupo` = bloco da aba Regras. Pontos conferidos na API em 01/11 (40 ligas, 2.820 jogadores: score = Σ scouts ×
 * pts, resíduo 0). Sem FT (finalização na trave): a API manda `ft` sempre 0 e o motor tirou em 07/07. Desarme é "DE",
 * defesa (goleiro) é "D", impedimento é "I".
 */
export const SCOUTS_FANTASY = [
  { chave: "g", sigla: "G", nome: "Gol", pts: 8, grupo: "ataque" },
  { chave: "a", sigla: "A", nome: "Assistência", pts: 5, grupo: "ataque" },
  { chave: "de", sigla: "DE", nome: "Desarme", pts: 1, grupo: "defesa" },
  { chave: "fd", sigla: "FD", nome: "Finalização defendida", pts: 1.2, grupo: "ataque" },
  { chave: "ff", sigla: "FF", nome: "Finalização para fora", pts: 0.8, grupo: "ataque" },
  { chave: "ir", sigla: "IR", nome: "Interceptação", pts: 0.8, grupo: "defesa" },
  { chave: "fs", sigla: "FS", nome: "Falta sofrida", pts: 0.5, grupo: "ataque" },
  { chave: "ps", sigla: "PS", nome: "Pênalti sofrido", pts: 1, grupo: "ataque" },
  { chave: "sg", sigla: "SG", nome: "Jogo sem sofrer gol", pts: 5, grupo: "defesa", so: DEFESA },
  { chave: "d", sigla: "D", nome: "Defesa", pts: 1.3, grupo: "defesa", so: GOL },
  { chave: "dp", sigla: "DP", nome: "Defesa de pênalti", pts: 8, grupo: "defesa", so: GOL },
  { chave: "pp", sigla: "PP", nome: "Pênalti perdido", pts: -4, grupo: "ataque" },
  { chave: "cv", sigla: "CV", nome: "Cartão vermelho", pts: -3, grupo: "defesa" },
  { chave: "gc", sigla: "GC", nome: "Gol contra", pts: -3, grupo: "defesa" },
  { chave: "ca", sigla: "CA", nome: "Cartão amarelo", pts: -1, grupo: "defesa" },
  { chave: "pc", sigla: "PC", nome: "Pênalti cometido", pts: -1, grupo: "defesa" },
  { chave: "gs", sigla: "GS", nome: "Gol sofrido", pts: -1, grupo: "defesa", so: GOL },
  { chave: "fc", sigla: "FC", nome: "Falta cometida", pts: -0.5, grupo: "defesa" },
  { chave: "i", sigla: "I", nome: "Impedimento", pts: -0.3, grupo: "ataque" },
];

/** Cartola FC: a mesma regra de ordem com as siglas de lá (DS = desarme, DE = defesa, DD = defesa difícil, V = vitória). */
export const ORDEM_SCOUTS_CARTOLA = ["G", "A", "DS", "FD", "FF", "FT", "FS", "PS", "SG", "DE", "DD", "DP", "V", "PP", "CV", "GC", "CA", "PC", "GS", "FC", "I"];

const ORDEM_FANTASY = SCOUTS_FANTASY.map((s) => s.sigla);

/**
 * Posição de uma sigla na ordem fixa (fora da tabela = fim). `jogo`: "fantasy" (padrão) ou "cartola". Aceita a chave da API
 * do Fantasy em minúscula ("de") também.
 */
export function posicaoScout(sigla, jogo = "fantasy") {
  const ordem = jogo === "cartola" ? ORDEM_SCOUTS_CARTOLA : ORDEM_FANTASY;
  const i = ordem.indexOf(String(sigla).toUpperCase());
  return i < 0 ? ordem.length : i;
}

/** Copia de `itens` na ordem fixa; `siglaDe` tira a sigla (ou a chave) de cada item. */
export function emOrdemDeScout(itens, siglaDe, jogo = "fantasy") {
  return [...itens].sort((a, b) => posicaoScout(siglaDe(a), jogo) - posicaoScout(siglaDe(b), jogo));
}

// ---------- Cartola FC: posição, nome do scout, status e links (B-3, 15/11) ----------
// A ÚNICA tabela do Cartola nos 3 apps e no BFF (antes eram 13 mapas de posição e 2 de nome de scout).

/** Sigla da posição pelo `posicao_id` da Globo (selo, filtro, grade). O app Cartola mostra "TÉC" na lista do time. */
export const POSICAO_CARTOLA = { 1: "GOL", 2: "LAT", 3: "ZAG", 4: "MEI", 5: "ATA", 6: "TEC" };
/** Nome no singular (ficha do jogador, `title` da sigla). */
export const NOME_POSICAO_CARTOLA = { 1: "Goleiro", 2: "Lateral", 3: "Zagueiro", 4: "Meia", 5: "Atacante", 6: "Técnico" };
/** Plural (título de bloco por posição). */
export const PLURAL_POSICAO_CARTOLA = { 1: "Goleiros", 2: "Laterais", 3: "Zagueiros", 4: "Meias", 5: "Atacantes", 6: "Técnicos" };
/** Ids na ordem do campo (1 goleiro … 6 técnico). */
export const IDS_POSICAO_CARTOLA = [1, 2, 3, 4, 5, 6];

/** `posicao_abreviacao` da API ("gol", "tec"; maiúscula também) → `posicao_id`; fora da tabela = null. */
export function idPosicaoCartola(sigla) {
  const s = String(sigla ?? "").toUpperCase();
  const id = IDS_POSICAO_CARTOLA.find((i) => POSICAO_CARTOLA[i] === s);
  return id ?? null;
}

/** Nome de cada scout do Cartola pela sigla (singular). */
export const SCOUT_NOME_CARTOLA = {
  G: "Gol", A: "Assistência", FT: "Finalização na trave", FD: "Finalização defendida", FF: "Finalização pra fora",
  FS: "Falta sofrida", PS: "Pênalti sofrido", DS: "Desarme", DE: "Defesa", DD: "Defesa difícil", DP: "Defesa de pênalti",
  SG: "Sem sofrer gol", GC: "Gol contra", CA: "Cartão amarelo", CV: "Cartão vermelho", FC: "Falta cometida",
  GS: "Gol sofrido", PP: "Pênalti perdido", PC: "Pênalti cometido", I: "Impedimento", V: "Vitória",
};

/** Status do Cartola que tiram o atleta da rodada (ou deixam em dúvida); Provável (7) fica de fora de propósito. */
export const STATUS_FORA_CARTOLA = { 2: "Dúvida", 3: "Suspenso", 5: "Contundido", 6: "Nulo" };

/** Página do atleta nas Dicas Cartola (mesmo slug do SEO da casca: canonical = link interno). */
export const linkAtletaCartola = (a) => `/dicas-cartola/atleta/${slugComE(a.apelido)}-${a.id}`;
/** Página do time nas Dicas Cartola: o slug do clube na Globo. */
export const linkTimeCartola = (c) => `/dicas-cartola/time/${c.slug}`;
