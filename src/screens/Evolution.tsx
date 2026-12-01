import { motion } from 'framer-motion';
import { Crown, Download, Lock, Plus, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { EXERCISES, getExercise } from '../data/exercises';
import { cryptoId, MUSCLE_LABEL } from '../lib/generator';
import { GOAL_LABEL } from '../lib/labels';
import { go } from '../lib/router';
import { comparePeriods, fmtDuration, pctChange, personalBests, progressByExercise, setsByMuscle, totals, weeklyStats, weeksFor, weekStreak } from '../lib/stats';
import { errMsg, useStore } from '../lib/store';
import type { Session } from '../lib/types';
import { ColumnChart, fmtKg, LineChart, metricFmt, Sparkline } from '../ui/charts';
import { Bar, Empty, fade, listItem, Sheet } from '../ui/kit';

const FREE_DAYS = 30;
const PERIODS = [{ d: 30, t: '30 dias' }, { d: 90, t: '3 meses' }, { d: 365, t: '1 ano' }, { d: 0, t: 'Tudo' }];
const TIMED = new Set(EXERCISES.filter((e) => e.mode === 'tempo').map((e) => e.id));
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function Locked({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <button className="glass card stack" style={{ gap: 8, textAlign: 'left' }} onClick={() => go('premium')}>
      <div className="row between"><h3>{title}</h3><span className="tag outline row" style={{ gap: 4 }}><Lock size={11} /> Premium</span></div>
      <p className="muted small">{children}</p>
    </button>
  );
}

export function Evolution() {
  const { data, premium, deleteSession, addBody, deleteBody, notify } = useStore();
  const { sessions, body, profile } = data!;
  const [period, setPeriod] = useState(30);
  const [open, setOpen] = useState<Session | null>(null);
  const [weightOpen, setWeightOpen] = useState(false);

  const days = premium ? period : FREE_DAYS;
  const visible = useMemo(() => {
    if (!days) return sessions;
    const from = Date.now() - days * 86400000;
    return sessions.filter((s) => new Date(s.startedAt).getTime() >= from);
  }, [sessions, days]);
  const t = totals(visible);
  const weekly = useMemo(() => weeklyStats(sessions, weeksFor(days, sessions)), [sessions, days]);
  const hasVolume = weekly.some((w) => w.volumeKg > 0);
  const progress = useMemo(() => progressByExercise(visible, TIMED, 5), [visible]);
  const cmp = comparePeriods(sessions, days || 30);
  const muscles = setsByMuscle(visible).slice(0, 8);
  const maxMuscle = Math.max(1, ...muscles.map((m) => m.sets));
  const prs = [...personalBests(sessions).entries()].filter(([, v]) => v.kg > 0).sort((a, b) => b[1].kg - a[1].kg).slice(0, 6);
  const streak = weekStreak(sessions);
  const hidden = sessions.length - visible.length;

  const exportCsv = () => {
    const rows = [['data', 'treino', 'duracao_min', 'series_feitas', 'series_total', 'volume_kg', 'esforco']];
    for (const s of [...sessions].reverse()) rows.push([s.startedAt.slice(0, 10), `${s.dayKey} ${s.dayTitle}`, String(Math.round(s.activeSec / 60)), String(s.completedSets), String(s.totalSets), String(s.volumeKg), s.effort ? String(s.effort) : '']);
    const blob = new Blob(['﻿' + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(';')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `forja-relatorio-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  if (!sessions.length) return (
    <motion.div {...fade} className="stack" style={{ gap: 18 }}>
      <h1>Evolução</h1>
      <Empty title="Nenhum treino ainda" text="Conclua seu primeiro treino para começar a acompanhar frequência, tempo e cargas." action={<button className="btn btn-primary" onClick={() => go('inicio')}>Ir para o treino de hoje</button>} />
      <WeightCard body={body} onAdd={() => setWeightOpen(true)} onDelete={async (id) => { try { await deleteBody(id); } catch (e) { notify(errMsg(e)); } }} goal={profile.goal ? GOAL_LABEL[profile.goal] : null} />
      <WeightSheet open={weightOpen} onClose={() => setWeightOpen(false)} onSave={addBody} />
    </motion.div>
  );

  const Delta = ({ cur, prev }: { cur: number; prev: number }) => {
    const p = pctChange(cur, prev);
    if (p === null) return <span className="tiny accent">novo</span>;
    const up = p >= 0;
    return <span className="tiny row" style={{ gap: 3, color: up ? 'var(--ok)' : 'var(--muted)' }}>{up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}{up ? '+' : ''}{p}%</span>;
  };

  return (
    <motion.div {...fade} className="stack" style={{ gap: 20 }}>
      <header className="row between">
        <h1>Evolução</h1>
        {premium ? <button className="icon-btn" aria-label="Baixar relatório" onClick={exportCsv}><Download size={19} /></button> : null}
      </header>

      <div className="chips">
        {PERIODS.map((p) => {
          const locked = !premium && p.d !== FREE_DAYS;
          return <button key={p.t} className="chip" aria-pressed={days === p.d} onClick={() => (locked ? go('premium') : setPeriod(p.d))}>{locked && <Lock size={12} />} {p.t}</button>;
        })}
      </div>

      <div className="grid2">
        {[['Treinos', String(t.sessions)], ['Tempo ativo', fmtDuration(t.activeSec)], ['Séries feitas', String(t.sets)], ['Semanas seguidas', String(streak)]].map(([k, v], i) => (
          <motion.div key={k} className="glass card-tight" {...listItem(i)}><div className="tiny muted">{k}</div><div className="ring-label" style={{ fontSize: 24 }}>{v}</div></motion.div>
        ))}
      </div>

      <div className="desk-grid stack" style={{ gap: 20 }}>
        <div className="stack" style={{ gap: 20 }}>
          <section className="glass card stack" style={{ gap: 14 }}>
            <div className="chart-head"><h3>Frequência semanal</h3><p className="tiny muted">Treinos por semana</p></div>
            <ColumnChart data={weekly.map((w) => ({ label: w.label, value: w.sessions, title: `Semana de ${w.label}` }))}
              fmt={(v) => plural(v, 'treino', 'treinos')} label="Treinos por semana" />
          </section>

          <section className="glass card stack" style={{ gap: 14 }}>
            <div className="chart-head"><h3>Volume semanal</h3><p className="tiny muted">Soma de carga × repetições das séries feitas</p></div>
            {hasVolume ? (
              <LineChart zero fmt={fmtKg} label="Volume levantado por semana, em kg" head={['Semana', 'Volume']}
                points={weekly.map((w) => ({ x: w.start, y: w.volumeKg, axis: w.label, label: `Semana de ${w.label}`, note: plural(w.sessions, 'treino', 'treinos') }))} />
            ) : <p className="muted small">Registre a carga (kg) das séries durante o treino para ver aqui o volume de cada semana.</p>}
          </section>

          <section className="glass card stack" style={{ gap: 4 }}>
            <div className="chart-head" style={{ marginBottom: 6 }}><h3>Evolução por exercício</h3><p className="tiny muted">Melhor série de cada treino no período</p></div>
            {progress.length ? progress.map((p) => {
              const f = metricFmt(p.metric);
              const first = p.points[0].value, last = p.points[p.points.length - 1].value, diff = Math.round((last - first) * 10) / 10;
              return (
                <button key={p.id} className="prog-row" onClick={() => go('exercicio', p.id)} aria-label={`${getExercise(p.id)?.name ?? p.id}: de ${f(first)} para ${f(last)} em ${plural(p.points.length, 'treino', 'treinos')}`}>
                  <span className="grow stack" style={{ gap: 2, minWidth: 0 }}>
                    <span className="small prog-name">{getExercise(p.id)?.name ?? p.id}</span>
                    <span className="tiny muted num">{f(first)} → {f(last)}</span>
                  </span>
                  <Sparkline values={p.points.map((x) => x.value)} />
                  <span className="prog-delta tiny num" style={{ color: diff > 0 ? 'var(--ok)' : 'var(--muted)' }}>
                    {diff > 0 ? <TrendingUp size={13} /> : diff < 0 ? <TrendingDown size={13} /> : null}
                    {diff === 0 ? 'igual' : `${diff > 0 ? '+' : '−'}${f(Math.abs(diff))}`}
                  </span>
                </button>
              );
            }) : <p className="muted small">Repita um exercício em dois treinos para ver a evolução dele aqui.</p>}
          </section>

          {premium ? (
            <section className="glass card stack" style={{ gap: 12 }}>
              <h3>Comparação: últimos {cmp.days} dias x {cmp.days} anteriores</h3>
              {[
                ['Treinos', cmp.current.sessions, cmp.previous.sessions, (v: number) => String(v)],
                ['Tempo ativo', cmp.current.activeSec, cmp.previous.activeSec, fmtDuration],
                ['Séries', cmp.current.sets, cmp.previous.sets, (v: number) => String(v)],
                ['Volume', cmp.current.volumeKg, cmp.previous.volumeKg, (v: number) => `${v.toLocaleString('pt-BR')} kg`]
              ].map(([k, c, p, f]) => (
                <div key={k as string} className="row between small">
                  <span className="muted">{k as string}</span>
                  <span className="row" style={{ gap: 10 }}><span className="faint">{(f as (v: number) => string)(p as number)}</span><span>→</span><strong>{(f as (v: number) => string)(c as number)}</strong><Delta cur={c as number} prev={p as number} /></span>
                </div>
              ))}
            </section>
          ) : <Locked title="Comparação entre períodos">Compare treinos, tempo, séries e volume com o período anterior.</Locked>}
        </div>

        <div className="stack" style={{ gap: 20 }}>
          {premium ? (
            <section className="glass card stack" style={{ gap: 10 }}>
              <h3>Séries por músculo</h3>
              {muscles.length ? muscles.map((m) => (
                <div key={m.muscle} className="row small" style={{ gap: 10 }}>
                  <span style={{ width: 92 }} className="muted">{MUSCLE_LABEL[m.muscle]}</span>
                  <span className="grow"><Bar value={m.sets / maxMuscle} /></span>
                  <span className="num">{m.sets}</span>
                </div>
              )) : <p className="muted small">Sem séries no período.</p>}
            </section>
          ) : <Locked title="Análise por músculo">Veja quantas séries cada grupo muscular recebeu.</Locked>}

          {premium ? (
            <section className="glass card stack" style={{ gap: 10 }}>
              <h3>Recordes de carga</h3>
              {prs.length ? prs.map(([id, v]) => (
                <div key={id} className="row between small"><span>{getExercise(id)?.name ?? id}</span><strong className="accent num">{v.kg} kg × {v.reps}</strong></div>
              )) : <p className="muted small">Registre cargas nos exercícios com peso para ver seus recordes.</p>}
            </section>
          ) : <Locked title="Recordes pessoais">Suas maiores cargas em cada exercício.</Locked>}

          <WeightCard body={body} onAdd={() => setWeightOpen(true)} onDelete={async (id) => { try { await deleteBody(id); } catch (e) { notify(errMsg(e)); } }} goal={profile.goal ? GOAL_LABEL[profile.goal] : null} />
        </div>
      </div>

      <section className="stack" style={{ gap: 10 }}>
        <div className="section-head"><h2>Histórico</h2><span className="tiny muted">{visible.length} treinos</span></div>
        {visible.map((s, i) => (
          <motion.button key={s.id} className="list-item" onClick={() => setOpen(s)} {...listItem(Math.min(i, 8))}>
            <div className="thumb" style={{ fontSize: 11, flexDirection: 'column', lineHeight: 1.2 }}>
              <span className="accent" style={{ fontSize: 20, fontWeight: 700 }}>{new Date(s.startedAt).getDate()}</span>
              <span className="muted">{new Date(s.startedAt).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span>
            </div>
            <div className="grow">
              <h3>Treino {s.dayKey} · {s.dayTitle}</h3>
              <div className="meta"><span>{fmtDuration(s.activeSec)}</span><span>{s.completedSets}/{s.totalSets} séries</span>{s.volumeKg ? <span>{s.volumeKg.toLocaleString('pt-BR')} kg</span> : null}</div>
            </div>
          </motion.button>
        ))}
        {!premium && hidden > 0 && (
          <button className="note row" style={{ gap: 8, textAlign: 'left' }} onClick={() => go('premium')}><Crown size={16} className="accent" /> {hidden} treinos mais antigos que {FREE_DAYS} dias ficam visíveis no histórico completo do Premium. Eles continuam salvos.</button>
        )}
      </section>

      <Sheet open={!!open} onClose={() => setOpen(null)} label="Detalhes do treino">
        {open && (
          <div className="stack">
            <h2>Treino {open.dayKey} · {open.dayTitle}</h2>
            <p className="muted small">{new Date(open.startedAt).toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short' })} · {fmtDuration(open.activeSec)}</p>
            {open.exercises.map((e) => {
              const ex = getExercise(e.exerciseId);
              const done = e.sets.filter((x) => x.done);
              return (
                <div key={e.exerciseId} className="glass card-tight">
                  <div className="row between"><h3>{ex?.name ?? e.exerciseId}</h3><span className="tiny muted">{done.length}/{e.sets.length}</span></div>
                  <div className="small muted num" style={{ marginTop: 4 }}>{done.length ? done.map((x) => (x.seconds != null && x.reps == null ? `${x.seconds}s` : `${x.kg ? x.kg + ' kg × ' : ''}${x.reps}`)).join(' · ') : 'não feito'}</div>
                </div>
              );
            })}
            <button className="btn btn-danger btn-block" onClick={async () => { try { await deleteSession(open.id); notify('Treino excluído.'); setOpen(null); } catch (e) { notify(errMsg(e)); } }}><Trash2 size={16} /> Excluir este treino</button>
          </div>
        )}
      </Sheet>
      <WeightSheet open={weightOpen} onClose={() => setWeightOpen(false)} onSave={addBody} />
    </motion.div>
  );
}

function WeightCard({ body, onAdd, onDelete, goal }: { body: { id: string; date: string; weightKg: number }[]; onAdd: () => void; onDelete: (id: string) => void; goal: string | null }) {
  const first = body[0], last = body[body.length - 1];
  const diff = first && last ? Math.round((last.weightKg - first.weightKg) * 10) / 10 : 0;
  return (
    <section className="glass card stack" style={{ gap: 12 }}>
      <div className="row between">
        <div><h3>Peso corporal</h3>{goal && <span className="tiny muted">Objetivo: {goal}</span>}</div>
        <button className="btn btn-ghost btn-sm" onClick={onAdd}><Plus size={15} /> Registrar</button>
      </div>
      {body.length ? <>
        <div className="row" style={{ gap: 16, alignItems: 'baseline' }}>
          <span className="ring-label">{last.weightKg.toLocaleString('pt-BR')} kg</span>
          {body.length > 1 && <span className="small muted">{diff > 0 ? '+' : ''}{diff.toLocaleString('pt-BR')} kg desde {new Date(first.date + 'T12:00').toLocaleDateString('pt-BR')}</span>}
        </div>
        {body.length > 1 && <LineChart endLabel={false} fmt={(v) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg`} label="Peso corporal ao longo do tempo" head={['Data', 'Peso']}
          points={body.map((x) => ({ x: new Date(x.date + 'T12:00').getTime(), y: x.weightKg, axis: x.date.slice(8, 10) + '/' + x.date.slice(5, 7), label: new Date(x.date + 'T12:00').toLocaleDateString('pt-BR') }))} />}
        <details><summary className="small muted" style={{ cursor: 'pointer' }}>Registros</summary>
          <div className="stack" style={{ gap: 6, marginTop: 8 }}>{[...body].reverse().map((b) => (
            <div key={b.id} className="row between small"><span>{new Date(b.date + 'T12:00').toLocaleDateString('pt-BR')}</span><span className="row"><strong className="num">{b.weightKg.toLocaleString('pt-BR')} kg</strong><button aria-label="Excluir registro" onClick={() => onDelete(b.id)}><Trash2 size={14} className="faint" /></button></span></div>
          ))}</div>
        </details>
      </> : <p className="muted small">Registre seu peso de tempos em tempos para acompanhar o objetivo.</p>}
    </section>
  );
}

