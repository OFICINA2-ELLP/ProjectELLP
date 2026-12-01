# Estratégia de Testes Automatizados

Atende RNF05 (suítes de teste no front e no back) e RNF09 (CI com linter e testes). Última revisão: 30/11/2026.

## 1. Ferramentas

| Parte | Ferramenta | Onde ficam os testes | Comando |
|---|---|---|---|
| Backend: unitário | Jest 30 + `@nestjs/testing` | `backend/src/**/*.spec.ts` | `npm test` |
| Backend: integração (HTTP) | Jest + Supertest, com Prisma simulado | `backend/test/*.e2e-spec.ts` | `npm run test:e2e` |
| Frontend: lógica do jogo e regras de sessão | Vitest (ambiente `node`) | `frontend/src/**/*.test.ts` | `npm test` |
| Frontend: componentes | Vitest + React Testing Library (`jsdom`, ativado por arquivo com `// @vitest-environment jsdom`) | `frontend/src/**/*.test.tsx` | `npm test` |
| Validação de fases | `scripts/validate-levels.ts` (joga cada fase a 60 Hz com uma solução gravada) | `frontend/scripts/` | `npm run validate:levels` |
| CI | GitHub Actions, um job por pasta | `.github/workflows/ci.yml` | automático em PR e push |

**Por que essas escolhas:** Jest e Supertest já vêm no NestJS e estavam instalados. O Vitest atende o Next/TypeScript sem configuração de Babel e roda o `engine.ts` (puro, sem DOM) em milissegundos. Os testes de integração não usam banco real: o `PrismaService` é substituído por um dublê em memória, então rodam em qualquer máquina e no CI sem segredos.

## 2. Pirâmide de testes

1. **Unitários (maioria).** Uma regra por teste: o motor do jogo (`step`, `answerQuestion`, `restart`), os services (`LevelsService`, `ProgressService`, `UsersService`, `AuthService`), os guards e os controllers, chamados diretamente.
2. **Integração.** O app NestJS completo sobe em memória e é chamado por HTTP (`supertest`). Cobre cookie, guards, rotas e códigos de erro como um todo.
3. **Manual (poucos, fora da automação).** RNF01, RNF02, RNF03 e RNF04 (navegadores, responsividade, latência e contraste) e o desenho no Canvas. RF04 (botões direcionais na tela) ainda não existe no código, então não tem teste. Seguem o roteiro "Como saber se o ambiente está certo" do README e entram na revisão do PR.

Não há teste ponta a ponta com navegador nesta sprint: o custo de manter o login do Google em automação não compensa para uma equipe de 4 pessoas.

**Movimentação e colisão no backend:** o backend não simula o jogo (README, "Componentes e responsabilidades": o motor roda só no navegador). Essas regras são testadas no frontend (`engine.test.ts` e `GameCanvas.test.tsx`). No backend, as regras equivalentes são as de desbloqueio e persistência de fases (`LevelsService`, `ProgressService`), cobertas por testes unitários e de integração.

## 3. Métrica de cobertura

- **Métrica:** cobertura de **linhas** e de **ramos (branches)**.
- **Limiar mínimo:** **70% em cada uma**, aplicado sobre o código com lógica. O CI falha abaixo disso.
- **Onde está configurado:** `coverageThreshold` no `package.json` do backend e `coverage.thresholds` em `frontend/vitest.config.mts`.
- **Entra na medição:**
  - Backend: tudo em `src/`, exceto o que está abaixo.
  - Frontend: `game/engine.ts`, `game/questions.ts`, `lib/`, `components/GameCanvas.tsx`, `components/GameProgression.tsx` e `components/SessionNotice.tsx`.
- **Fica de fora (sem lógica própria ou coberto por outro meio):** `main.ts`, `app.*`, `*.module.ts`, `prisma/` (conexão), dados das fases (`level1..4.ts`, validados por `validate:levels`), o desenho em si no Canvas (o `GameCanvas` é testado com um Canvas simulado: teclado, painel e fluxo do jogo, mas não os pixels) e as páginas do Next.
- **Valores medidos em 30/11/2026:**

| Parte | Linhas | Ramos | Testes |
|---|---:|---:|---:|
| Backend | 99,43% | 82,20% | 50 unitários + 21 de integração |
| Frontend | 100% | 98,61% | 80 |

- **Como evoluir:** o limiar só sobe. Quando entrar a integração do frontend com a API, ela passa a fazer parte da medição.

## 4. Casos de teste iniciais (RF → teste)

Legenda: **Auto** = teste automatizado existente; **Manual** = verificado no roteiro do README; **Pendente** = falta implementar o requisito ou a integração.

