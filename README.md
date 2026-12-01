# Forja

App de treino funcional: rotina personalizada, treino guiado com cronômetro e evolução com gráficos. Todos os recursos são livres para todas as contas. Web app instalável (PWA), feito com React, TypeScript e Vite.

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
- **Nuvem (Supabase)**: crie `.env.production` com `VITE_SUPABASE_URL` e `VITE_SUPABASE_KEY` (chave publicável) e aplique `supabase/migrations/20261201000000_forja.sql`. Cada pessoa só lê e altera as próprias linhas (RLS). Testes do banco: `supabase/tests/forja.sql`.

Para recuperação de senha e confirmação de e-mail chegarem a qualquer pessoa, configure um SMTP próprio no painel do Supabase (o envio padrão só entrega para membros da organização).

## Estrutura

- `src/data/exercises.ts`: biblioteca de exercícios (orientação, músculos, restrições, nível).
- `src/data/figures.ts` e `src/render/`: poses de cada exercício e o boneco 3D desenhado com caracteres.
- `src/ui/charts.tsx`: gráficos de evolução (linha, colunas, minigráfico).
- `src/lib/generator.ts`: gera a rotina a partir de objetivo, nível, dias, tempo, local, equipamentos, preferências e limitações; progressão em ciclos de 4 semanas com semana de recuperação.
- `src/lib/stats.ts`: frequência, totais, comparação entre períodos, recordes.
- `src/lib/local.ts` e `src/lib/cloud.ts`: os dois modos de dados, com a mesma interface.
- `src/screens/`: Início, Rotina, Exercícios, Treino, Evolução, Perfil, Cadastro.

## Sem plano pago

Desde 01/12/2026 não existe Premium: biblioteca completa, troca de exercícios, foco por músculo, todos os períodos da evolução, relatório CSV, comparação, análise por músculo e recordes valem para todo mundo. A tabela `subscriptions` e a função `start_trial` continuam no banco, sem uso pelo app, caso um plano pago volte a existir. A versão com Premium está no histórico do git (commit `6b6eae5`). Se voltar, a confirmação do pagamento deve atualizar `subscriptions.tier` pelo servidor, nunca pelo app.

O app sugere treinos e não substitui avaliação profissional.
