/**
 * FONTE ÚNICA da ordem e das siglas das posições de TODO o ecossistema (Daniel 14/12): GOL → LAT → ZAG → MEI → ATA → TÉC.
 * Front (lista do time, banco, Limpar defesa, filtros, Como jogar, Jogos do dia, simulador de pontos), regras do eco e o
 * servidor leem DAQUI. Mudou a ordem? Muda só `ORDEM_POSICOES`. A ordem de quem ESCALA é esta ao contrário (do ataque pro
 * gol, técnico no fim): `ORDEM_ESCALACAO`. Sem import nenhum: servidor (node) e front usam o mesmo arquivo.
 */
export const ORDEM_POSICOES = ["GOALKEEPER", "FULLBACK", "DEFENDER", "MIDFIELDER", "FORWARD", "COACH"];

export const SIGLA_POSICAO = { GOALKEEPER: "GOL", FULLBACK: "LAT", DEFENDER: "ZAG", MIDFIELDER: "MEI", FORWARD: "ATA", COACH: "TÉC" };

export const NOME_POSICAO = { GOALKEEPER: "Goleiro", FULLBACK: "Lateral", DEFENDER: "Zagueiro", MIDFIELDER: "Meia", FORWARD: "Atacante", COACH: "Técnico" };

/** Do ataque pro gol, técnico no fim: ATA → MEI → ZAG → LAT → GOL → TÉC. */
export const ORDEM_ESCALACAO = [...ORDEM_POSICOES.filter((p) => p !== "COACH")].reverse().concat("COACH");

/** Copia `lista` na ordem da fonte (estável; posição desconhecida vai pro fim). */
export const naOrdem = (lista, posDe = (x) => x) =>
  lista.slice().sort((a, b) => ordemDe(posDe(a)) - ordemDe(posDe(b)));
const ordemDe = (p) => {
  const i = ORDEM_POSICOES.indexOf(p);
  return i < 0 ? ORDEM_POSICOES.length : i;
};
