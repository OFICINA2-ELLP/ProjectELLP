# Contrato de Integração Frontend ↔ Backend

Fonte única para quem consome ou implementa a API. Descreve o que o backend **já faz** (verificado em código e testes) e lista no fim o que ainda está pendente, com dono. Última revisão: 30/11/2026.

Se o código e este documento divergirem, vale o código: corrija o documento no mesmo PR.

## 1. Como o frontend fala com o backend

- O navegador só chama `/api/*`. O Next.js repassa para o backend removendo o prefixo (`rewrites` em `frontend/next.config.ts`): `GET /api/levels` chega ao backend como `GET /levels`.
- Variável do frontend: `API_URL` (padrão `http://localhost:3001`). Variáveis do backend em `backend/.env.example`; `FRONTEND_URL` define para onde o backend redireciona após o login (padrão `http://localhost:3000`).
- **Sessão:** cookie `session` (JWT), `httpOnly`, `SameSite=Lax`, `Path=/`, `Secure` apenas em produção. O frontend nunca lê o cookie; só o envia (mesma origem, via proxy). Não existe cabeçalho `Authorization`.
- **Identidade:** o backend lê o usuário **somente do cookie**. Nenhuma rota aceita `userId` no corpo ou na query.
- Formato: JSON, UTF-8. Datas em ISO 8601 (`2026-11-29T12:00:00.000Z`).

## 2. Rotas

| Método | Rota | Acesso | Corpo | Sucesso | Requisitos |
|:---:|---|:---:|---|---|---|
| GET | `/auth/google` | Público | — | `302` para o Google | RF13 |
| GET | `/auth/google/callback` | Público | — | `302` para `{FRONTEND_URL}/jogo` com o cookie `session` | RF13, RNF08 |
| POST | `/auth/logout` | Público | — | `200` `{ "ok": true }` e cookie limpo | RF20 |
| GET | `/me` | Cookie | — | `200` usuário (seção 3.1) | RF13 |
| GET | `/levels` | Cookie | — | `200` catálogo (seção 3.2) | RF16, RF17, RF18 |
| GET | `/progress` | Cookie | — | `200` progresso (seção 3.3) | RF14, RF15, RF19 |
| PUT | `/progress/:levelId` | Cookie | **sem corpo** | `200` conclusão (seção 3.4) | RF14, RF17 |
| GET | `/health` | Público | — | `200` `{ "status": "ok" }` | — |

`GET /auth/google` e o callback são navegação do navegador (links e redirecionamentos), não chamadas `fetch`.

## 3. Payloads de resposta

### 3.1 `GET /me`

```json
{ "id": "ckx…", "email": "ana@example.com", "name": "Ana" }
```

### 3.2 `GET /levels`

Ordenado por `order`. `status` é `unlocked` (liberada), `locked` (bloqueada) ou `completed` (concluída). Usuário novo: só `level-1` liberada.

```json
[
  { "id": "level-1", "order": 1, "name": "Fase 1", "status": "completed" },
  { "id": "level-2", "order": 2, "name": "Fase 2", "status": "unlocked" },
  { "id": "level-3", "order": 3, "name": "Fase 3", "status": "locked" }
]
```

### 3.3 `GET /progress`

`items` traz só as fases com registro. `summary.currentLevelId` é a fase para **retomar** (primeira liberada não concluída) e é `null` quando tudo foi concluído.

```json
{
  "items": [{ "levelId": "level-1", "completed": true, "updatedAt": "2026-11-29T12:00:00.000Z" }],
  "summary": { "completed": 1, "total": 4, "currentLevelId": "level-2" }
}
```

### 3.4 `PUT /progress/:levelId`

Idempotente: repetir a chamada não duplica nem altera o registro além de `updatedAt`. `alreadyCompleted` diz se já estava concluída antes desta chamada; `nextLevelId` é a próxima fase liberada (`null` se não há).

```json
{
  "levelId": "level-1",
  "completed": true,
  "updatedAt": "2026-11-29T12:00:00.000Z",
  "alreadyCompleted": false,
  "nextLevelId": "level-2"
}
```

## 4. IDs de fases

- Formato: `level-<n>`, com `n` inteiro maior que zero e sem zeros à esquerda (`/^level-[1-9]\d*$/`).
- Valores atuais (seed do banco): `level-1`, `level-2`, `level-3`, `level-4`.
- **O mesmo ID é usado no frontend** (`Level.id` em `frontend/src/game/level1..4.ts`) **e no banco** (`Level.id`). Ao criar uma fase, o ID tem que ser idêntico nos dois lados; o frontend não deve inventar IDs.
- A ordem de desbloqueio vem de `order` no banco, não do número do ID.

## 5. Respostas de erro

Corpo padrão do NestJS, igual em todas as rotas (exceto onde há redirecionamento):

```json
{ "message": "Fase bloqueada: conclua a fase anterior antes de continuar", "error": "Forbidden", "statusCode": 403 }
```

