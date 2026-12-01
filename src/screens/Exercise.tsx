import { motion } from 'framer-motion';
import { ArrowLeft, Clock, Crown, Dumbbell, Lock, Pause, Play, Search, Target } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EXERCISES, getExercise } from '../data/exercises';
import { MUSCLE_LABEL } from '../lib/generator';
import { CATEGORY_LABEL, EQUIPS, LEVEL_LABEL } from '../lib/labels';
import { back, go } from '../lib/router';
import { useStore } from '../lib/store';
import type { Category } from '../lib/types';
import { BodyMap } from '../ui/BodyMap';
import { Figure } from '../ui/Figure';
import { exerciseProgress } from '../lib/stats';
import { LineChart, metricFmt } from '../ui/charts';
import { Empty, fade, listItem } from '../ui/kit';

const EQUIP_LABEL = Object.fromEntries(EQUIPS.map((e) => [e.id, e.t])) as Record<string, string>;
const LEVEL_TAG = { iniciante: 'tag orange', intermediario: 'tag outline', avancado: 'tag' } as const;

export function ExerciseDetail({ id }: { id: string }) {
  const { data, premium } = useStore();
  const ex = getExercise(id);
  const [playing, setPlaying] = useState(true);
  // best set of each session: heaviest load when loads were logged, otherwise reps (or the longest hold)
  const progress = useMemo(() => {
    if (!ex) return null;
    const p = exerciseProgress(data!.sessions, ex.id, ex.mode === 'tempo');
    return { ...p, points: premium ? p.points : p.points.slice(-12) };
  }, [data, ex, premium]);

  if (!ex) return <Empty title="Exercício não encontrado" text="Ele pode ter sido removido." action={<button className="btn btn-ghost" onClick={() => go('rotina')}>Voltar</button>} />;
  const locked = ex.premium && !premium;

  return (
    <motion.div {...fade} className="stack" style={{ gap: 18 }}>
      <div className="row between">
        <button className="icon-btn" aria-label="Voltar" onClick={() => back('rotina')}><ArrowLeft size={20} /></button>
        <span className={LEVEL_TAG[ex.level]}>{LEVEL_LABEL[ex.level]}</span>
      </div>
      <div className="fig-stage fig-stage-lg" style={{ position: 'relative' }}>
        <Figure exerciseId={ex.id} fill playing={playing} />
        <button className="icon-btn" style={{ position: 'absolute', left: 12, bottom: 12, width: 40, height: 40 }} onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pausar demonstração' : 'Reproduzir demonstração'}>
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
      </div>
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <div className="stack" style={{ gap: 6 }}>
          <h1 style={{ fontSize: 24 }}>{ex.name}</h1>
          <div className="meta">
            <span><Dumbbell size={14} /> {ex.equipment.map((e) => (e === 'nenhum' ? 'Peso do corpo' : EQUIP_LABEL[e])).join(' + ')}</span>
            <span><Clock size={14} /> {ex.mode === 'tempo' ? 'Por tempo' : 'Por repetições'}</span>
          </div>
        </div>
        <span className="tag">{CATEGORY_LABEL[ex.category]}</span>
      </div>
      {locked && (
        <div className="note row" style={{ gap: 10 }}><Lock size={16} /> <span className="grow">Exercício da biblioteca ampliada do Premium.</span><button className="link small" onClick={() => go('premium')}>Ver</button></div>
      )}
      <p className="muted">{ex.description}</p>
      <section className="glass card stack" style={{ gap: 10 }}>
        <h3>Como fazer</h3>
        <ol style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 8 }} className="small">{ex.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        <p className="small" style={{ color: 'var(--orange-hi)' }}>Dica: {ex.tip}</p>
      </section>
      <section className="glass card stack" style={{ gap: 10 }}>
        <div className="row" style={{ gap: 8 }}><Target size={16} className="accent" /><h3>Músculos trabalhados</h3></div>
        <BodyMap muscles={ex.muscles} />
        <div className="chips wrap" style={{ justifyContent: 'center' }}>{ex.muscles.map((m, i) => <span key={m} className={i === 0 ? 'tag orange' : 'tag'}>{MUSCLE_LABEL[m]}{i === 0 ? ' · principal' : ''}</span>)}</div>
      </section>
      <section className="glass card stack" style={{ gap: 12 }}>
        <h3>Meu progresso</h3>
        {progress && progress.points.length ? <>
          <LineChart fmt={metricFmt(progress.metric)} zero={progress.metric !== 'kg'} head={['Treino', progress.metric === 'kg' ? 'Carga' : progress.metric === 's' ? 'Tempo' : 'Repetições']}
            label={`${progress.metric === 'kg' ? 'Maior carga' : progress.metric === 's' ? 'Maior tempo' : 'Mais repetições'} em cada treino de ${ex.name}`}
            points={progress.points.map((p) => {
              const d = new Date(p.t);
              return { x: p.t, y: p.value, axis: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`, label: d.toLocaleDateString('pt-BR'), note: p.reps ? `${p.reps} reps` : undefined };
            })} />
          <p className="tiny muted">{progress.metric === 'kg' ? 'Maior carga em cada treino.' : progress.metric === 's' ? 'Maior tempo em cada treino.' : 'Mais repetições em uma série, em cada treino. Registre a carga para acompanhar o peso.'}{progress.points.length === 1 ? ' Faça mais um treino para ver a linha.' : ''}</p>
        </> : <p className="muted small">Faça este exercício em um treino para ver sua evolução aqui.</p>}
      </section>
    </motion.div>
  );
}

const CATS: (Category | 'todos')[] = ['todos', 'forca', 'cardio', 'core', 'mobilidade'];

export function Library() {
  const { premium } = useStore();
  const [cat, setCat] = useState<Category | 'todos'>('todos');
  const [q, setQ] = useState('');
  const list = EXERCISES.filter((e) => (cat === 'todos' || e.category === cat) && e.name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').includes(q.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')));
  const lockedCount = EXERCISES.filter((e) => e.premium).length;
  return (
    <motion.div {...fade} className="stack" style={{ gap: 18 }}>
      <div className="row">
        <button className="icon-btn" aria-label="Voltar" onClick={() => back('rotina')}><ArrowLeft size={20} /></button>
        <h1>Exercícios</h1>
      </div>
      <div style={{ position: 'relative' }}>
        <Search size={18} style={{ position: 'absolute', left: 16, top: 17, color: 'var(--muted)' }} />
        <input className="input" style={{ paddingLeft: 46 }} placeholder="Buscar exercício" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar exercício" />
      </div>
      <div className="chips">{CATS.map((c) => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c === 'todos' ? 'Todos' : CATEGORY_LABEL[c]}</button>)}</div>
      {!premium && <p className="note row" style={{ gap: 8 }}><Crown size={16} className="accent" /> {lockedCount} exercícios fazem parte da biblioteca ampliada do Premium.</p>}
      <div className="stack" style={{ gap: 10 }}>
        {list.map((e, i) => (
          <motion.button key={e.id} className="list-item" onClick={() => go('exercicio', e.id)} {...listItem(Math.min(i, 10))}>
            <div className="thumb"><Figure exerciseId={e.id} size={62} playing={false} /></div>
            <div className="grow">
              <div className="row between"><h3>{e.name}</h3>{e.premium && !premium ? <Lock size={15} className="faint" /> : <span className={LEVEL_TAG[e.level]}>{LEVEL_LABEL[e.level]}</span>}</div>
              <div className="meta"><span>{CATEGORY_LABEL[e.category]}</span><span>{e.muscles.slice(0, 2).map((m) => MUSCLE_LABEL[m]).join(', ')}</span></div>
            </div>
          </motion.button>
        ))}
        {!list.length && <p className="muted">Nenhum exercício encontrado.</p>}
      </div>
    </motion.div>
  );
}
