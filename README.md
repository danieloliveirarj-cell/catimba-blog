# Blog do Catimba — conteúdo

Os artigos de **catimbascores.com.br/blog**. Cada artigo é um `.md` em [`artigos/`](artigos/) com a capa ao lado.
Merge na `main` = no ar em poucos minutos, sem publicar o site.

## Escrever

Arquivo `artigos/<slug>.md` (o slug é o endereço: `/blog/<slug>`; só minúsculas sem acento, números e hífen). Começa assim:

```
---
titulo: Catimba Fantasy: como funciona o fantasy game dos jogos do dia
descricao: Entre 50 e 160 caracteres. Vira a descrição do Google e da prévia no WhatsApp.
slug: catimba-fantasy
data: 2026-10-29
atualizado: 2026-10-29
autor: Equipe Catimba
capa: catimba-fantasy.jpg
rascunho: false
---
```

| Campo | Regra |
|---|---|
| `titulo` | até 110 caracteres (é o H1). Passou de 65: ponha também `titulo_seo` (até 65), o título do Google |
| `descricao` | 50 a 160 caracteres |
| `slug` | igual ao nome do arquivo. Não muda depois de publicado (quebra o link de quem compartilhou) |
| `data` · `atualizado` | `AAAA-MM-DD`; `atualizado` nunca antes da `data` |
| `autor` | "Equipe Catimba" assina como a empresa |
| `capa` | `.jpg`, `.png` ou `.webp` de **1200×675** exatos, na pasta `artigos/` |
| `tema` | `fantasy`, `cartola` ou `entrevista`: filtro da lista e "Leia também". Sem ele, fantasy |
| `aviso_cartola` | `true` mostra no topo o aviso de que o Cartola acabou |
| `rascunho` | `true` = só no endereço de teste. Atenção: este repositório é **público**, o rascunho aqui qualquer um lê |

Texto: `## Subtítulo`, `### Nível abaixo`, `- item`, `1. item`, `**negrito**`, `*itálico*`, `[texto](/fantasy/)`,
`> citação`, `---` e tabela (cabeçalho, uma linha `|---|---|` e as linhas, todas começando com `|` e com o mesmo número de colunas). HTML não funciona (sai como texto). Duas convenções: a seção `## Perguntas frequentes` (cada
`### Pergunta?` + resposta vira um card e vai pro Google como FAQ) e o último parágrafo que é só um link vira o botão verde.

**Vídeo e imagem no meio do texto**, cada um sozinho no parágrafo (linha em branco antes e depois):

| Escreva | Sai |
|---|---|
| `[Título do vídeo](https://www.youtube.com/watch?v=ID)` | o vídeo do YouTube: capa parada, player no toque. Vale também `youtu.be/ID` e `youtube.com/shorts/ID` (em pé) |
| `![o que a imagem mostra](arquivo.jpg)` | a imagem. A descrição é obrigatória: é o que lê quem não vê a tela |

- O arquivo da imagem vai em `artigos/`: `.jpg`, `.png` ou `.webp`, nome só com minúsculas, números e hífen, largura de 600 a
  2400 px, altura até 2400 px e até 2 vezes a largura, no máximo 1 MB. As versões leves saem junto com as da capa.
- Só vídeo do YouTube. Link de vídeo no fim do artigo é vídeo, não botão. Link de canal, ou no meio da frase, segue link.

**Regras de marca (o CI barra):** o Catimba é fantasy game de futebol. Não pode aposta/apostar, odd/odds, "bet" (nem dentro
de palavra: nome de casa de aposta também barra; a única exceção é o canal parceiro BetinGamer, com essa grafia exata), bônus, prêmio, saque, depósito nem valor com R$ ou "reais". Nada de
número de usuários; lembre do +18 quando falar em jogar.

## Publicar (PR)

1. **Add file → Upload files** em `artigos/`: a capa (1200×675).
2. **Add file → Create new file**: `artigos/<slug>.md` com o frontmatter e o texto.
3. **Commit changes → Create a new branch** (`blog/<slug>`) → **Propose changes** → **Create pull request**
   (título: `blog: <título do artigo>`).
4. O CI gera as versões leves da capa e das imagens (AVIF/WebP) e sobe no próprio PR (commit "capas: versões leves"). Aí aparece
   **"Approve workflows to run"** no PR: clique pra rodar a checagem no commit novo. Vermelho = abra o log: diz o arquivo,
   a linha e o que corrigir.
5. Verde → **Merge**. Em poucos minutos o artigo está no site (a lista, o artigo e o sitemap).

**Editar:** mude o `.md` (e o `atualizado`). **Tirar do ar:** apague o `.md` ou ponha `rascunho: true`; o endereço passa a dar 404.
**Conferir:** [`/blog/capa/publicado.json`](https://catimbascores.com.br/blog/capa/publicado.json) mostra em `conteudo` o commit
que está no ar. Artigo com erro fica na última
versão boa (o motivo sai em `reprovados`); os outros seguem.

Conferir no computador: `npm run checar` e `npm test` (Node 22, sem instalar nada); capas: `npm run capas` (Python + Pillow).

A checagem do PR é a mesma da publicação: marca, regras do Fantasy (multiplicador, pontos, reserva), nome e peso (8 MB) de cada arquivo.

A pasta `validacao/` e o `scripts/checar.mjs` são cópia exata dos do site (o `validacao/ORIGEM.json` confere): não edite aqui.