function WeightSheet({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (e: { id: string; date: string; weightKg: number }) => Promise<void> }) {
  const { notify } = useStore();
  const [kg, setKg] = useState('');
  const [date, setDate] = useState(() => new Date().toLocaleDateString('sv-SE'));
  const [err, setErr] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n = parseFloat(kg.replace(',', '.'));
    if (!isFinite(n) || n < 20 || n > 400) return setErr('Digite um peso entre 20 e 400 kg.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > new Date().toLocaleDateString('sv-SE')) return setErr('Escolha uma data até hoje.');
    try { await onSave({ id: cryptoId(), date, weightKg: Math.round(n * 10) / 10 }); notify('Peso registrado.'); setKg(''); setErr(null); onClose(); }
    catch (x) { setErr(errMsg(x)); }
  };
  return (
    <Sheet open={open} onClose={onClose} label="Registrar peso">
      <form className="stack" onSubmit={submit} noValidate>
        <h2>Registrar peso</h2>
        <div className="grid2">
          <div className="field"><label htmlFor="kg">Peso (kg)</label><input id="kg" className="input" inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} placeholder="72,5" /></div>
          <div className="field"><label htmlFor="dt">Data</label><input id="dt" className="input" type="date" value={date} max={new Date().toLocaleDateString('sv-SE')} onChange={(e) => setDate(e.target.value)} /></div>
        </div>
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn btn-primary btn-block">Salvar</button>
      </form>
    </Sheet>
  );
}