| Status | Quando | `message` | Rotas |
|:---:|---|---|---|
| 400 | `levelId` fora do formato | `levelId inválido` | `PUT /progress/:levelId` |
| 401 | Sem cookie | `Sessão ausente` | `/me`, `/levels`, `/progress`, `PUT /progress/:levelId` |
| 401 | JWT inválido ou expirado | `Sessão inválida ou expirada` | idem |
| 401 | `state` OAuth inválido ou ausente | varia (não fixa o texto) | `/auth/google/callback` |
| 401 | Conta Google sem e-mail ou com e-mail não verificado | `Conta Google sem e-mail informado` / `Conta Google sem e-mail verificado` | `/auth/google/callback` |
| 403 | Fase ainda bloqueada | `Fase bloqueada: conclua a fase anterior antes de continuar` | `PUT /progress/:levelId` |
| 404 | Fase não existe | `Fase level-99 não encontrada` | `PUT /progress/:levelId` |
| 409 | Outro Google ID já usa o mesmo e-mail | `Este e-mail já está associado a outra conta Google` | `/auth/google/callback` |
| 302 → `{FRONTEND_URL}/login` | Usuário cancelou ou negou o consentimento no Google (`?error=access_denied`) | — | `/auth/google/callback` |

**Como o frontend deve reagir**

| Situação | Ação |
|---|---|
| `401` em `/me` | Sessão expirada: ir para `/login?motivo=expirada` (já implementado em `frontend/src/lib/session.ts`) |
| `5xx` ou erro de rede em `/me` | Negar acesso e ir para `/login?motivo=indisponivel` (idem) |
| `401` ao salvar progresso | Mesmo tratamento de sessão expirada |
| `403` ao salvar progresso | Não deveria ocorrer se o jogo só abre fases liberadas; recarregar `/levels` |
| Falha de rede ao salvar progresso | Permitir seguir jogando e tentar de novo; o `PUT` é seguro para repetir |

## 6. Decisões e pendências

### 6.1 Decididas

| Decisão | Valor |
|---|---|
| Autenticação | Google OAuth 2.0 → JWT em cookie `httpOnly` (RNF08) |
| Progresso | Salvo pelo frontend ao concluir a fase (`PUT /progress/:levelId`, sem corpo); o backend confia no resultado (README, "Decisões arquiteturais") |
| Isolamento entre usuários | Sempre pelo cookie; coberto por teste (`app.e2e-spec.ts`) |
| Branch de PRs | `test` (`docs/CONTRIBUTING.md`) |

### 6.2 Pendentes (precisam de dono)

Preencher a coluna **Dono** e a **Data** na reunião da equipe. Não há valores reais aqui de propósito: nada abaixo foi confirmado.

| # | Pendência | Dono | Data | Situação |
|---|---|---|---|---|
| 1 | Confirmar a **branch de integração** entre front e back (hoje os PRs vão para `test`; confirmar se ela continua sendo a de integração até a entrega) | A definir | A definir | Aberta |
| 2 | Definir quem é dono do **backend**, do **frontend** e da **documentação do contrato** | A definir | A definir | Aberta |
| 3 | Garantir **acesso de todos ao Google Cloud** (cliente OAuth e URIs de redirecionamento) | A definir | A definir | Aberta |
| 4 | Garantir **acesso de todos ao Supabase** (projeto, strings de conexão `DATABASE_URL` e `DIRECT_URL`) | A definir | A definir | Aberta |
| 5 | Marcar a **reunião com o professor** | A definir | A definir | Aberta |
| 6 | Frontend: chamar `PUT /progress/:levelId` ao concluir a fase e `GET /progress` para retomar (RF14, RF15) | A definir | A definir | Aberta |
| 7 | Frontend: seletor de fases com `GET /levels` (RF18) e tela de resumo (RF19) | A definir | A definir | Aberta |
| 8 | Backend: documentação Swagger em `/docs` (RNF07). O README já a promete, mas o pacote não está instalado | A definir | A definir | Aberta |
| 9 | Backend: regenerar o `package-lock.json`, que estava fora de sincronia com o `package.json` e quebrava o `npm ci` | Equipe | 30/11/2026 | Resolvida: `npm install` rodado e `npm ci --dry-run` passa no backend e no frontend (falta commitar o lockfile) |

### 6.3 Regra de mudança

Qualquer mudança de rota, payload, ID ou código de erro deve atualizar este arquivo **no mesmo PR** e avisar a equipe do outro lado. Mudanças que quebram o contrato (remover ou renomear campo, mudar status) pedem aviso antes do merge.

## 7. Como validar a integração

- Backend, regras e erros: `npm run test:e2e` em `backend/` cobre 401, 400, 403, 404, idempotência e isolamento entre usuários.
- Ambiente local: backend em `http://localhost:3001`, frontend em `http://localhost:3000`; `GET http://localhost:3001/health` deve responder `{ "status": "ok" }`.
- Estratégia completa de testes: `docs/ESTRATEGIA-DE-TESTES.md`.
