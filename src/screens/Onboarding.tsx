import { AnimatePresence, motion } from 'framer-motion';
import { Activity, ArrowLeft, Building2, Check, Crown, Dumbbell, Flame, HeartPulse, Home, Mountain, Sprout, Trees, TrendingUp, Zap } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { generateRoutine, MUSCLE_LABEL } from '../lib/generator';
import { EQUIPS, GOALS, LEVELS, MINUTES, PLACES, PREFS, RESTRICTIONS, WEEKDAYS } from '../lib/labels';
import { go } from '../lib/router';
import { errMsg, useStore } from '../lib/store';
import type { Equip, Muscle, Profile, RoutineInputs } from '../lib/types';
import { Bar } from '../ui/kit';

const GOAL_IC = { emagrecer: Flame, hipertrofia: Dumbbell, forca: Zap, condicionamento: HeartPulse, saude: Sprout };
const LEVEL_IC = [Sprout, TrendingUp, Mountain];
const PLACE_IC = { casa: Home, academia: Building2, ar_livre: Trees };
const FOCUS: Muscle[] = ['peito', 'costas', 'ombros', 'biceps', 'triceps', 'core', 'gluteos', 'quadriceps', 'posterior'];

function Choice({ on, onClick, icon, t, d }: { on: boolean; onClick: () => void; icon?: ReactNode; t: string; d?: string }) {
  return (
    <button className="choice" aria-pressed={on} onClick={onClick} type="button">
      {icon && <span className="ic">{icon}</span>}
      <span className="grow"><span className="t">{t}</span>{d && <span className="d" style={{ display: 'block' }}>{d}</span>}</span>
      {on && <Check size={18} className="accent" />}
    </button>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" className="chip" aria-pressed={on} onClick={onClick}>{children}</button>;
}

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export function Onboarding({ editing = false }: { editing?: boolean }) {
  const { data, premium, saveProfile, saveRoutine, notify } = useStore();
  const p0 = data!.profile;
  const [p, setP] = useState<Profile>({ ...p0, minutes: p0.minutes || 45, days: p0.days.length ? p0.days : [1, 3, 5] });
  const [focus, setFocus] = useState<Muscle[]>(data!.routine?.inputs.focus ?? []);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [building, setBuilding] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const set = (patch: Partial<Profile>) => setP((x) => ({ ...x, ...patch }));

  const steps: { title: string; sub: string; ok: boolean; body: ReactNode }[] = [
    {
      title: 'Qual é o seu objetivo?', sub: 'A rotina é montada em volta dele.', ok: !!p.goal,
      body: <div className="stack" style={{ gap: 10 }}>{GOALS.map((g) => { const I = GOAL_IC[g.id]; return <Choice key={g.id} on={p.goal === g.id} onClick={() => set({ goal: g.id })} icon={<I size={20} />} t={g.t} d={g.d} />; })}</div>
    },
    {
      title: 'Qual é a sua experiência?', sub: 'Define volume, intensidade e exercícios.', ok: !!p.level,
      body: <div className="stack" style={{ gap: 10 }}>{LEVELS.map((l, i) => { const I = LEVEL_IC[i]; return <Choice key={l.id} on={p.level === l.id} onClick={() => set({ level: l.id })} icon={<I size={20} />} t={l.t} d={l.d} />; })}</div>
    },
    {
      title: 'Em quais dias você treina?', sub: 'Escolha de 1 a 6 dias. Deixe pelo menos um dia de descanso.', ok: p.days.length >= 1 && p.days.length <= 6,
      body: <div className="stack">
        <div className="week">{WEEKDAYS.map((w, i) => (
          <button key={w} type="button" onClick={() => set({ days: toggle(p.days, i).sort() })} aria-pressed={p.days.includes(i)} aria-label={w}>
            <div className="d">{w}</div>
            <div className={`c ${p.days.includes(i) ? 'done' : ''}`}>{w[0]}</div>
          </button>))}</div>
        <p className="muted small">{p.days.length} {p.days.length === 1 ? 'dia' : 'dias'} por semana{p.days.length > 6 ? '. Escolha no máximo 6.' : ''}</p>
      </div>
    },
    {
      title: 'Quanto tempo por treino?', sub: 'Já contando 5 minutos de aquecimento.', ok: p.minutes >= 15,
      body: <div className="grid3">{MINUTES.map((m) => (
        <button key={m} type="button" className="choice" aria-pressed={p.minutes === m} onClick={() => set({ minutes: m })} style={{ flexDirection: 'column', gap: 2, alignItems: 'center' }}>
          <span style={{ fontSize: 24, fontWeight: 700 }} className="num">{m}</span><span className="d">min</span>
        </button>))}</div>
    },
    {
      title: 'Onde você vai treinar?', sub: 'Mostramos só exercícios possíveis no local.', ok: !!p.place,
      body: <div className="stack" style={{ gap: 10 }}>{PLACES.map((l) => { const I = PLACE_IC[l.id]; return <Choice key={l.id} on={p.place === l.id} onClick={() => set({ place: l.id, equipment: l.id === 'academia' ? EQUIPS.map((e) => e.id) : p.place === 'academia' ? [] : p.equipment })} icon={<I size={20} />} t={l.t} d={l.d} />; })}</div>
    },
    {
      title: 'Quais equipamentos você tem?', sub: 'Pode pular se não tiver nenhum. Exercícios com o peso do corpo sempre entram.', ok: true,
      body: <div className="chips wrap">{EQUIPS.map((e) => <Chip key={e.id} on={p.equipment.includes(e.id)} onClick={() => set({ equipment: toggle<Equip>(p.equipment, e.id) })}>{e.t}</Chip>)}</div>
    },
    {
      title: 'O que você mais gosta?', sub: 'Opcional. Esses tipos ganham prioridade.', ok: true,
      body: <div className="stack">
        <div className="chips wrap">{PREFS.map((e) => <Chip key={e.id} on={p.prefs.includes(e.id)} onClick={() => set({ prefs: toggle(p.prefs, e.id) })}>{e.t}</Chip>)}</div>
        <div className="glass card-tight stack" style={{ gap: 10, marginTop: 6 }}>
          <div className="row between"><h3>Foco por músculo</h3>{premium ? <span className="tag orange">Premium</span> : <span className="tag outline row" style={{ gap: 4 }}><Crown size={12} /> Premium</span>}</div>
          {premium
            ? <div className="chips wrap">{FOCUS.map((m) => <Chip key={m} on={focus.includes(m)} onClick={() => setFocus(toggle(focus, m).slice(-3))}>{MUSCLE_LABEL[m]}</Chip>)}</div>
            : <p className="muted small">Escolha até 3 grupos musculares para priorizar. Disponível no Premium.</p>}
        </div>
      </div>
    },
    {
      title: 'Alguma limitação?', sub: 'Opcional. Tiramos exercícios que costumam forçar essas regiões.', ok: true,
      body: <div className="stack">
        <div className="chips wrap">{RESTRICTIONS.map((e) => <Chip key={e.id} on={p.restrictions.includes(e.id)} onClick={() => set({ restrictions: toggle(p.restrictions, e.id) })}>{e.t}</Chip>)}</div>
        <div className="field"><label htmlFor="notes">Observações (opcional)</label>
          <textarea id="notes" className="input" maxLength={1000} value={p.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Ex.: cirurgia no joelho em 2024, liberado pelo médico" /></div>
        <p className="note">O Forja sugere treinos e não substitui avaliação de um profissional de educação física ou de saúde. Se você tem dor, lesão, doença ou está grávida, procure orientação antes de começar.</p>
      </div>
    }
  ];

  const s = steps[step];
  const last = step === steps.length - 1;

  const next = async () => {
    if (!s.ok) return;
    if (!last) { setDir(1); setStep(step + 1); return; }
    setBuilding(true); setErr(null);
    try {
      const inputs: RoutineInputs = { goal: p.goal, level: p.level, days: p.days, minutes: p.minutes, place: p.place, equipment: p.equipment, prefs: p.prefs, restrictions: p.restrictions, advanced: premium, focus: premium ? focus : [] };
      const routine = generateRoutine(inputs, { premium });
      const profile = { ...p, onboarded: true };
      await new Promise((r) => setTimeout(r, 1200)); // let the build animation play
      await saveProfile(profile);
      await saveRoutine(routine);
      notify(editing ? 'Rotina atualizada.' : 'Sua rotina está pronta.');
      go('rotina');
    } catch (e) { setErr(errMsg(e)); setBuilding(false); }
  };

  if (building) return <Building />;

  return (
    <div className="main" style={{ paddingBottom: 120 }}>
      <div className="stack">
        <div className="row between">
          <button className="icon-btn" aria-label="Voltar" onClick={() => (step ? (setDir(-1), setStep(step - 1)) : editing ? go('perfil') : undefined)} style={{ visibility: step || editing ? 'visible' : 'hidden' }}><ArrowLeft size={20} /></button>
          <span className="muted small num">{step + 1} de {steps.length}</span>
          <span style={{ width: 46 }} />
        </div>
        <Bar value={(step + 1) / steps.length} />
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div key={step} className="stack" initial={{ opacity: 0, x: 30 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 * dir }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
            <div className="stack" style={{ gap: 6, marginTop: 8 }}><h1>{s.title}</h1><p className="muted">{s.sub}</p></div>
            {s.body}
          </motion.div>
        </AnimatePresence>
        {err && <p className="error" role="alert">{err}</p>}
      </div>
      <div style={{ position: 'fixed', left: 0, right: 0, bottom: 0, padding: '16px 18px max(18px, env(safe-area-inset-bottom))', background: 'linear-gradient(180deg, transparent, var(--bg) 40%)' }}>
        <div style={{ maxWidth: 724, margin: '0 auto' }}>
          <button className="btn btn-primary btn-block" disabled={!s.ok} onClick={next}>{last ? (editing ? 'Atualizar minha rotina' : 'Montar minha rotina') : 'Continuar'}</button>
        </div>
      </div>
    </div>
  );
}

function Building() {
  const lines = ['analisando objetivo', 'escolhendo exercícios', 'ajustando séries e descanso', 'organizando a semana'];
  return (
    <div style={{ minHeight: '100%', display: 'grid', placeItems: 'center', padding: 24 }}>
      <div className="stack" style={{ alignItems: 'center', gap: 22 }}>
        <Activity size={30} className="accent" />
        <h2>Montando sua rotina</h2>
        <div className="mono small" style={{ display: 'grid', gap: 8 }}>
          {lines.map((l, i) => (
            <motion.div key={l} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 * i }}>
              <span className="accent">{'▓'.repeat(3 + i * 3)}</span><span className="faint">{'░'.repeat(12 - i * 3)}</span>  <span className="muted">{l}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
