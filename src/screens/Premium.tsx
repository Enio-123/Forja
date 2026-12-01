import { motion } from 'framer-motion';
import { ArrowLeft, Check, Minus } from 'lucide-react';
import { useState } from 'react';
import { back } from '../lib/router';
import { errMsg, useStore } from '../lib/store';
import { fade, listItem } from '../ui/kit';

const ART = `╭────────────────────────╮
│  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓  │
│  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░  │
│  ▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░  │
╰────────────────────────╯`;

const ROWS: [string, boolean | string, boolean | string][] = [
  ['Perfil e conta', true, true],
  ['Rotina personalizada', 'Básica', 'Avançada'],
  ['Foco por músculo e troca de exercícios', false, true],
  ['Treino guiado com cronômetro', true, true],
  ['Biblioteca de exercícios', 'Essencial', 'Ampliada'],
  ['Histórico', '30 dias', 'Completo'],
  ['Comparação entre períodos', false, true],
  ['Análise por músculo e recordes', false, true],
  ['Relatório para baixar', false, true],
  ['Orientações de segurança', true, true]
];

const Cell = ({ v }: { v: boolean | string }) => v === true ? <Check size={17} className="accent" /> : v === false ? <Minus size={17} className="faint" /> : <span className="small">{v}</span>;

export function Premium() {
  const { data, premium, startTrial, notify } = useStore();
  const plan = data!.plan;
  const [busy, setBusy] = useState(false);
  const trialActive = !!plan.trialEndsAt && new Date(plan.trialEndsAt) > new Date();
  const endDate = plan.trialEndsAt ? new Date(plan.trialEndsAt).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }) : '';

  const trial = async () => {
    setBusy(true);
    try { await startTrial(); notify('Teste Premium ativado por 7 dias.'); }
    catch (e) { notify(errMsg(e)); }
    finally { setBusy(false); }
  };

  return (
    <motion.div {...fade} className="stack" style={{ gap: 20 }}>
      <div className="row"><button className="icon-btn" aria-label="Voltar" onClick={() => back('perfil')}><ArrowLeft size={20} /></button></div>
      <section className="card-hero stack" style={{ gap: 14, alignItems: 'center', textAlign: 'center', padding: 26 }}>
        <div className="ascii" style={{ fontSize: 11 }} aria-hidden="true">{ART}</div>
        <span className="tiny" style={{ textTransform: 'uppercase', letterSpacing: '0.18em', color: 'var(--orange-hi)' }}>Forja Premium</span>
        <h1>Treino sob medida, análise completa</h1>
        <p className="muted" style={{ maxWidth: 420 }}>Personalização avançada, biblioteca ampliada e todo o seu histórico com comparações e recordes.</p>
      </section>

      <section className="glass card stack" style={{ gap: 10 }} aria-label="Seu plano">
        <h3>Seu plano</h3>
        {plan.tier === 'premium' ? <p className="note ok">Premium ativo. Obrigado por apoiar o Forja.</p>
          : trialActive ? <p className="note ok">Teste Premium ativo até {endDate}. Quando terminar, sua conta volta ao plano gratuito sozinha, sem cobrança, e nenhum dado é apagado.</p>
          : plan.trialUsed ? <p className="note">Seu teste terminou em {endDate}. Você está no plano gratuito, com todo o histórico guardado.</p>
          : <p className="muted small">Você está no plano gratuito.</p>}
        {!premium && !plan.trialUsed && <button className="btn btn-primary btn-block" disabled={busy} onClick={trial}>{busy ? 'Ativando...' : 'Testar 7 dias grátis'}</button>}
        {plan.tier !== 'premium' && (
          <p className="tiny faint">A assinatura paga ainda não está disponível no app. O teste não pede cartão e não gera cobrança.</p>
        )}
      </section>

      <section className="glass card" aria-label="Comparação de planos">
        <div className="row small muted" style={{ padding: '0 0 10px', borderBottom: '1px solid var(--line)' }}>
          <span className="grow">Recurso</span><span style={{ width: 78, textAlign: 'center' }}>Grátis</span><span style={{ width: 78, textAlign: 'center', color: 'var(--orange-hi)' }}>Premium</span>
        </div>
        {ROWS.map(([k, f, p], i) => (
          <motion.div key={k} className="row" style={{ padding: '11px 0', borderBottom: i < ROWS.length - 1 ? '1px solid var(--line)' : 0 }} {...listItem(i)}>
            <span className="grow small">{k}</span>
            <span style={{ width: 78, display: 'grid', placeItems: 'center' }}><Cell v={f} /></span>
            <span style={{ width: 78, display: 'grid', placeItems: 'center' }}><Cell v={p} /></span>
          </motion.div>
        ))}
      </section>
      <p className="tiny faint" style={{ textAlign: 'center' }}>Orientações de segurança e limitações físicas valem para todos os planos.</p>
    </motion.div>
  );
}
