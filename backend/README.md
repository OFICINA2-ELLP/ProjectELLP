<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## Banco de dados com Prisma (issue #15)

Variáveis em `backend/.env` (copie de `.env.example`; nunca versionar valores reais):

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | aplicação: pooler **transacional** do Supabase, porta `6543`, com `?pgbouncer=true&connection_limit=1` |
| `DIRECT_URL` | migrations: pooler em modo **sessão** do Supabase, porta `5432` (IPv4) |

### Configurando o Supabase

1. Crie um projeto gratuito em [supabase.com](https://supabase.com) e guarde a senha do banco.
2. Em **Project Settings → Database → Connection string**, copie o pooler transacional (6543) para `DATABASE_URL` e o pooler em modo sessão (5432) para `DIRECT_URL`. A conexão direta `db.<ref>.supabase.co:5432` é IPv6 no plano free e pode falhar em redes/CI IPv4.
3. Copie `.env.example` para `.env` e preencha somente as duas URLs (o `.env` é ignorado pelo Git).

Comandos:

```bash
npm run db:generate     # gera o Prisma Client
npm run db:migrate      # desenvolvimento: aplica a migration
npm run db:deploy       # produção/CI: prisma migrate deploy (não interativo)
npm run db:seed         # insere as quatro fases (idempotente)
npm run db:check        # confirma conexão, tabelas e catálogo de fases
```

Contrato de IDs: `level-1`, `level-2`, `level-3` e `level-4`, com `order` de 1 a 4 — idêntico a `frontend/src/game/levels.ts`. O seed usa `upsert`, portanto pode ser executado mais de uma vez.

O `PrismaService` é global (`@Global()`) e abre a conexão na primeira consulta, para que `GET /health` continue funcionando sem banco configurado. A #41 usará o módulo `LevelsModule` e as rotas `/levels` e `/progress`, alinhadas ao model `Level` (sem módulo `phases`).

## Autenticação com Google (issue #14)

| Método | Rota | Resultado |
| --- | --- | --- |
| `GET` | `/auth/google` | Gera o `state`, grava o cookie `oauth-state` (httpOnly) e redireciona ao Google. |
| `GET` | `/auth/google/callback` | Valida o `state`, cria/atualiza o usuário e devolve o JWT no cookie `session` (httpOnly, SameSite=Lax), redirecionando para `FRONTEND_URL/jogo`. |
| `GET` | `/me` | Retorna `{ id, email, name }`; **401** sem cookie ou com token inválido. |
| `POST` | `/auth/logout` | Limpa o cookie `session` e responde `200`. |

O frontend da #6 consome exatamente esse contrato (`/api/auth/google`, `/api/auth/logout`, `GET /me` via proxy). O cookie `session` é lido no backend com `cookie-parser`, registrado em `main.ts`.

### Como criar as credenciais do Google

1. Acesse https://console.cloud.google.com/ e crie ou selecione um projeto.
2. Em **APIs e serviços → Biblioteca**, ative a **Google Identity Services API**.
3. Em **Credenciais → Criar credenciais → ID do cliente OAuth 2.0**, escolha **Aplicativo Web**.
4. Em **URIs de redirecionamento autorizadas**, cadastre exatamente:

   ```text
   http://localhost:3000/api/auth/google/callback
   ```

5. Copie o **ID do cliente** e o **Segredo do cliente**.
6. No local, rode `cp .env.example .env` e preencha **somente no `.env`**:

   ```text
   GOOGLE_CLIENT_ID=seu-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=seu-segredo
   GOOGLE_CALLBACK_URL=http://localhost:3000/api/auth/google/callback
   JWT_SECRET=um-texto-longo-e-aleatorio
   FRONTEND_URL=http://localhost:3000
   ```

Em produção, cadastre também `https://<app>.vercel.app/api/auth/google/callback` (o callback volta pelo rewrite do Next.js). O `.env.example` fica apenas com placeholders e é o único arquivo versionado; o `.env` real é ignorado pelo `.gitignore`. Em desenvolvimento/teste a aplicação sobe sem credenciais (`/health`, `/me` e logout funcionam) e `/auth/google` usa placeholders; em produção o boot falha com mensagem clara se `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` ou `GOOGLE_CALLBACK_URL` estiverem ausentes/placeholder.

O cancelamento do consentimento no Google (`?error=access_denied`) redireciona para `/login`, e um e-mail não verificado é recusado. Se outro usuário já tiver o mesmo e-mail com um `googleId` diferente, o login é recusado com `409` em vez de sobrescrever a conta.

### Versões fixadas

`@nestjs/jwt@11.0.1` e `@nestjs/passport@11.0.5` (em vez das versões 12, ESM) — as versões 12 quebram o Jest/ts-jest com `Must use import to load ES Module` no Node 22, o mesmo problema já encontrado com `@nestjs/config`.

### Validação

- `lint`, `build`, 23 testes unitários (7 suítes) e 10 testes e2e passaram.
- Testes e2e cobrem: `/me` sem cookie → 401, `/me` com JWT válido → 200, callback com `state` inválido → 401, cancelamento → 302 `/login`, logout limpando o cookie, callback simulado emitindo cookie `httpOnly` e redirecionando para `/jogo`, e boot em produção com `JWT_SECRET`/credenciais Google inválidos.
- Smoke test HTTP real: `/health` 200, `/me` 401, `/auth/google` 302 com `oauth-state` httpOnly e `state` na URL, callback inválido 401, logout 200 com `Set-Cookie: session=; ... HttpOnly`.
- O **login com conta Google real** depende das credenciais locais e ainda precisa ser validado por quem as possui.

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
