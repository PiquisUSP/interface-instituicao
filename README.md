# Interface da Instituição (Electron + React, white-label)

Cliente desktop da [instituicao](../instituicao/): criar conta, login, saldo, extrato,
**transferências** (por chave Pix, banco+conta ou código de cobrança), favoritos e chaves
Piquis. O app é **white-label** — a mesma base de código assume a
identidade visual (cores, logo, nome) de qualquer banco definido em [`bancos/`](bancos/),
escolhido por parâmetro de linha de comando em desenvolvimento ou embutido no executável
no empacotamento.

---

## Como o white-label funciona

Cada banco é uma pasta em `bancos/<id>/` com dois arquivos:

```jsonc
// bancos/meridiano/banco.json
{
  "nome": "Banco Meridiano",
  "slogan": "Tradição que se replica.",
  "instituicaoId": "INST-0001",          // exibido na UI (o id real é o do backend)
  "apiBaseUrl": "http://localhost:8081", // nó da instituição que este app consome
  "logo": "logo.svg",
  "cores": {
    "claro":  { "primaria": "#0b5c49", "texto": "#ffffff" },
    "escuro": { "primaria": "#45c4a3", "texto": "#08110e" }
  }
}
```

O fluxo: o **processo main** do Electron ([electron/main.js](electron/main.js)) resolve qual
banco usar → lê `banco.json` + `logo.svg` → o **preload** expõe a config como `window.banco`
→ o React ([src/main.jsx](src/main.jsx)) aplica as cores como CSS variables. Nenhum
componente conhece o banco; tudo referencia `var(--brand)` / `var(--brand-ink)`.

A ordem de resolução do banco:

1. **App empacotado** — usa `resources/banco/` (embutido pelo build; não há escolha).
2. **`--banco=<id>`** na linha de comando.
3. **Variável de ambiente `BANCO`** (usada pelos scripts `dev:*`).
4. Padrão: `meridiano`.

Para adicionar um banco novo, basta criar `bancos/<id>/banco.json` + `logo.svg` — nenhum
código muda.

O tema claro/escuro segue o sistema operacional (`prefers-color-scheme`); cada banco define
sua cor primária para os dois fundos.

## Rodar em desenvolvimento

Pré-requisitos: **Node 20+** e o **backend no ar** — suba-o pelo `docker compose` da raiz
(ver [README da raiz](../README.md)). Cada banco aponta para a instituição publicada pelo
compose: Meridiano → `:8081`, Aurora → `:8082`, Vetor → `:8083`.

Com o backend rodando:

```powershell
npm install
npm run dev:meridiano    # Banco Meridiano -> http://localhost:8081
npm run dev:aurora       # Aurora          -> http://localhost:8082
npm run dev:vetor        # Vetor           -> http://localhost:8083
```

Os scripts `dev:*` só definem a variável `BANCO`; rodando o Electron diretamente também
funciona `electron . --banco=aurora`.

## Gerar um executável por banco

```powershell
npm run dist -- meridiano   # só um banco  -> release/meridiano/
npm run dist:all            # todos        -> release/<id>/
```

O [scripts/dist.js](scripts/dist.js) compila o renderer uma vez e roda o `electron-builder`
uma vez por banco, embutindo **apenas** a pasta `bancos/<id>` daquele banco em
`resources/banco/` e usando o nome do banco como nome do produto. O alvo é `portable`
(um `.exe` único, sem instalador); troque `win.target` no script para `nsis` se preferir
instalador.

## Decisões de projeto

- **HTTP pelo processo main, não pelo renderer** — o backend Spring não envia cabeçalhos
  CORS. O renderer chama `window.api.request(...)` (IPC) e o main faz o `fetch`, que não
  está sujeito a CORS. Isso também mantém `contextIsolation` ligado e o renderer sem Node.
- **Sessão sticky** — o login fica em memória no nó do backend; o app fala sempre com o
  mesmo `apiBaseUrl`. Na barra de status dá para conferir o endereço em uso.
- **Transferências** — por **chave Pix**, por **banco + conta** ou colando um **código de
  cobrança**. A tela resolve o destinatário (`GET /destino`) antes de confirmar e mostra o nome
  de quem vai receber; um destino pode ser salvo como **favorito**.
- **Saldo/extrato** — a conta nasce com um saldo; a UI formata `saldoCentavos`/`valorCentavos`
  em BRL e monta o extrato com direção (recebida/enviada) e data/hora a partir das transações.

## Mapa de telas ↔ API

| Tela | Endpoint | Sucesso |
|------|----------|---------|
| Criar conta | `POST /contas` | `201` → mostra o número gerado e leva ao login |
| Login | `POST /sessoes` | `200` → guarda `{token, numeroConta}` em memória |
| Painel · saldo | `GET /contas/{n}/saldo` | `200` → `saldoCentavos` formatado em BRL |
| Painel · extrato | `GET /contas/{n}/extrato` | `200` → lista com direção e data/hora |
| Painel · chaves | `POST` / `GET /contas/{n}/chaves` | cadastra e lista as chaves da conta |
| Transferir · destino | `GET /destino?chave=` ou `?instituicao=&conta=` | `200` → nome do destinatário |
| Transferir | `POST /contas/{n}/transferir` | `200` → transferência concluída |
| Favoritos | `GET`/`POST`/`DELETE /contas/{n}/favoritos` | destinos salvos com apelido |

Erros exibem a mensagem `{ "erro": "..." }` do servidor quando presente; sem resposta o
app explica que o servidor parece fora do ar (401 sessão inválida, 409 conflito, 503 Raft
sem maioria, 502 servidor de chaves indisponível).
