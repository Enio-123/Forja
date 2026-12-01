import { AnimatePresence, motion } from 'framer-motion';
import { useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import { validateCredentials } from '../lib/backend';
import { errMsg, useStore } from '../lib/store';
import { fade, Wordmark } from '../ui/kit';

type Mode = 'entrar' | 'criar' | 'esqueci';

const HERO = `╭──────────────────────╮
│  ▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░  │
│  ▓▓▓▓▓▓▓▓░░░░░░░░░░  │
│  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░  │
╰──────────────────────╯`;

export function Auth() {
  const [mode, setMode] = useState<Mode>('entrar');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr(null); setInfo(null);
    if (mode === 'esqueci') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return setErr('Digite um e-mail válido.');
    } else {
      const v = validateCredentials(email, password, mode === 'criar' ? name : undefined);
      if (v) return setErr(v);
    }
    setBusy(true);
    try {
      if (mode === 'entrar') await api.signIn(email, password);
      else if (mode === 'criar') {
        const r = await api.signUp(name, email, password);
        if (r.needsConfirm) { setInfo('Conta criada. Abra o link que enviamos para o seu e-mail para ativar e depois entre aqui.'); setMode('entrar'); }
      } else {
        await api.requestReset(email);
        setInfo('Se existir uma conta com esse e-mail, você vai receber um link para criar uma nova senha.');
      }
    } catch (x) { setErr(errMsg(x)); }
    finally { setBusy(false); }
  };

  const switchTo = (m: Mode) => { setMode(m); setErr(null); setInfo(null); };

  return (
    <motion.div {...fade} style={{ minHeight: '100%', display: 'grid', placeItems: 'center', padding: '32px 18px' }}>
      <div style={{ width: '100%', maxWidth: 420 }} className="stack">
        <Wordmark />
        <div className="ascii" style={{ fontSize: 12, margin: '18px 0 4px' }} aria-hidden="true">{HERO}</div>
        <h1>{mode === 'criar' ? 'Crie sua conta' : mode === 'esqueci' ? 'Recuperar senha' : 'Bem-vindo de volta'}</h1>
        <p className="muted">{mode === 'criar' ? 'Sua rotina personalizada fica pronta em menos de um minuto.' : mode === 'esqueci' ? 'Enviamos um link para você criar uma nova senha.' : 'Entre para ver o treino de hoje.'}</p>

        {api.mode === 'local' && (
          <p className="note">Versão deste aparelho: sua conta e seus treinos ficam salvos só neste navegador.</p>
        )}

        <form className="stack" onSubmit={submit} noValidate>
          <AnimatePresence initial={false}>
            {mode === 'criar' && (
              <motion.div className="field" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <label htmlFor="name">Nome</label>
                <input id="name" className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
              </motion.div>
            )}
          </AnimatePresence>
          <div className="field">
            <label htmlFor="email">E-mail</label>
            <input id="email" className="input" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {mode !== 'esqueci' && (
            <div className="field">
              <label htmlFor="pw">Senha</label>
              <input id="pw" className="input" type="password" autoComplete={mode === 'criar' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
              {mode === 'criar' && <span className="tiny faint">Mínimo de 8 caracteres.</span>}
            </div>
          )}
          {err && <p className="error" role="alert">{err}</p>}
          {info && <p className="note ok" role="status">{info}</p>}
          <button className="btn btn-primary btn-block" disabled={busy} type="submit">
            {busy ? 'Aguarde...' : mode === 'criar' ? 'Criar conta' : mode === 'esqueci' ? 'Enviar link' : 'Entrar'}
          </button>
        </form>

        <div className="stack" style={{ gap: 10, alignItems: 'center', marginTop: 4 }}>
          {mode === 'entrar' && <>
            <button className="link" onClick={() => switchTo('criar')}>Criar uma conta</button>
            <button className="muted small" onClick={() => switchTo('esqueci')}>Esqueci minha senha</button>
          </>}
          {mode !== 'entrar' && <button className="link" onClick={() => switchTo('entrar')}>Já tenho conta</button>}
        </div>
      </div>
    </motion.div>
  );
}

export function NewPassword() {
  const { finishRecovery, notify } = useStore();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pw.length < 8) return setErr('A senha precisa ter pelo menos 8 caracteres.');
    if (pw !== pw2) return setErr('As senhas não são iguais.');
    setBusy(true); setErr(null);
    try { await api.updatePassword(pw); notify('Senha alterada.'); finishRecovery(); }
    catch (x) { setErr(errMsg(x)); }
    finally { setBusy(false); }
  };
  return (
    <motion.div {...fade} style={{ minHeight: '100%', display: 'grid', placeItems: 'center', padding: 18 }}>
      <form className="stack" style={{ width: '100%', maxWidth: 420 }} onSubmit={submit} noValidate>
        <Wordmark />
        <h1 style={{ marginTop: 16 }}>Nova senha</h1>
        <div className="field"><label htmlFor="np">Nova senha</label><input id="np" className="input" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
        <div className="field"><label htmlFor="np2">Repita a senha</label><input id="np2" className="input" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Salvando...' : 'Salvar nova senha'}</button>
      </form>
    </motion.div>
  );
}
