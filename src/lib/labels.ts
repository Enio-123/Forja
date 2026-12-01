import type { Category, Equip, Goal, Level, Place, Pref, Restriction } from './types';

export const GOALS: { id: Goal; t: string; d: string }[] = [
  { id: 'emagrecer', t: 'Emagrecer', d: 'Gastar mais energia e reduzir gordura' },
  { id: 'hipertrofia', t: 'Ganhar massa', d: 'Aumentar o volume muscular' },
  { id: 'forca', t: 'Ficar mais forte', d: 'Levantar mais carga com boa técnica' },
  { id: 'condicionamento', t: 'Condicionamento', d: 'Mais fôlego e resistência' },
  { id: 'saude', t: 'Saúde e bem-estar', d: 'Mexer o corpo com regularidade' }
];
export const LEVELS: { id: Level; t: string; d: string }[] = [
  { id: 'iniciante', t: 'Iniciante', d: 'Treino há menos de 6 meses ou estou voltando' },
  { id: 'intermediario', t: 'Intermediário', d: 'Treino com regularidade há mais de 6 meses' },
  { id: 'avancado', t: 'Avançado', d: 'Treino há anos e domino a técnica' }
];
export const PLACES: { id: Place; t: string; d: string }[] = [
  { id: 'casa', t: 'Em casa', d: 'Espaço pequeno, poucos equipamentos' },
  { id: 'academia', t: 'Na academia', d: 'Máquinas, barras e pesos livres' },
  { id: 'ar_livre', t: 'Ao ar livre', d: 'Praça, parque ou quadra' }
];
export const EQUIPS: { id: Equip; t: string }[] = [
  { id: 'halteres', t: 'Halteres' }, { id: 'elastico', t: 'Elástico' }, { id: 'kettlebell', t: 'Kettlebell' },
  { id: 'banco', t: 'Banco' }, { id: 'barra_fixa', t: 'Barra fixa' }, { id: 'barra', t: 'Barra e anilhas' },
  { id: 'maquinas', t: 'Máquinas' }, { id: 'corda', t: 'Corda' }
];
export const PREFS: { id: Pref; t: string }[] = [
  { id: 'forca', t: 'Força' }, { id: 'cardio', t: 'Cardio' }, { id: 'core', t: 'Abdômen' }, { id: 'mobilidade', t: 'Mobilidade' }
];
export const RESTRICTIONS: { id: Restriction; t: string }[] = [
  { id: 'joelho', t: 'Joelho' }, { id: 'lombar', t: 'Lombar' }, { id: 'ombro', t: 'Ombro' }, { id: 'punho', t: 'Punho' },
  { id: 'impacto', t: 'Evitar saltos e impacto' }, { id: 'cardiaca', t: 'Condição cardíaca ou pressão alta' }, { id: 'gestacao', t: 'Gestação' }
];
export const CATEGORY_LABEL: Record<Category, string> = { forca: 'Força', cardio: 'Cardio', core: 'Abdômen', mobilidade: 'Mobilidade' };
export const LEVEL_LABEL: Record<Level, string> = { iniciante: 'Iniciante', intermediario: 'Intermediário', avancado: 'Avançado' };
export const GOAL_LABEL = Object.fromEntries(GOALS.map((g) => [g.id, g.t])) as Record<Goal, string>;
export const PLACE_LABEL = Object.fromEntries(PLACES.map((g) => [g.id, g.t])) as Record<Place, string>;
export const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const WEEKDAYS_LONG = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
export const MINUTES = [20, 30, 45, 60, 75];

export function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}
export const firstName = (n: string) => n.trim().split(/\s+/)[0] || '';
