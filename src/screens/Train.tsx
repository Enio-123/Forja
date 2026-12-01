import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Pause, Play, Plus, SkipForward, Square, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getExercise } from '../data/exercises';
import { asciiBar } from '../data/ascii';
import { cryptoId, programWeek, progressed } from '../lib/generator';
import { go } from '../lib/router';
import { fmtClock, fmtDuration, lastSetsFor } from '../lib/stats';
import { errMsg, useStore } from '../lib/store';
import type { ExerciseLog, RoutineDay, Session, SetLog } from '../lib/types';
import { AsciiAnim, Bar, Empty, EMPTY_ART, Sheet } from '../ui/kit';

const KEY = 'forja:treino-atual';
interface Live { dayKey: string; routineId: string; startedAt: string; activeSec: number; ex: number; logs: ExerciseLog[]; }

function beep() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC(); const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.value = 880; g.gain.setValueAtTime(0.18, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.36);
  } catch { /* sound is optional */ }
  try { navigator.vibrate?.([120, 60, 120]); } catch { /* optional */ }
}

export function Train({ dayKey }: { dayKey: string }) {
  const { data } = useStore();
  const routine = data!.routine;
  const day = routine?.days.find((d) => d.key === dayKey);
  if (!routine || !day) return <div className="main"><Empty art={EMPTY_ART} title="Treino não encontrado" text="Monte ou atualize sua rotina primeiro." action={<button className="btn btn-primary" onClick={() => go('rotina')}>Ver rotina</button>} /></div>;
  return <TrainRun day={{ ...day, items: day.items.map((i) => progressed(i, programWeek(routine))) }} routineId={routine.id} />;
}

