import { motion } from 'framer-motion';
import { BarChart3, Camera, ChevronRight, Crown, Download, KeyRound, LogOut, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import { GOAL_LABEL, LEVEL_LABEL, PLACE_LABEL, PREFS, RESTRICTIONS, WEEKDAYS } from '../lib/labels';
import { canInstall, install, isIOS, isStandalone, onInstallChange } from '../lib/install';
import { go } from '../lib/router';
import { errMsg, useStore } from '../lib/store';
import type { Profile } from '../lib/types';
import { fade, Sheet } from '../ui/kit';

export function Avatar({ profile, large = false }: { profile: Profile; large?: boolean }) {
  const initials = profile.name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '·';
  return <div className={`avatar ${large ? 'lg' : ''}`}>{profile.avatar ? <img src={profile.avatar} alt="" /> : initials}</div>;
}

async function resizeImage(file: File, size = 256): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('tipo');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const c = document.createElement('canvas'); c.width = c.height = size;
    const s = Math.min(img.width, img.height);
    c.getContext('2d')!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}

const num = (v: string, min: number, max: number) => { const n = parseFloat(v.replace(',', '.')); return isFinite(n) && n >= min && n <= max ? n : null; };

export function ProfileScreen() {
  const { data, premium, saveProfile, signOut, deleteAccount, notify } = useStore();
  const p = data!.profile;
  const plan = data!.plan;
  const fileRef = useRef<HTMLInputElement>(null);
  const [edit, setEdit] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [, force] = useState(0);
  useEffect(() => onInstallChange(() => force((x) => x + 1)), []);

  const onPhoto = async (f?: File) => {
    if (!f) return;
    try { const avatar = await resizeImage(f); await saveProfile({ ...p, avatar }); notify('Foto atualizada.'); }
    catch (e) { notify(e instanceof Error && e.message === 'tipo' ? 'Escolha um arquivo de imagem.' : errMsg(e)); }
  };

  const trialLeft = plan.trialEndsAt ? Math.ceil((new Date(plan.trialEndsAt).getTime() - Date.now()) / 86400000) : 0;
  const Row = ({ k, v }: { k: string; v: string }) => <div className="row between small" style={{ padding: '6px 0' }}><span className="muted">{k}</span><span style={{ textAlign: 'right' }}>{v}</span></div>;

  return (
    <motion.div {...fade} className="stack" style={{ gap: 20 }}>
      <h1>Perfil</h1>
      <section className="glass card row" style={{ gap: 16 }}>
        <button style={{ position: 'relative' }} onClick={() => fileRef.current?.click()} aria-label="Trocar foto de perfil">
          <Avatar profile={p} large />
          <span className="icon-btn" style={{ position: 'absolute', right: -4, bottom: -4, width: 34, height: 34, background: 'var(--orange)', color: '#1b0d03', border: 0 }}><Camera size={16} /></span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onPhoto(e.target.files?.[0])} />
        <div className="grow">
          <h2>{p.name || 'Sem nome'}</h2>
          <p className="muted small" style={{ wordBreak: 'break-all' }}>{p.email}</p>
          <span className={premium ? 'tag orange' : 'tag'} style={{ display: 'inline-block', marginTop: 8 }}>{plan.tier === 'premium' ? 'Premium' : premium ? `Teste Premium · ${trialLeft} ${trialLeft === 1 ? 'dia' : 'dias'}` : 'Plano gratuito'}</span>
        </div>
      </section>

      <div className="desk-grid stack" style={{ gap: 20 }}>
        <div className="stack" style={{ gap: 20 }}>
          <section className="glass card stack" style={{ gap: 4 }}>
            <div className="row between" style={{ marginBottom: 6 }}><h3>Informações pessoais</h3><button className="link small" onClick={() => setEdit(true)}>Editar</button></div>
            <Row k="Ano de nascimento" v={p.birthYear ? String(p.birthYear) : '—'} />
            <Row k="Altura" v={p.heightCm ? `${p.heightCm} cm` : '—'} />
            <Row k="Peso" v={p.weightKg ? `${p.weightKg.toLocaleString('pt-BR')} kg` : '—'} />
          </section>

          <section className="glass card stack" style={{ gap: 4 }}>
            <div className="row between" style={{ marginBottom: 6 }}><h3>Treino</h3><button className="link small row" style={{ gap: 4 }} onClick={() => go('configurar')}><RefreshCw size={13} /> Atualizar rotina</button></div>
            <Row k="Objetivo" v={p.goal ? GOAL_LABEL[p.goal] : '—'} />
            <Row k="Nível" v={p.level ? LEVEL_LABEL[p.level] : '—'} />
            <Row k="Dias" v={p.days.map((d) => WEEKDAYS[d]).join(', ') || '—'} />
            <Row k="Tempo por treino" v={`${p.minutes} min`} />
            <Row k="Local" v={p.place ? PLACE_LABEL[p.place] : '—'} />
            <Row k="Preferências" v={p.prefs.map((x) => PREFS.find((y) => y.id === x)?.t).join(', ') || '—'} />
            <Row k="Limitações" v={p.restrictions.map((x) => RESTRICTIONS.find((y) => y.id === x)?.t).join(', ') || 'Nenhuma'} />
          </section>
        </div>

        <div className="stack" style={{ gap: 10 }}>
          <button className="list-item" onClick={() => go('premium')}>
            <span className="thumb" style={{ width: 44, height: 44, borderRadius: 14 }}><Crown size={20} className="accent" /></span>
            <span className="grow"><h3>Assinatura</h3><span className="muted small">{premium ? 'Ver benefícios e gerenciar' : 'Conhecer o Premium'}</span></span>
            <ChevronRight size={18} className="faint" />
          </button>
          <button className="list-item" onClick={() => go('evolucao')}>
            <span className="thumb" style={{ width: 44, height: 44, borderRadius: 14 }}><BarChart3 size={20} className="accent" /></span>
            <span className="grow"><h3>Histórico</h3><span className="muted small">{data!.sessions.length} treinos registrados</span></span>
            <ChevronRight size={18} className="faint" />
          </button>
          {!isStandalone() && (canInstall() || isIOS()) && (
            <button className="list-item" onClick={async () => { if (canInstall()) { if (await install()) notify('App instalado.'); } else notify('No iPhone: toque em Compartilhar e depois em Adicionar à Tela de Início.'); }}>
              <span className="thumb" style={{ width: 44, height: 44, borderRadius: 14 }}><Download size={20} className="accent" /></span>
              <span className="grow"><h3>Instalar o app</h3><span className="muted small">Abre em tela cheia, direto da tela inicial</span></span>
            </button>
          )}
          <button className="list-item" onClick={() => setPwOpen(true)}>
            <span className="thumb" style={{ width: 44, height: 44, borderRadius: 14 }}><KeyRound size={20} className="accent" /></span>
            <span className="grow"><h3>Alterar senha</h3></span>
          </button>
          <button className="list-item" onClick={() => signOut()}>
            <span className="thumb" style={{ width: 44, height: 44, borderRadius: 14 }}><LogOut size={20} /></span>
            <span className="grow"><h3>Sair</h3></span>
          </button>
          <button className="list-item" onClick={() => setDelOpen(true)}>
            <span className="thumb" style={{ width: 44, height: 44, borderRadius: 14 }}><Trash2 size={20} color="var(--danger)" /></span>
            <span className="grow"><h3 style={{ color: 'var(--danger)' }}>Excluir conta</h3><span className="muted small">Apaga perfil, rotina e histórico</span></span>
          </button>
          <p className="tiny faint" style={{ textAlign: 'center', marginTop: 8 }}>{api.mode === 'local' ? 'Dados salvos neste aparelho' : 'Dados salvos na sua conta'}{api.pending() ? ` · ${api.pending()} treino(s) aguardando internet` : ''}</p>
        </div>
      </div>

      <InfoSheet open={edit} onClose={() => setEdit(false)} />
      <PasswordSheet open={pwOpen} onClose={() => setPwOpen(false)} />
      <Sheet open={delOpen} onClose={() => setDelOpen(false)} label="Excluir conta">
        <div className="stack">
          <h2>Excluir sua conta?</h2>
          <p className="muted">Seu perfil, sua rotina, seus treinos e registros de peso serão apagados. Isso não pode ser desfeito.</p>
          <button className="btn btn-danger btn-block" onClick={async () => { try { await deleteAccount(); } catch (e) { notify(errMsg(e)); } }}>Excluir definitivamente</button>
          <button className="btn btn-ghost btn-block" onClick={() => setDelOpen(false)}>Cancelar</button>
        </div>
      </Sheet>
    </motion.div>
  );
}

function InfoSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, saveProfile, notify } = useStore();
  const p = data!.profile;
  const [name, setName] = useState(p.name);
  const [year, setYear] = useState(p.birthYear ? String(p.birthYear) : '');
  const [h, setH] = useState(p.heightCm ? String(p.heightCm) : '');
  const [w, setW] = useState(p.weightKg ? String(p.weightKg).replace('.', ',') : '');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (open) { setName(p.name); setYear(p.birthYear ? String(p.birthYear) : ''); setH(p.heightCm ? String(p.heightCm) : ''); setW(p.weightKg ? String(p.weightKg).replace('.', ',') : ''); setErr(null); } }, [open, p]);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setErr('Digite seu nome.');
    const by = year ? num(year, 1900, new Date().getFullYear() - 5) : null;
    const hc = h ? num(h, 80, 260) : null;
    const wk = w ? num(w, 20, 400) : null;
    if ((year && by === null) || (h && hc === null) || (w && wk === null)) return setErr('Confira os valores: ano válido, altura entre 80 e 260 cm e peso entre 20 e 400 kg.');
    try { await saveProfile({ ...p, name: name.trim(), birthYear: by, heightCm: hc, weightKg: wk }); notify('Informações salvas.'); onClose(); }
    catch (x) { setErr(errMsg(x)); }
  };
  return (
    <Sheet open={open} onClose={onClose} label="Editar informações">
      <form className="stack" onSubmit={submit} noValidate>
        <h2>Informações pessoais</h2>
        <div className="field"><label htmlFor="pn">Nome</label><input id="pn" className="input" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} /></div>
        <div className="grid3">
          <div className="field"><label htmlFor="py">Nascimento</label><input id="py" className="input" inputMode="numeric" placeholder="2008" value={year} onChange={(e) => setYear(e.target.value)} /></div>
          <div className="field"><label htmlFor="ph">Altura (cm)</label><input id="ph" className="input" inputMode="numeric" value={h} onChange={(e) => setH(e.target.value)} /></div>
          <div className="field"><label htmlFor="pw">Peso (kg)</label><input id="pw" className="input" inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} /></div>
        </div>
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn btn-primary btn-block">Salvar</button>
      </form>
    </Sheet>
  );
}

function PasswordSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { notify } = useStore();
  const [pw, setPw] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pw.length < 8) return setErr('A senha precisa ter pelo menos 8 caracteres.');
    try { await api.updatePassword(pw); notify('Senha alterada.'); setPw(''); setErr(null); onClose(); }
    catch (x) { setErr(errMsg(x)); }
  };
  return (
    <Sheet open={open} onClose={onClose} label="Alterar senha">
      <form className="stack" onSubmit={submit} noValidate>
        <h2>Alterar senha</h2>
        <div className="field"><label htmlFor="cp">Nova senha</label><input id="cp" className="input" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn btn-primary btn-block">Salvar nova senha</button>
      </form>
    </Sheet>
  );
}
