import { useCallback, useEffect, useState } from 'react'
import { supabase, isConfigured, rpc } from './lib/supabase.js'
import { humanError, plural, K_ANON } from './lib/scale.js'
import {Home,Demo,Overview} from './Studio.jsx'
import AuthPanel from './components/AuthPanel.jsx'
import Logo from './components/Logo.jsx'
import CheckIn from './components/CheckIn.jsx'

import MyHistory from './components/MyHistory.jsx'

const DEMO_CODE = 'DEMO42'
const store = {
  get: (k) => { try { return localStorage.getItem(k) } catch { return null } },
  set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch {} },
}

export default function App() {
  const [session, setSession] = useState(undefined)
  const [screen, setScreen] = useState({ name: 'landing' })

  useEffect(() => {
    if (!isConfigured) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const [hash,setHash]=useState(location.hash)
  useEffect(()=>{
    const update=()=>setHash(location.hash)
    window.addEventListener('hashchange',update)
    return ()=>window.removeEventListener('hashchange',update)
  },[])
  if(hash==='#demo') return <Demo exit={()=>{location.hash=''; window.scrollTo(0,0)}}/>
  if (!isConfigured) {
    return (
      <div className="auth-wrap">
        <div className="card auth">
          <Logo />
          <h2>Нужна настройка</h2>
          <p>Добавьте переменные <code>VITE_SUPABASE_URL</code> и <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> (см. README).</p>
        </div>
      </div>
    )
  }
  if (session === undefined) return <div className="boot"><Logo size={44} /></div>
  if (session) return <Dashboard key={session.user.id+hash} session={session} requested={hash.startsWith('#survey/')?hash.slice(8):null} />

  if (screen.name === 'auth') {
    return <AuthPanel initialMode={screen.mode} intent={screen.intent} onBack={() => setScreen({ name: 'landing' })} />
  }
  return <>
    {hash.startsWith('#survey/') && <div className="shell prompt">Войдите в аккаунт участника, чтобы открыть опрос своей команды.</div>}
    <Home start={mode=>{
      if(mode==='demo'){location.hash='demo';window.scrollTo(0,0);return}
      setScreen({name:'auth',mode})
    }}/>
  </>
}

function Dashboard({ session, requested }) {
  const [teams, setTeams] = useState(null)
  const [teamId, setTeamId] = useState(store.get('br:team'))
  const [error, setError] = useState('')
  const [modal, setModal] = useState(null)
  const name = session.user.user_metadata?.display_name || session.user.email

  const loadTeams = useCallback(async (preferId) => {
    try {
      const list = await rpc('my_teams')
      setTeams(list)
      setError('')
      const want = preferId || requested || store.get('br:team')
      if(requested && !preferId && !list.some(t=>t.id===requested)) setError('Команда из ссылки недоступна. Вступите по коду приглашения или смените аккаунт.')
      const pick = list.find((t) => t.id === want) || (!requested && list[0])
      setTeamId(pick ? pick.id : null)
    } catch (e) { setError(humanError(e)) }
  }, [requested])

  useEffect(() => { loadTeams() }, [loadTeams])

  useEffect(() => { store.set('br:team', teamId) }, [teamId])

  const team = teams?.find((t) => t.id === teamId)

  return (
    <div className="app">
      <aside className="side">
        <div className="side-top">
          <Logo /><button className="link" onClick={()=>location.hash="demo"}>Демо</button>
        </div>
        <div className="side-section">
          <span className="mini-cap">Мои команды</span>
          <nav className="team-list">
            {teams?.map((t) => (
              <button key={t.id} className={`team-item ${t.id === teamId ? 'on' : ''}`} onClick={() => {setError("");setTeamId(t.id);if(requested)location.hash="survey/"+t.id}}>
                <span className="team-ava">{t.name.slice(0, 1).toUpperCase()}</span>
                <span className="team-meta">
                  <b>{t.name}</b>
                  <small>{t.role === 'lead' ? 'руководитель' : 'участник'} · {t.member_count} {plural(t.member_count, ['человек', 'человека', 'человек'])}</small>
                </span>
              </button>
            ))}
          </nav>
          <div className="side-actions">
            <button className="btn small" onClick={() => setModal('create')}>+ Создать</button>
            <button className="btn small ghost" onClick={() => setModal('join')}>По коду</button>
          </div>
          {teams && !teams.some((t) => t.is_demo) && (
            <button className="link demo-link" onClick={async () => { try { const t = await rpc('join_team', { p_code: DEMO_CODE }); loadTeams(t.id) } catch (e) { setError(humanError(e)) } }}>
              Открыть демо-команду →
            </button>
          )}
        </div>
        <div className="side-user">
          <span className="user-ava">{String(name).slice(0, 1).toUpperCase()}</span>
          <span className="user-name">{name}</span>
          <button className="link" onClick={() => supabase.auth.signOut()}>Выйти</button>
        </div>
      </aside>

      <main className="main">
        {error && <p className="err banner" role="alert">{error}</p>}
        {teams === null ? (
          <div className="skeleton" />
        ) : team ? (
          <TeamView key={team.id} team={team} survey={team.id===requested} refresh={()=>loadTeams(team.id)} />
        ) : (
          <Empty onCreate={() => setModal('create')} onJoin={() => setModal('join')} onDemo={async () => {
            try { const t = await rpc('join_team', { p_code: DEMO_CODE }); loadTeams(t.id) } catch (e) { setError(humanError(e)) }
          }} />
        )}
      </main>

      {modal && <TeamModal kind={modal} onClose={() => setModal(null)} onDone={(t) => { setModal(null); loadTeams(t.id) }} />}
    </div>
  )
}

function Empty({ onCreate, onJoin, onDemo }) {
  return (
    <div className="empty-state">
      <span className="eyebrow">Начало</span>
      <h2>Выберите, с чего начать</h2>
      <div className="choice-grid">
        <button className="card choice" onClick={onCreate}><b>Я руководитель</b><span>Создам команду и получу код приглашения</span></button>
        <button className="card choice" onClick={onJoin}><b>Меня пригласили</b><span>Введу код от руководителя</span></button>
        <button className="card choice hot" onClick={onDemo}><b>Посмотреть демо</b><span>Общая команда Supabase. Используйте вымышленные оценки.</span></button>
      </div>
    </div>
  )
}

function TeamModal({ kind, onClose, onDone }) {
  const [v, setV] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function go(e) {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const t = kind === 'create' ? await rpc('create_team', { p_name: v }) : await rpc('join_team', { p_code: v })
      onDone(t)
    } catch (err) { setError(humanError(err)) } finally { setBusy(false) }
  }
  return (
    <div className="modal-bg" onClick={onClose}>
      <form className="modal card" onClick={(e) => e.stopPropagation()} onSubmit={go}>
        <h3>{kind === 'create' ? 'Новая команда' : 'Вступить в команду'}</h3>
        <label className="field">
          <span>{kind === 'create' ? 'Название' : 'Код приглашения'}</span>
          <input autoFocus value={v} onChange={(e) => setV(e.target.value)} required
            placeholder={kind === 'create' ? 'Например, Отдел разработки' : 'Например, 8F3A1C'}
            className={kind === 'join' ? 'mono upper' : ''} maxLength={60} />
        </label>
        {error && <p className="err">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Отмена</button>
          <button className="btn primary" disabled={busy}>{busy ? '…' : kind === 'create' ? 'Создать' : 'Вступить'}</button>
        </div>
      </form>
    </div>
  )
}

function TeamView({ team, survey, refresh }) {
  const [weeks, setWeeks] = useState(null)
  const [mine, setMine] = useState([])
  const [roster, setRoster] = useState(null)
  const [tab, setTab] = useState(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')
  async function copy(value,message) {
    try {await navigator.clipboard.writeText(value);setCopied(message);setTimeout(()=>setCopied(''),2500)}
    catch {window.prompt('Скопируйте вручную',value)}
  }

  const load = useCallback(async () => {
    try {
      const [radar, own] = await Promise.all([
        rpc('team_radar', { p_team: team.id, p_weeks: 8 }),
        supabase.from('checkins').select('*').eq('team_id', team.id).order('week_start', { ascending: false }).limit(26),
      ])
      if (own.error) throw own.error
      setWeeks(radar)
      setMine(own.data)
      if (team.role === 'lead') setRoster(await rpc('team_roster', { p_team: team.id }))
      return { radar, own: own.data }
    } catch (e) { setError(humanError(e)) }
  }, [team.id, team.role])

  useEffect(() => {
    load().then((r) => {
      if (!r) return
      const cw = r.radar[r.radar.length - 1]?.week_start
      setTab(!survey && (team.role==='lead'||team.is_demo||r.own.some(c=>c.week_start===cw))?'radar':'checkin')
    })
  }, [load, survey, team.role, team.is_demo])

  if (error) return <p className="err banner">{error} <button className="btn" onClick={()=>location.reload()}>Повторить</button></p>
  if (!weeks || !tab) return <div className="skeleton" />

  const current = weeks[weeks.length - 1]
  const myCurrent = mine.find((c) => c.week_start === current.week_start)

  return (
    <div className="team-view">
      <header className="team-head">
        <div>
          <span className="eyebrow">{team.is_demo ? 'Демо-команда' : team.role === 'lead' ? 'Вы руководитель' : 'Вы участник'}</span>
          <h1>{team.name}</h1>
          <p className="sub">
            {team.member_count} {plural(team.member_count, ['участник', 'участника', 'участников'])} · на этой неделе ответили {current.respondents}
            {current.respondents < K_ANON && ` — до открытия радара нужно ещё ${K_ANON - current.respondents}`}
          </p>
        </div>
        <div className="tools">
          {team.invite_code && !team.is_demo && <button className="invite" onClick={()=>copy(team.invite_code,'Код скопирован')}>
            <small>Код приглашения</small><b className="mono">{team.invite_code}</b>
          </button>}
          <button className="btn small" title="Для участников команды. Можно добавить в задачу CRM" onClick={()=>copy(location.origin+location.pathname+'#survey/'+team.id,'Ссылка скопирована')}>Ссылка на опрос</button>
          <button className="btn small" onClick={()=>{load();refresh();setCopied('');}}>Обновить</button>
          <small role="status">{copied}</small>
        </div>
      </header>

      {team.is_demo && <p className="fine">Общая демо-команда Supabase. Используйте только вымышленные оценки. Для примера с тремя ответами откройте «Демо».</p>}
      <div className="tabs" role="tablist">
        {[
          ['checkin', myCurrent ? 'Мой чек-ин ✓' : 'Чек-ин'],
          ['radar', 'Радар команды'],
          ['me', 'Моя динамика'],
          ...(team.role === 'lead' ? [['team', 'Состав']] : []),
        ].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      <div className="tab-body" key={tab}>
        {tab === 'checkin' && (
          <div className="checkin-layout">
            <CheckIn team={team} existing={myCurrent} respondents={current.respondents + (myCurrent ? 0 : 1)} onSaved={load} />
            <aside className="card side-note">
              <h3>Как считается индекс</h3>
              <p>Усталость и стресс переводятся из шкалы 1–10 в 0–40 баллов каждая. За каждый час переработки добавляется один балл, максимум 20.</p>
              <ul className="zones">
                <li><i className="z-calm" />0–34 · спокойно</li>
                <li><i className="z-warm" />35–59 · напряжение</li>
                <li><i className="z-hot" />60–100 · риск выгорания</li>
              </ul>
              <p className="fine">Ответ можно менять до конца недели (понедельник — воскресенье, МСК).</p>
            </aside>
          </div>
        )}
        {tab === 'radar' && <Overview weeks={weeks} />}
        {tab === 'me' && <MyHistory mine={mine} weeks={weeks} />}
        {tab === 'team' && (
          <div className="card">
            <div className="card-head"><h3>Состав команды</h3><span className="mini-cap">кто ответил — не показывается</span></div>
            <ul className="roster">
              {roster?.map((m, i) => (
                <li key={i}>
                  <span className="user-ava">{m.display_name.slice(0, 1).toUpperCase()}</span>
                  <b>{m.display_name}</b>
                  <small>{m.role === 'lead' ? 'руководитель' : 'участник'}</small>
                </li>
              ))}
            </ul>
            <p className="fine">Пригласите сотрудников кодом <b className="mono">{team.invite_code}</b>. Им нужно зарегистрироваться и нажать «По коду».</p>
          </div>
        )}
      </div>
    </div>
  )
}
