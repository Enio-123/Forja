import { AnimatePresence, motion } from 'framer-motion';
import { BarChart3, Dumbbell, Home as HomeIc, Play, User } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { go, useRoute } from './lib/router';
import { nextWorkout } from './lib/schedule';
import { sameDay } from './lib/stats';
import { useStore } from './lib/store';
import { Auth, NewPassword } from './screens/Auth';
import { Evolution } from './screens/Evolution';
import { ExerciseDetail, Library } from './screens/Exercise';
import { Home } from './screens/Home';
import { Onboarding } from './screens/Onboarding';
import { Premium } from './screens/Premium';
import { ProfileScreen } from './screens/Profile';
import { RoutineScreen } from './screens/Routine';
import { Train } from './screens/Train';
import { Intro, Spinner } from './ui/kit';

const TABS = [
  { id: 'inicio', label: 'Início', Icon: HomeIc },
  { id: 'rotina', label: 'Rotina', Icon: Dumbbell },
  { id: 'treinar', label: 'Treinar', Icon: Play },
  { id: 'evolucao', label: 'Evolução', Icon: BarChart3 },
  { id: 'perfil', label: 'Perfil', Icon: User }
];

function introSeen() { try { return sessionStorage.getItem('forja:intro') === '1'; } catch { return false; } }

export function App() {
  const { status, data, error, toast, reload } = useStore();
  const [intro, setIntro] = useState(() => !introSeen() && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const endIntro = useCallback(() => { setIntro(false); try { sessionStorage.setItem('forja:intro', '1'); } catch { /* ignore */ } }, []);
  const route = useRoute();

  useEffect(() => { window.scrollTo(0, 0); }, [route.join('/')]);

  let content: JSX.Element;
  if (status === 'loading') content = <div className="main"><Spinner /></div>;
  else if (status === 'recovery') content = <NewPassword />;
  else if (status === 'signedOut') content = <Auth />;
  else if (status === 'error' || !data) content = (
    <div className="main stack" style={{ alignItems: 'center', textAlign: 'center', paddingTop: 80 }}>
      <h2>Não foi possível carregar</h2><p className="muted">{error}</p>
      <button className="btn btn-primary" onClick={reload}>Tentar de novo</button>
    </div>
  );
  else if (!data.profile.onboarded) content = <Onboarding />;
  else if (route[0] === 'configurar') content = <Onboarding editing />;
  else if (route[0] === 'treino' && route[1]) content = <Train dayKey={route[1]} />;
  else content = <Shell route={route} />;

  return (
    <>
      <AnimatePresence>{intro && <Intro onDone={endIntro} />}</AnimatePresence>
      {!intro && content}
      <AnimatePresence>
        {toast && <motion.div className="toast" role="status" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>{toast}</motion.div>}
      </AnimatePresence>
    </>
  );
}

function Shell({ route }: { route: string[] }) {
  const { data } = useStore();
  const page = route[0];
  const active = page === 'exercicio' || page === 'biblioteca' ? 'rotina' : page === 'premium' ? 'perfil' : page;

  const startNext = () => {
    const r = data!.routine;
    if (!r) return go('configurar');
    const doneToday = data!.sessions.some((s) => sameDay(new Date(s.startedAt), new Date()));
    const n = nextWorkout(r, new Date(), doneToday);
    if (n) go('treino', n.day.key);
  };

  let screen: JSX.Element;
  switch (page) {
    case 'rotina': screen = <RoutineScreen />; break;
    case 'evolucao': screen = <Evolution />; break;
    case 'perfil': screen = <ProfileScreen />; break;
    case 'premium': screen = <Premium />; break;
    case 'biblioteca': screen = <Library />; break;
    case 'exercicio': screen = <ExerciseDetail id={route[1] ?? ''} />; break;
    default: screen = <Home />;
  }

  return (
    <div className="shell">
      <main className="main">
        <AnimatePresence mode="wait"><motion.div key={route.join('/')}>{screen}</motion.div></AnimatePresence>
      </main>
      <nav className="nav" aria-label="Navegação principal">
        {TABS.map(({ id, label, Icon }) => {
          const on = active === id || (id === 'inicio' && !TABS.some((t) => t.id === active));
          return (
            <button key={id} aria-label={label} title={label} aria-current={on && id !== 'treinar' ? 'page' : undefined} onClick={() => (id === 'treinar' ? startNext() : go(id))}
              style={id === 'treinar' ? { color: 'var(--orange)' } : undefined}>
              {on && id !== 'treinar' && <motion.span layoutId="navpill" className="pill-bg" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
              <Icon size={22} strokeWidth={1.8} {...(id === 'treinar' ? { fill: 'currentColor' } : {})} />
            </button>
          );
        })}
      </nav>
    </div>
  );
}
