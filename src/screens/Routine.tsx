import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeftRight, BookOpen, Clock, Crown, Play, RefreshCw, Timer } from 'lucide-react';
import { useState } from 'react';
import { getExercise } from '../data/exercises';
import { dayMinutes, isDeloadWeek, programWeek, progressed, swapOptions } from '../lib/generator';
import { CATEGORY_LABEL, GOAL_LABEL, LEVEL_LABEL, PLACE_LABEL, WEEKDAYS_LONG } from '../lib/labels';
import { go } from '../lib/router';
import { errMsg, useStore } from '../lib/store';
import type { RoutineItem } from '../lib/types';
import { Figure } from '../ui/Figure';
import { Empty, fade, listItem, Sheet } from '../ui/kit';

export const fmtItem = (it: RoutineItem) => `${it.sets} × ${it.reps != null ? `${it.reps} reps` : `${it.seconds}s`}`;

export function RoutineScreen() {
  const { data, premium, saveRoutine, notify } = useStore();
  const routine = data!.routine;
  const today = new Date().getDay();
  const [sel, setSel] = useState(() => routine?.days.find((d) => d.weekday === today)?.key ?? routine?.days[0]?.key ?? 'A');
  const [swap, setSwap] = useState<number | null>(null);

  if (!routine) return (
    <motion.div {...fade} className="stack">
      <h1>Minha rotina</h1>
      <Empty title="Nenhuma rotina" text="Responda algumas perguntas e montamos uma rotina para você." action={<button className="btn btn-primary" onClick={() => go('configurar')}>Montar rotina</button>} />
    </motion.div>
  );

  const week = programWeek(routine);
  const day = routine.days.find((d) => d.key === sel) ?? routine.days[0];
  const items = day.items.map((it) => progressed(it, week));
  const inp = routine.inputs;

  const doSwap = async (idx: number, exId: string) => {
    const days = routine.days.map((d) => d.key !== day.key ? d : { ...d, items: d.items.map((it, i) => (i === idx ? { ...it, exerciseId: exId, reps: getExercise(exId)!.mode === 'reps' ? it.reps ?? 10 : null, seconds: getExercise(exId)!.mode === 'tempo' ? it.seconds ?? 30 : null } : it)) });
    const fixed = days.map((d) => ({ ...d, estMinutes: dayMinutes(d.items) }));
    try { await saveRoutine({ ...routine, days: fixed }); notify('Exercício trocado.'); setSwap(null); }
    catch (e) { notify(errMsg(e)); }
  };

  return (
    <motion.div {...fade} className="stack" style={{ gap: 20 }}>
      <header className="row between">
        <div><h1>Minha rotina</h1><p className="muted small">Semana {week + 1} do programa</p></div>
        <div className="row" style={{ gap: 8 }}>
          <button className="icon-btn" aria-label="Biblioteca de exercícios" onClick={() => go('biblioteca')}><BookOpen size={20} /></button>
          <button className="icon-btn" aria-label="Atualizar rotina" onClick={() => go('configurar')}><RefreshCw size={19} /></button>
        </div>
      </header>

      <div className="chips">
        {inp.goal && <span className="tag outline">{GOAL_LABEL[inp.goal]}</span>}
        {inp.level && <span className="tag">{LEVEL_LABEL[inp.level]}</span>}
        {inp.place && <span className="tag">{PLACE_LABEL[inp.place]}</span>}
        <span className="tag">{inp.minutes} min</span>
        <span className="tag">{routine.days.length}× por semana</span>
      </div>

      {isDeloadWeek(week) && <p className="note ok">Semana de recuperação: uma série a menos em cada exercício para o corpo assimilar o treino.</p>}
      {routine.warnings.map((w) => <p key={w} className="note warn">{w}</p>)}

      <div className="chips" role="tablist" aria-label="Dias de treino">
        {routine.days.map((d) => (
          <button key={d.key} role="tab" aria-selected={d.key === day.key} className="chip" aria-pressed={d.key === day.key} onClick={() => setSel(d.key)}>
            <strong>{d.key}</strong> <span className="small">{WEEKDAYS_LONG[d.weekday]}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.section key={day.key} className="stack" style={{ gap: 12 }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <div className="glass card row between">
            <div>
              <h2>Treino {day.key} · {day.title}</h2>
              <div className="meta"><span><Clock size={14} /> cerca de {day.estMinutes} min</span><span>{day.focus}</span></div>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => go('treino', day.key)}><Play size={16} fill="currentColor" /> Treinar</button>
          </div>
          <div className="list-item" style={{ background: 'transparent' }}>
            <div className="thumb mono accent" style={{ fontSize: 13 }}>5'</div>
            <div className="grow"><h3>Aquecimento</h3><div className="muted small">5 minutos de movimentos leves: marcha, rotação de braços e quadril.</div></div>
          </div>
          {items.map((it, i) => {
            const ex = getExercise(it.exerciseId);
            if (!ex) return null;
            return (
              <motion.div key={it.exerciseId + i} className="list-item" {...listItem(i)}>
                <button className="thumb" onClick={() => go('exercicio', ex.id)} aria-label={`Ver ${ex.name}`}><Figure exerciseId={ex.id} size={62} playing={false} ghost={false} /></button>
                <button className="grow" style={{ textAlign: 'left' }} onClick={() => go('exercicio', ex.id)}>
                  <div className="row between"><h3>{ex.name}</h3><span className="tag">{CATEGORY_LABEL[ex.category]}</span></div>
                  <div className="meta"><span>{fmtItem(it)}</span><span><Timer size={14} /> {it.restSec}s descanso</span></div>
                </button>
                <button className="icon-btn" style={{ width: 38, height: 38 }} aria-label={`Trocar ${ex.name}`} onClick={() => setSwap(i)}><ArrowLeftRight size={16} /></button>
              </motion.div>
            );
          })}
        </motion.section>
      </AnimatePresence>

      <Sheet open={swap !== null} onClose={() => setSwap(null)} label="Trocar exercício">
        {swap !== null && (() => {
          const it = day.items[swap];
          const cur = getExercise(it.exerciseId)!;
          const opts = swapOptions(it, inp, premium);
          return (
            <div className="stack">
              <h2>Trocar {cur.name}</h2>
              {!premium ? (
                <div className="stack">
                  <p className="muted">Trocar exercícios da rotina faz parte da personalização avançada do Premium.</p>
                  <button className="btn btn-primary" onClick={() => go('premium')}><Crown size={18} /> Ver Premium</button>
                </div>
              ) : opts.length ? opts.map((o) => (
                <button key={o.id} className="list-item" onClick={() => doSwap(swap, o.id)}>
                  <div className="thumb"><Figure exerciseId={o.id} size={62} playing={false} ghost={false} /></div>
                  <div className="grow"><h3>{o.name}</h3><div className="muted small">{o.description}</div></div>
                </button>
              )) : <p className="muted">Não há outra opção compatível com seu local, equipamentos e limitações.</p>}
            </div>
          );
        })()}
      </Sheet>
    </motion.div>
  );
}
