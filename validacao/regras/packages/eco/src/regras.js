// Regras comuns do ecossistema em JS puro: o front (Vite) e os servidores (Node) importam o MESMO arquivo.
// Tipos em regras.d.ts.

/** Multiplicador do capitão nos dois apps (regra do jogo, não da tela): fonte única — format.ts, o `lib/regras.ts` do
 *  Fantasy e a tabela pública da casca importam daqui (1.53.0). Medido no Fantasy: 1.030 times reais, 92,6% exato. */
export const MULT_CAPITAO = 1.5;
/** Vice-capitão (só o Fantasy tem): pontua 1,25× (Daniel 04/11). */
export const MULT_VICE = 1.25;
/** Multiplicador na tela ("1,5", "1,25"): textos de qualquer app/servidor montam a partir daqui, nunca escrito à mão. */
export const multTela = (m) => String(m).replace(".", ",");

/** Catimba muda a arte do card de liga pela entrada (Daniel, 30/09) — Fantasy, Início e Cartola. */
export function modalidadeCatimba(entrada = 0) {
  if (entrada >= 10) return "premiada";
  if (entrada >= 5) return "ouro";
  if (entrada >= 2.5) return "popular";
  return "tradicional";
}

const CATIMBA = "32521dda";

/** Arte do PARCEIRO por liga do Fantasy: prefixo do championshipId → slug-modalidade da arte do Cartola
 *  (modalidade "premiada" quando o parceiro tem, senão a única dele). */
export const ARTE_PARCEIRO = {
  "2b0a6c79": "diamond-premiada",
  "6de86444": "dradim-premiada",
  "8b035f6a": "piratas-popular",
  "de9932d3": "bolada-5-tradicional",
  "3f0da16b": "shark-popular",
  "5840b1e4": "zuken-popular",
  "a0f3b220": "cartomante-popular",
  "68a221ee": "liga-hjp-popular",
  "4b2ad3fb": "catazim-popular",
  "c0cba911": "blog-do-campeao-popular",
  "8dc594bc": "betin-gamer-popular",
  "cc424f8c": "mitoshow-popular",
  "318de0a4": "tavinho-popular",
  "482ac6da": "parciais-cfc-popular",
};

/** Arte da liga (Fantasy) em `${artes}<slug>.webp` — `artes` = pasta das artes de liga do Cartola
 *  (ex.: "https://catimbascores.com.br/cartola/artes/ligas/"). null = sem arte (cai na genérica). */
export function arteLiga(liga, artes) {
  const id = String(liga?.championshipId ?? "");
  if (!id) return null;
  if (id.startsWith(CATIMBA)) return `${artes}catimba-${modalidadeCatimba(liga.price ?? 0)}.webp`;
  for (const p in ARTE_PARCEIRO) if (id.startsWith(p)) return `${artes}${ARTE_PARCEIRO[p]}.webp`;
  return null;
}

/** Conta, carteira, pagamento, cadastro, login, admin: o balão de melhorias não sobe sozinho e a gravação de sessão pausa. */
export const ROTA_SENSIVEL = /\/(conta|carteira|saque|sacar|deposito|depositar|pagamento|pagar|checkout|comprar|cadastro|entrar|login|senha|recuperar|admin)(\/|$)/i;

/** Telas de dinheiro e de dados da conta fora do `ROTA_SENSIVEL` — só a gravação de sessão pausa (o balão segue igual):
 *  Desafios (inclusive `/desafios` sem segmento, que tem cupom), Bolão, Pix Premiado, escalar do Fantasy (Inscrever-se e
 *  preço), cercamento (inscrição em lote), multi-conta e menus da conta. Folha/modal de compra em outra rota pausa por
 *  `useSemGravacao`. Lista por app: jason-7544-ct/docs/engenharia/EVENTOS.md. */
export const ROTA_SEM_GRAVACAO = /\/(desafios|bolao|campeoes|pix-premiado|torcedor|escalar|cercamento|contas|menu)(\/|$)/i;

/** O Microsoft Clarity acompanha cadastro, login e escalar (com os campos mascarados): esses trechos saem das duas regras de cima. */
const LIBERADOS_CLARITY = /\/(?:conta\/)?(?:entrar|cadastro|login)(?=\/?$)|\/escalar(?=\/|$)/gi;
/** Conta, dinheiro de parceiro e telas em dúvida que as duas não pegam. */
const TAMBEM_FORA_CLARITY = /\/(ajustes|notificacoes|afiliado|area-parceiro|ganhadores|ranking-indicacoes|esqueci-senha|perfil|dados|informe|indique|autoexclusao|oauth)(\/|$)/i;
/** Tela de dinheiro, conta ou documento, onde o Clarity não pode existir (Daniel, 23/12)? Caminho com ou sem a base do app. O que
 *  entrar nas duas regras de cima sai daqui sozinho; a lista do que é permitido mora em clarity-rotas.js. */
export function rotaForaDoClarity(caminho) {
  const c = String(caminho).replace(LIBERADOS_CLARITY, "");
  return ROTA_SENSIVEL.test(c) || ROTA_SEM_GRAVACAO.test(c) || TAMBEM_FORA_CLARITY.test(c);
}

/** Aviso de idade das telas de conta (entrar do eco e do Fantasy) e fim da frase do rodapé (1.105.0). */
export const AVISO_18 = "Proibido para menores de 18 anos.";
/** Rodapé de entidade do Catimba (SITE-ENT-1, 22/10): HTML do servidor da casca e do Cartola, home do Fantasy (HTML do
 *  servidor e app). O robô lê o que o Catimba é; sem palavra de dinheiro (1.105.0: era escrita à mão em 4 lugares). */
export const FRASE_RODAPE = `Catimba — fantasy game de futebol. Jogo de habilidade. ${AVISO_18}`;
