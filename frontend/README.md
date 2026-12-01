This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Validar as fases

Na pasta `frontend`, execute `npm ci` e `npm run validate:levels`.
O script reproduz uma partida a 60 Hz para cada fase do catálogo usando a engine do jogo.
Ele confirma vitória sem colisões e coleta de todas as moedas. Respostas corretas são
simuladas pelo validador. O fluxo visual continua verificável no navegador.

Os IDs estáveis `level-1` a `level-4` identificam as fases no catálogo.
Na Fase 2, o mapa em ASCII define paredes, início e moedas em células de 20 px.
Em relação à Fase 1, ela tem duas moedas, duas paredes internas que exigem desvios e
sete inimigos mais rápidos, incluindo trajetos horizontais. As fases 3 e 4
aumentam o número de moedas para três e quatro e de inimigos para oito e dez.

## Login e sessão

Copie `.env.example` para `.env.local` e ajuste `API_URL` (backend NestJS).

- O navegador só fala com `/api/*`; o `next.config.ts` repassa ao backend (`API_URL`),
  então os cookies httpOnly ficam no domínio do frontend.
- **Entrar:** o botão da tela `/login` navega para `/api/auth/google`. No retorno do Google,
  o backend grava o cookie `session` e redireciona para `/jogo`.
- **Proteção de `/jogo`:** `src/proxy.ts` consulta `GET /me` no backend antes de renderizar.
  Sem cookie, redireciona para `/login`. Com cookie recusado (401/403), para
  `/login?motivo=expirada` e limpa o cookie. Se a API não responder, nega o acesso
  (`/login?motivo=indisponivel`). `/jogo` é servida com `Cache-Control: no-store`.
- **Sair:** o botão "Sair" chama `POST /api/auth/logout` e volta ao `/login`.
- As regras de decisão ficam em `src/lib/session.ts`, sem dependência do Next.

### URI de callback do Google

O callback do Google precisa **voltar pelo rewrite do Next**, não direto no backend. Assim os
cookies `oauth-state` e `session` ficam no mesmo domínio do frontend. Cadastre a mesma URL
no Google Cloud (URIs de redirecionamento autorizadas) e em `GOOGLE_CALLBACK_URL` do backend:

| Ambiente | URI de callback |
|---|---|
| Local | `http://localhost:3000/api/auth/google/callback` |
| Produção | `https://<app>.vercel.app/api/auth/google/callback` |

Se a URI de produção apontar direto para o backend, o cookie `oauth-state` não é enviado
no retorno e o login responde 401.

### Cookie de sessão

O nome do cookie é fixo: `session`. O backend (#14) usa a constante `session` e não lê
variável de ambiente, e o frontend usa a mesma constante em `src/lib/session.ts`. Se o nome
mudar, altere os dois lados juntos.

Contrato do backend (#14): `GET /auth/google`, `GET /auth/google/callback` (grava o cookie
e redireciona ao frontend em `/jogo`), `GET /me` (200 logado, 401 caso contrário) e
`POST /auth/logout` (2xx e remove o cookie).
