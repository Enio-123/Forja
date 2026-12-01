# Forja

App de treino funcional: rotina personalizada, treino guiado com cronômetro, evolução e plano gratuito/premium. Web app instalável (PWA), feito com React, TypeScript e Vite.

## Como rodar

```
npm install
npm run dev        # desenvolvimento
npm test           # testes de lógica (gerador de rotina, progressão, estatísticas)
npm run build      # gera a pasta dist
```

Teste de ponta a ponta (com `npx vite preview --port 4173` rodando): `node tests/e2e.cjs`.

## Dois modos de dados

- **Sem configuração**: contas e treinos ficam salvos só no navegador do aparelho (senha com PBKDF2). Serve para testar e para uso pessoal.
- **Nuvem (Supabase)**: crie `.env.production` com `VITE_SUPABASE_URL` e `VITE_SUPABASE_KEY` (chave publicável) e aplique `supabase/migrations/20261201000000_forja.sql`. Cada pessoa só lê e altera as próprias linhas (RLS); o plano só muda pelo teste de 7 dias ou pelo administrador. Testes do banco: `supabase/tests/forja.sql`.

Para recuperação de senha e confirmação de e-mail chegarem a qualquer pessoa, configure um SMTP próprio no painel do Supabase (o envio padrão só entrega para membros da organização).

## Estrutura

- `src/data/exercises.ts`: biblioteca de exercícios (orientação, músculos, restrições, nível, premium).
- `src/data/ascii.ts`: demonstrações animadas em ASCII e gráficos em caracteres.
- `src/lib/generator.ts`: gera a rotina a partir de objetivo, nível, dias, tempo, local, equipamentos, preferências e limitações; progressão em ciclos de 4 semanas com semana de recuperação.
- `src/lib/stats.ts`: frequência, totais, comparação entre períodos, recordes.
- `src/lib/local.ts` e `src/lib/cloud.ts`: os dois modos de dados, com a mesma interface.
- `src/screens/`: Início, Rotina, Exercícios, Treino, Evolução, Perfil, Premium, Cadastro.

## Premium

O teste de 7 dias funciona de verdade e não pede cartão. A cobrança ainda não está integrada: quando for escolhido o meio de pagamento (Mercado Pago, Stripe), a confirmação do pagamento deve atualizar `subscriptions.tier` pelo servidor, nunca pelo app.

O app sugere treinos e não substitui avaliação profissional.