function TrainRun({ day, routineId }: { day: RoutineDay; routineId: string }) {
  const { data, addSession, notify } = useStore();
  const sessions = data!.sessions;

  const fresh = useCallback((): Live => ({
    dayKey: day.key, routineId, startedAt: new Date().toISOString(), activeSec: 0, ex: 0,
    logs: day.items.map((it) => {
      const last = lastSetsFor(sessions, it.exerciseId);
      return { exerciseId: it.exerciseId, sets: Array.from({ length: it.sets }, (_, k): SetLog => ({ done: false, reps: it.reps, seconds: it.seconds, kg: last?.sets[Math.min(k, last.sets.length - 1)]?.kg ?? null })) };
    })
  }), [day, routineId, sessions]);

  const [live, setLive] = useState<Live>(() => {
    try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Live | null; if (s && s.dayKey === day.key && s.routineId === routineId && s.logs.length === day.items.length) return s; } catch { /* ignore */ }
    return fresh();
  });
  const [paused, setPaused] = useState(false);
  const [rest, setRest] = useState<{ left: number; total: number } | null>(null);
  const [work, setWork] = useState<{ left: number; total: number; set: number } | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [finished, setFinished] = useState<Session | null>(null);
  const [saving, setSaving] = useState(false);
  const [dir, setDir] = useState(1);

  useEffect(() => { if (!finished) try { localStorage.setItem(KEY, JSON.stringify(live)); } catch { /* ignore */ } }, [live, finished]);

  // Keep the screen on while training.
  useEffect(() => {
    let lock: { release(): Promise<void> } | null = null;
    const req = async () => { try { lock = await (navigator as unknown as { wakeLock?: { request(t: string): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen') ?? null; } catch { /* unsupported */ } };
    req();
    const vis = () => { if (document.visibilityState === 'visible') req(); };
    document.addEventListener('visibilitychange', vis);
    return () => { document.removeEventListener('visibilitychange', vis); lock?.release().catch(() => {}); };
  }, []);

  // One clock drives the session time, rest and timed sets.
  const tickRef = useRef<() => void>();
  tickRef.current = () => {
    if (paused || finished) return;
    setLive((l) => ({ ...l, activeSec: l.activeSec + 1 }));
    if (rest) { if (rest.left <= 1) { setRest(null); beep(); } else setRest({ ...rest, left: rest.left - 1 }); }
    if (work) {
      if (work.left <= 1) { beep(); setWork(null); completeSet(live.ex, work.set); }
      else setWork({ ...work, left: work.left - 1 });
    }
  };
  useEffect(() => { const t = setInterval(() => tickRef.current?.(), 1000); return () => clearInterval(t); }, []);

  const item = day.items[live.ex];
  const ex = getExercise(item.exerciseId)!;
  const log = live.logs[live.ex];
  const totalSets = live.logs.reduce((s, l) => s + l.sets.length, 0);
  const doneSets = live.logs.reduce((s, l) => s + l.sets.filter((x) => x.done).length, 0);
  const nextSet = log.sets.findIndex((s) => !s.done);
  const usesKg = ex.mode === 'reps' && ex.equipment.some((e) => e !== 'nenhum');
  const last = useMemo(() => lastSetsFor(sessions, item.exerciseId), [sessions, item.exerciseId]);

  const patchSet = (exI: number, setI: number, patch: Partial<SetLog>) =>
    setLive((l) => ({ ...l, logs: l.logs.map((lg, i) => (i !== exI ? lg : { ...lg, sets: lg.sets.map((s, k) => (k === setI ? { ...s, ...patch } : s)) })) }));

  function completeSet(exI: number, setI: number) {
    patchSet(exI, setI, { done: true });
    const lg = live.logs[exI];
    const remaining = lg.sets.filter((s, k) => !s.done && k !== setI).length;
    const it = day.items[exI];
    if (remaining > 0) setRest({ left: it.restSec, total: it.restSec });
    else if (exI < day.items.length - 1) { setRest({ left: Math.max(30, it.restSec), total: Math.max(30, it.restSec) }); setDir(1); setLive((l) => ({ ...l, ex: exI + 1 })); }
  }

  const toggleSet = (k: number) => {
    const s = log.sets[k];
    if (s.done) patchSet(live.ex, k, { done: false });
    else completeSet(live.ex, k);
  };

  const goEx = (to: number) => { if (to < 0 || to >= day.items.length) return; setDir(to > live.ex ? 1 : -1); setWork(null); setRest(null); setLive((l) => ({ ...l, ex: to })); };

  const finish = async () => {
    setConfirmEnd(false); setSaving(true);
    const s: Session = {
      id: cryptoId(), routineId: live.routineId, dayKey: day.key, dayTitle: day.title,
      startedAt: live.startedAt, endedAt: new Date().toISOString(), activeSec: live.activeSec,
      exercises: live.logs, completedSets: doneSets, totalSets,
      volumeKg: Math.round(live.logs.reduce((v, l) => v + l.sets.reduce((a, s) => a + (s.done ? (s.kg ?? 0) * (s.reps ?? 0) : 0), 0), 0)),
      effort: null
    };
    try { await addSession(s); localStorage.removeItem(KEY); setFinished(s); }
    catch (e) { notify(errMsg(e)); }
    finally { setSaving(false); }
  };

  const discard = () => { localStorage.removeItem(KEY); go('inicio'); };

  if (finished) return <Done session={finished} day={day} />;

  return (
    <div className="train">
      <header className="row between">
        <button className="icon-btn" aria-label="Encerrar treino" onClick={() => setConfirmEnd(true)}><X size={20} /></button>
        <div style={{ textAlign: 'center' }}>
          <div className="tiny muted">Treino {day.key} · {day.title}</div>
          <div className="mono num" style={{ fontSize: 18, fontWeight: 700 }} aria-label="Tempo de treino">{fmtClock(live.activeSec)}</div>
        </div>
        <button className="icon-btn" aria-label={paused ? 'Continuar' : 'Pausar'} onClick={() => setPaused(!paused)}>{paused ? <Play size={18} /> : <Pause size={18} />}</button>
      </header>

      <div className="stack" style={{ gap: 6 }}>
        <Bar value={doneSets / totalSets} />
        <div className="row between tiny muted"><span>Exercício {live.ex + 1} de {day.items.length}</span><span className="num">{doneSets}/{totalSets} séries</span></div>
      </div>

      <AnimatePresence mode="wait" custom={dir}>
        <motion.div key={live.ex} className="stack" style={{ gap: 14 }} initial={{ opacity: 0, x: 40 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 * dir }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
          <button className="ascii-box" style={{ height: 190 }} onClick={() => go('exercicio', ex.id)} aria-label={`Ver instruções de ${ex.name}`}>
            <AsciiAnim anim={ex.anim} size={17} paused={paused} />
          </button>
          <div className="row between" style={{ alignItems: 'flex-start' }}>
            <div>
              <h1 style={{ fontSize: 24 }}>{ex.name}</h1>
              <p className="muted small">{item.reps != null ? `${item.sets} séries de ${item.reps} repetições` : `${item.sets} séries de ${item.seconds} segundos`} · {item.restSec}s de descanso</p>
            </div>
          </div>
          <p className="small muted">{ex.steps[0]} {ex.tip}</p>
          {last && <p className="tiny" style={{ color: 'var(--orange-hi)' }}>Última vez: {last.sets.map((s) => (ex.mode === 'tempo' ? `${s.seconds}s` : `${s.kg ? s.kg + 'kg × ' : ''}${s.reps}`)).join('  ·  ')}</p>}
        </motion.div>
      </AnimatePresence>

      <section className="glass card stack" style={{ gap: 10 }} aria-label="Séries">
        <div className="set-row tiny muted"><span className="n">Série</span><span style={{ textAlign: 'center' }}>{ex.mode === 'tempo' ? 'Segundos' : usesKg ? 'Carga (kg)' : 'Carga'}</span><span style={{ textAlign: 'center' }}>{ex.mode === 'tempo' ? '' : 'Reps'}</span><span /></div>
        {log.sets.map((s, k) => (
          <div className="set-row" key={k}>
            <span className="n num">{k + 1}</span>
            {ex.mode === 'tempo' ? (
              <input className="input num" inputMode="numeric" aria-label={`Segundos da série ${k + 1}`} value={s.seconds ?? ''} onChange={(e) => patchSet(live.ex, k, { seconds: toNum(e.target.value, 600) })} />
            ) : usesKg ? (
              <input className="input num" inputMode="decimal" aria-label={`Carga da série ${k + 1}`} placeholder="—" value={s.kg ?? ''} onChange={(e) => patchSet(live.ex, k, { kg: toNum(e.target.value, 500, true) })} />
            ) : <span className="muted small" style={{ textAlign: 'center' }}>corpo</span>}
            {ex.mode === 'tempo' ? <span /> : <input className="input num" inputMode="numeric" aria-label={`Repetições da série ${k + 1}`} value={s.reps ?? ''} onChange={(e) => patchSet(live.ex, k, { reps: toNum(e.target.value, 200) })} />}
            <button className="check" aria-pressed={s.done} aria-label={s.done ? `Desmarcar série ${k + 1}` : `Marcar série ${k + 1} como feita`} onClick={() => toggleSet(k)}><Check size={20} /></button>
          </div>
        ))}
      </section>

      <div style={{ flex: 1 }} />

      {ex.mode === 'tempo' && nextSet >= 0 && !rest && (
        work
          ? <button className="btn btn-ghost btn-block" onClick={() => setWork(null)}><Square size={16} /> Parar cronômetro · <span className="num">{work.left}s</span></button>
          : <button className="btn btn-primary btn-block" onClick={() => { const secs = log.sets[nextSet].seconds ?? item.seconds ?? 30; setWork({ left: secs, total: secs, set: nextSet }); }}><Play size={18} fill="currentColor" /> Iniciar série {nextSet + 1} ({log.sets[nextSet].seconds ?? item.seconds}s)</button>
      )}
      {ex.mode === 'reps' && nextSet >= 0 && !rest && (
        <button className="btn btn-primary btn-block" onClick={() => completeSet(live.ex, nextSet)}><Check size={18} /> Concluir série {nextSet + 1}</button>
      )}
      {nextSet < 0 && live.ex === day.items.length - 1 && !rest && (
        <button className="btn btn-primary btn-block" disabled={saving} onClick={finish}>{saving ? 'Salvando...' : 'Finalizar treino'}</button>
      )}

      <div className="row between">
        <button className="btn btn-ghost btn-sm" disabled={live.ex === 0} onClick={() => goEx(live.ex - 1)}><ChevronLeft size={16} /> Anterior</button>
        {live.ex < day.items.length - 1
          ? <button className="btn btn-ghost btn-sm" onClick={() => goEx(live.ex + 1)}>Próximo exercício <ChevronRight size={16} /></button>
          : <button className="btn btn-ghost btn-sm" onClick={() => setConfirmEnd(true)}>Finalizar</button>}
      </div>

      <AnimatePresence>
        {work && (
          <motion.div className="overlay" style={{ alignItems: 'center' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="stack" style={{ alignItems: 'center', gap: 18 }}>
              <span className="muted">{ex.name} · série {work.set + 1}</span>
              <div className="big-timer" aria-live="polite">{work.left}</div>
              <div className="mono accent" aria-hidden="true">{asciiBar(1 - work.left / work.total, 18)}</div>
              <div className="row">
                <button className="btn btn-ghost" onClick={() => setPaused(!paused)}>{paused ? <Play size={18} /> : <Pause size={18} />} {paused ? 'Continuar' : 'Pausar'}</button>
                <button className="btn btn-white" onClick={() => { completeSet(live.ex, work.set); setWork(null); }}><Check size={18} /> Concluir</button>
              </div>
            </div>
          </motion.div>
        )}
        {rest && (
          <motion.div className="overlay" style={{ alignItems: 'center' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="stack" style={{ alignItems: 'center', gap: 18, padding: 20 }}>
              <span className="tiny" style={{ textTransform: 'uppercase', letterSpacing: '0.14em', color: 'var(--orange-hi)' }}>Descanso</span>
              <div className="big-timer" aria-live="polite">{fmtClock(rest.left)}</div>
              <div className="mono accent" aria-hidden="true">{asciiBar(1 - rest.left / rest.total, 18)}</div>
              <span className="muted small">A seguir: {getExercise(day.items[live.ex].exerciseId)?.name}{nextSet >= 0 ? `, série ${nextSet + 1}` : ''}</span>
              <div className="row">
                <button className="btn btn-ghost" onClick={() => setRest({ left: rest.left + 15, total: rest.total + 15 })}><Plus size={16} /> 15s</button>
                <button className="btn btn-white" onClick={() => setRest(null)}><SkipForward size={16} /> Pular</button>
              </div>
            </div>
          </motion.div>
        )}
        {paused && !work && (
          <motion.div className="overlay" style={{ alignItems: 'center' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="stack" style={{ alignItems: 'center', gap: 16 }}>
              <h2>Treino pausado</h2>
              <span className="mono num muted">{fmtClock(live.activeSec)}</span>
              <button className="btn btn-primary" onClick={() => setPaused(false)}><Play size={18} fill="currentColor" /> Continuar</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Sheet open={confirmEnd} onClose={() => setConfirmEnd(false)} label="Encerrar treino">
        <div className="stack">
          <h2>Encerrar o treino?</h2>
          <p className="muted">{doneSets ? `Você fez ${doneSets} de ${totalSets} séries. Salve para contar no seu histórico.` : 'Nenhuma série foi concluída ainda.'}</p>
          {doneSets > 0 && <button className="btn btn-primary btn-block" disabled={saving} onClick={finish}>Salvar e finalizar</button>}
          <button className="btn btn-ghost btn-block" onClick={() => setConfirmEnd(false)}>Continuar treinando</button>
          <button className="btn btn-danger btn-block" onClick={discard}>Descartar treino</button>
        </div>
      </Sheet>
    </div>
  );
}

function toNum(v: string, max: number, decimal = false): number | null {
  const s = v.replace(',', '.').replace(decimal ? /[^0-9.]/g : /[^0-9]/g, '');
  if (s === '') return null;
  const n = decimal ? Math.round(parseFloat(s) * 4) / 4 : parseInt(s, 10);
  if (!isFinite(n)) return null;
  return Math.min(max, Math.max(0, n));
}

const TROPHY = `   ╭─────╮
 ╭─┤ ▓▓▓ ├─╮
 ╰─┤ ▓▓▓ ├─╯
   ╰──┬──╯
    ══╧══`;

const EFFORT = ['Muito leve', 'Leve', 'Moderado', 'Difícil', 'Máximo'];

function Done({ session, day }: { session: Session; day: RoutineDay }) {
  const { addSession, notify } = useStore();
  const [effort, setEffort] = useState<number | null>(null);
  const pct = Math.round((session.completedSets / session.totalSets) * 100);
  const rate = async (n: number) => {
    setEffort(n);
    try { await addSession({ ...session, effort: n }); } catch (e) { notify(errMsg(e)); }
  };
  return (
    <div className="train" style={{ justifyContent: 'center' }}>
      <motion.div className="stack" style={{ alignItems: 'center', textAlign: 'center', gap: 16 }} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
        <motion.div className="ascii" style={{ fontSize: 16 }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} aria-hidden="true">{TROPHY}</motion.div>
        <h1>Treino concluído</h1>
        <p className="muted">Treino {day.key} · {day.title}</p>
      </motion.div>
      <div className="grid2" style={{ marginTop: 8 }}>
        {[
          ['Tempo', fmtDuration(session.activeSec)],
          ['Séries', `${session.completedSets}/${session.totalSets}`],
          ['Concluído', `${pct}%`],
          ['Volume', session.volumeKg ? `${session.volumeKg.toLocaleString('pt-BR')} kg` : '—']
        ].map(([k, v], i) => (
          <motion.div key={k} className="glass card-tight" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.07 }}>
            <div className="tiny muted">{k}</div><div className="ring-label" style={{ fontSize: 22 }}>{v}</div>
          </motion.div>
        ))}
      </div>
      <div className="glass card stack" style={{ gap: 10 }}>
        <h3>Como foi o esforço?</h3>
        <div className="chips wrap">{EFFORT.map((e, i) => <button key={e} className="chip" aria-pressed={effort === i + 1} onClick={() => rate(i + 1)}>{e}</button>)}</div>
      </div>
      <button className="btn btn-primary btn-block" onClick={() => go('inicio')}>Voltar ao início</button>
      <button className="btn btn-ghost btn-block" onClick={() => go('evolucao')}>Ver evolução</button>
    </div>
  );
}
