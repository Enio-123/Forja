import { motion } from 'framer-motion';
import { Clock, Crown, Dumbbell, Flame, Play, Repeat } from 'lucide-react';
import { getExercise } from '../data/exercises';
import { sparkline } from '../data/ascii';
import { firstName, greeting, WEEKDAYS, WEEKDAYS_LONG } from '../lib/labels';
import { go } from '../lib/router';
import { nextWorkout } from '../lib/schedule';
import { doneWeekdays, fmtDuration, sameDay, startOfWeek, totals, weeklyCounts, weekStreak, sessionsBetween } from '../lib/stats';
import { useStore } from '../lib/store';
import { AsciiAnim, Empty, EMPTY_ART, fade, listItem, Ring } from '../ui/kit';
import { Avatar } from './Profile';

export function Home() {
  const { data, premium } = useStore();
  const { profile, routine, sessions } = data!;
  const now = new Date();
  const weekStart = startOfWeek(now);
  const done = doneWeekdays(sessions, now);
  const doneToday = sessions.some((s) => sameDay(new Date(s.startedAt), now));
  const nxt = routine ? nextWorkout(routine, now, doneToday) : null;
  const planned = routine?.days.length ?? 0;
  const weekSessions = sessionsBetween(sessions, weekStart, new Date(weekStart.getTime() + 7 * 86400000));
  const wk = totals(weekSessions);
  const weekly = weeklyCounts(sessions, 8, now);
  const streak = weekStreak(sessions, now);
  const trainDays = new Set(routine?.days.map((d) => d.weekday));

  const when = !nxt ? '' : nxt.inDays === 0 ? 'Hoje' : nxt.inDays === 1 ? 'Amanhã' : `Na ${WEEKDAYS_LONG[nxt.day.weekday]}`;

  return (
    <motion.div {...fade} className="stack" style={{ gap: 22 }}>
      <header className="row between">
        <button className="row" onClick={() => go('perfil')} style={{ gap: 12, textAlign: 'left' }}>
          <Avatar profile={profile} />
          <div>
            <div className="muted small">{greeting(now)}</div>
            <h2>{firstName(profile.name) || 'Atleta'}</h2>
          </div>
        </button>
        <button className="icon-btn" aria-label={premium ? 'Seu plano Premium' : 'Conhecer o Premium'} onClick={() => go('premium')}>
          <Crown size={20} color={premium ? 'var(--orange)' : undefined} />
        </button>
      </header>

      <section aria-label="Semana" className="week">
        {WEEKDAYS.map((w, i) => {
          const d = new Date(weekStart.getTime() + i * 86400000);
          const isToday = i === now.getDay();
          const cls = done.has(i) ? 'done' : isToday ? 'today' : trainDays.has(i) ? 'plan' : '';
          return (
            <div key={w}>
              <div className={`d ${isToday ? 'today-l' : ''}`}>{w}</div>
              <div className={`c ${cls}`} aria-label={`${w} ${d.getDate()}${done.has(i) ? ', treino feito' : trainDays.has(i) ? ', dia de treino' : ''}`}>{d.getDate()}</div>
            </div>
          );
        })}
      </section>

      <div className="desk-grid stack" style={{ gap: 22 }}>
        <div className="stack" style={{ gap: 22 }}>
          {nxt ? (
            <motion.section className="card-hero" {...listItem(0)}>
              <div className="row between" style={{ alignItems: 'flex-start' }}>
                <div className="stack" style={{ gap: 4 }}>
                  <span className="tiny" style={{ color: 'var(--orange-hi)', textTransform: 'uppercase', letterSpacing: '0.12em' }}>{doneToday && nxt.inDays > 0 ? 'Treino de hoje concluído' : 'Próximo treino'} · {when}</span>
                  <h2 style={{ fontSize: 22 }}>Treino {nxt.day.key} · {nxt.day.title}</h2>
                  <span className="muted small">{nxt.day.focus}</span>
                </div>
                <AsciiAnim anim={getExercise(nxt.day.items[0]?.exerciseId ?? '')?.anim ?? 'agachar'} size={8} />
              </div>
              <div className="meta" style={{ marginTop: 14 }}>
                <span><Clock size={15} /> {nxt.day.estMinutes} min</span>
                <span><Dumbbell size={15} /> {nxt.day.items.length} exercícios</span>
                <span><Repeat size={15} /> {nxt.day.items.reduce((s, i) => s + i.sets, 0)} séries</span>
              </div>
              <button className="btn btn-white btn-block" style={{ marginTop: 18 }} onClick={() => go('treino', nxt.day.key)}>
                <Play size={18} fill="currentColor" /> {nxt.inDays === 0 ? 'Começar treino' : 'Treinar agora mesmo assim'}
              </button>
            </motion.section>
          ) : (
            <Empty art={EMPTY_ART} title="Sem rotina ainda" text="Responda algumas perguntas e montamos sua rotina." action={<button className="btn btn-primary" onClick={() => go('configurar')}>Montar rotina</button>} />
          )}

          <motion.section className="grid3" {...listItem(1)}>
            <div className="glass card-tight" style={{ display: 'grid', placeItems: 'center', gap: 6 }}>
              <Ring value={planned ? wk.sessions / planned : 0} size={74} stroke={7}><span className="num" style={{ fontWeight: 700 }}>{wk.sessions}/{planned}</span></Ring>
              <span className="tiny muted">na semana</span>
            </div>
            <div className="glass card-tight stack" style={{ gap: 4, justifyContent: 'center' }}>
              <Flame size={18} className="accent" />
              <span className="ring-label">{sessions.length}</span>
              <span className="tiny muted">treinos feitos</span>
            </div>
            <div className="glass card-tight stack" style={{ gap: 4, justifyContent: 'center' }}>
              <Clock size={18} className="accent" />
              <span className="ring-label" style={{ fontSize: 20 }}>{fmtDuration(wk.activeSec)}</span>
              <span className="tiny muted">ativo na semana</span>
            </div>
          </motion.section>
        </div>

        <div className="stack" style={{ gap: 22 }}>
          <motion.button className="glass card stack" style={{ textAlign: 'left', gap: 10 }} onClick={() => go('evolucao')} {...listItem(2)}>
            <div className="row between"><h3>Evolução</h3><span className="small accent">Ver tudo</span></div>
            {sessions.length ? <>
              <div className="spark" style={{ fontSize: 26 }} aria-hidden="true">{sparkline(weekly.map((w) => w.count))}</div>
              <div className="row between small muted"><span>Treinos por semana, últimas 8</span><span>{streak} {streak === 1 ? 'semana seguida' : 'semanas seguidas'}</span></div>
            </> : <p className="muted small">Seu gráfico aparece aqui depois do primeiro treino.</p>}
          </motion.button>

          {nxt && (
            <section className="stack" style={{ gap: 12 }}>
              <div className="section-head"><h2>Exercícios do treino {nxt.day.key}</h2><button onClick={() => go('rotina')}>Ver rotina</button></div>
              <div className="chips" style={{ gap: 12 }}>
                {nxt.day.items.map((it, i) => {
                  const ex = getExercise(it.exerciseId);
                  if (!ex) return null;
                  return (
                    <motion.button key={it.exerciseId} className="glass" style={{ width: 168, flex: 'none', padding: 12, textAlign: 'left', borderRadius: 22 }} onClick={() => go('exercicio', ex.id)} {...listItem(i)}>
                      <div className="ascii-box" style={{ height: 104, padding: 6 }}><AsciiAnim anim={ex.anim} size={8} /></div>
                      <div style={{ fontWeight: 600, marginTop: 10, whiteSpace: 'normal', lineHeight: 1.25 }}>{ex.name}</div>
                      <div className="meta"><span>{it.sets} × {it.reps ?? `${it.seconds}s`}</span></div>
                    </motion.button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </motion.div>
  );
}