| Requisito | O que se verifica | Onde | Situação |
|---|---|---|---|
| RF01 | Fases têm início, objetivo e moedas dentro do mapa; IDs únicos `level-<n>` | `frontend/src/game/levels.test.ts` | Auto |
| RF02 | `createState` e `restart` posicionam no ponto inicial | `engine.test.ts` | Auto |
| RF03 | Movimento por direção, normalização na diagonal, sem entrada não move; setas e WASD (inclusive maiúsculas), soltar a tecla, perder o foco, teclas opostas, diagonal e `preventDefault` | `engine.test.ts`, `GameCanvas.test.tsx` | Auto |
| RF04 | Botões direcionais na tela (toque) | — | Pendente: o componente ainda não tem os botões |
| RF05 | Inimigos se movem, invertem nos limites; tocar volta ao início e soma morte; aviso de colisão, contador de mortes e retorno ao início na tela | `engine.test.ts`, `GameCanvas.test.tsx` | Auto |
| RF06 | Tocar a moeda pausa e abre a pergunta; simulação congela; a pergunta aparece com as opções e o jogador fica parado | `engine.test.ts`, `GameCanvas.test.tsx` | Auto |
| RF07 | Acerto: coleta e contagem de 3 s; erro: volta ao início e moeda segue disponível; resposta certa e errada na tela, contagem de 3 s e retomada | `engine.test.ts`, `GameCanvas.test.tsx` | Auto |
| RF08 | Painel mostra moedas coletadas e mortes, atualizando durante a partida | `GameCanvas.test.tsx` | Auto |
| RF09 | Não sai do mapa nem atravessa parede; desliza no eixo livre | `engine.test.ts` | Auto |
| RF10 | Colisão com inimigo atualiza o contador; aviso "Você bateu em um inimigo" e sumiço após 3 s | `engine.test.ts`, `GameCanvas.test.tsx` | Auto |
| RF11 | Vence só na zona final com todas as moedas; fase concluída e `onWin`, com e sem moedas pendentes | `engine.test.ts`, `GameCanvas.test.tsx` | Auto |
| RF12 | `restart` zera moedas, mortes e posição; tecla R e botão "Jogar novamente" | `engine.test.ts`, `GameCanvas.test.tsx` | Auto |
| RF13 | Login Google: state anti-CSRF, e-mail verificado, cookie `httpOnly`, redirecionamento; `/me`; conflito 409 na corrida entre dois logins com o mesmo e-mail | `auth/*.spec.ts`, `app.e2e-spec.ts`, `lib/session.test.ts` | Auto |
| RF14 | `PUT /progress/:levelId` grava e é idempotente (upsert por usuário e fase); ignora `userId` enviado no corpo ou na query | `progress.service.spec.ts`, `app.e2e-spec.ts` | Auto (backend); a chamada do frontend ao concluir a fase é Pendente |
| RF15 | `GET /progress` devolve `currentLevelId` para retomar | `progress.service.spec.ts` | Auto (backend); o frontend retomar a fase é Pendente |
| RF16 | Catálogo com fases em ordem; as 4 fases do seed | `levels.service.spec.ts`, `levels.test.ts` | Auto |
| RF17 | Próxima fase só libera após concluir a anterior; não permite pular fases, `403` em fase bloqueada, `404` em inexistente | `levels.service.spec.ts`, `app.e2e-spec.ts` | Auto |
| RF18 | `GET /levels` informa `unlocked`, `locked` e `completed` | `levels.controller.spec.ts`, `levels.service.spec.ts` | Auto (backend); seletor de fases no frontend é Pendente |
| RF19 | `summary` com concluídas, total e fase atual (`null` quando todas foram concluídas) | `progress.service.spec.ts` | Auto (backend); tela de histórico é Pendente |
| RF20 | `POST /auth/logout` limpa o cookie e responde 200 | `auth.controller.spec.ts`, `app.e2e-spec.ts` | Auto (backend); botão de sair: Manual |
| RF21 | Quatro perguntas exclusivas por fase, alternativas válidas e sorteio sem repetição consecutiva | `levels.test.ts` | Auto |
| RNF08 | Rotas privadas sem cookie, ou com JWT adulterado, expirado, de outro segredo ou sem `sub`, respondem `401` | `jwt-auth.guard.spec.ts`, `app.e2e-spec.ts` | Auto |
| RNF10 | `/me` devolve só id, e-mail e nome | `me.controller.spec.ts` | Auto |

## 5. Como rodar

```bash
# Backend
cd backend
npm ci
npx prisma generate     # gera o Prisma Client (não precisa de banco)
npm run lint
npm run test:cov        # unitários + cobertura (falha abaixo de 70%)
npm run test:e2e        # integração HTTP

# Frontend
cd frontend
npm ci
npm run lint
npm run test:cov        # testes + cobertura (falha abaixo de 70%)
npm run validate:levels
```

O relatório de cobertura sai no terminal e em `coverage/lcov-report/index.html` de cada pasta (ignorado pelo git).

## 6. Integração contínua

`.github/workflows/ci.yml` roda em todo PR para `test` ou `main` e em push nessas branches:

| Job | Passos |
|---|---|
| Backend | `npm ci` → `prisma generate` → lint → `test:cov` → `test:e2e` → build |
| Frontend | `npm ci` → lint → `test:cov` → `validate:levels` → build |

Cada job mostra a cobertura (**linhas, branches, funções e statements**) na aba **Summary** da execução, com o total e uma linha em destaque: `engine.ts` no frontend e `progress.service.ts` e `levels.service.ts` no backend (script `.github/scripts/coverage-summary.mjs`). O relatório HTML completo fica como artefato (`backend-coverage` e `frontend-coverage`). O resumo e o artefato são gerados mesmo quando os testes ou o limiar falham. Conforme a Definição de Pronto do README, o PR só é aprovado com os dois jobs verdes.

## 7. Regras para novos testes

- Todo requisito novo entra com ao menos um teste e uma linha na tabela da seção 4.
- Todo bug corrigido ganha um teste que falha sem a correção.
- Os testes não dependem de rede, banco real, relógio ou sorteio: use dublês e valores fixos.
- Arquivo de teste fica ao lado do código (`nome.spec.ts` no backend e `nome.test.ts(x)` no frontend); testes de integração ficam em `backend/test/`.
- Branch e commit de testes seguem o `docs/CONTRIBUTING.md` (`test/...` e `test:`).

## 8. Pendências desta estratégia

| Pendência | Dono | Observação |
|---|---|---|
| Implementar os botões direcionais na tela (RF04) e testá-los no `GameCanvas.test.tsx` | A definir | O README os lista como pendência da Sprint 1; hoje só existe o teclado |
| Testes de integração do frontend com a API (salvar progresso, retomar fase) | A definir | Depende de a integração entre front e back ser implementada |
