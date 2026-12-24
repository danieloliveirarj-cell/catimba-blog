// Texto sem acento, de busca e de URL: a cópia única (1.136.0) do que casca e eco repetiam em ~19 lugares. JS puro: front e
// servidores importam o MESMO arquivo. Tipos em texto.d.ts. O slug entra em URL: mudar a saída quebra link (teste/texto.test.mjs).

/** "Ação Ñ" → "Acao N": tira só as marcas combinantes U+0300–U+036F depois do NFD; caixa e o resto ficam. */
export const semAcento = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Texto comparável de busca: sem acento, minúsculo, sem espaço nas pontas ("  Cuéllar " → "cuellar"). */
export const paraBusca = (s) => semAcento(s).toLowerCase().trim();

/** "Rodada 19 · Premiada" → "rodada-19-premiada": sem acento, minúsculo, só a-z0-9 juntos por um hífen, sem hífen nas pontas. */
export const slug = (s) =>
  semAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** O `slug` com "&" virando "e" ("Brighton & Hove" → "brighton-e-hove"): o das páginas de SEO (/jogo, /time, Dicas Cartola). */
export const slugComE = (s) =>
  semAcento(s).toLowerCase().replace(/&/g, " e ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
