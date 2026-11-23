import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { humanError } from '../lib/scale.js'
import Logo from './Logo.jsx'

export default function AuthPanel({ initialMode = 'signup', intent, onBack }) {
  const [mode, setMode] = useState(initialMode === 'login' ? 'login' : 'signup')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError(''); setInfo(''); setBusy(true)
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: name.trim() } },
        })
        if (error) throw error
        if (!data.session) setInfo('Мы отправили письмо для подтверждения. Откройте его и вернитесь сюда.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
      }
    } catch (err) {
      setError(humanError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-wrap">
      <button className="link back" onClick={onBack}>← на главную</button>
      <form className="auth card" onSubmit={submit}>
        <Logo />
        <h2>{mode === 'signup' ? 'Создать аккаунт' : 'С возвращением'}</h2>
        {intent === 'demo' && <p className="note">После входа вы попадёте в демо-команду с историей за 8 недель.</p>}
        <div className="seg">
          <button type="button" className={mode === 'signup' ? 'on' : ''} onClick={() => setMode('signup')}>Регистрация</button>
          <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Вход</button>
        </div>
        {mode === 'signup' && (
          <label className="field">
            <span>Имя в команде</span>
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={40} placeholder="Например, Саид" autoComplete="nickname" />
          </label>
        )}
        <label className="field">
          <span>Почта</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@mail.ru" autoComplete="email" />
        </label>
        <label className="field">
          <span>Пароль</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6}
            placeholder="не короче 6 символов" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
        </label>
        {error && <p className="err" role="alert">{error}</p>}
        {info && <p className="ok">{info}</p>}
        <button className="btn primary wide" disabled={busy}>
          {busy ? 'Секунду…' : mode === 'signup' ? 'Зарегистрироваться' : 'Войти'}
        </button>
        <p className="fine">Ваши ответы видите только вы. Руководителю доступны лишь средние по команде.</p>
      </form>
    </div>
  )
}
