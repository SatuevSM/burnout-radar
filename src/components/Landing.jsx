import { useState } from 'react'
import ThermalRadar from './ThermalRadar.jsx'
import Logo from './Logo.jsx'
import { thermal, burnoutIndex, K_ANON, plural } from '../lib/scale.js'

const DEMO_WEEKS = [14, 25, null, 46, 56, 68, 78, null].map((v, i) => ({
  week_start: new Date(Date.now() - (7 - i) * 7 * 864e5).toISOString().slice(0, 10),
  is_visible: v != null,
  burnout_index: v,
  respondents: v == null ? 2 : 5,
}))

const PEOPLE = [
  { f: 8, s: 7, o: 9 }, { f: 4, s: 3, o: 0 }, { f: 9, s: 9, o: 14 },
  { f: 6, s: 5, o: 4 }, { f: 3, s: 4, o: 2 }, { f: 7, s: 8, o: 6 },
]

function KAnonDemo() {
  const [n, setN] = useState(2)
  const group = PEOPLE.slice(0, n)
  const visible = n >= K_ANON
  const avg = (k) => group.reduce((a, p) => a + p[k], 0) / n
  const idx = visible ? burnoutIndex(avg('f'), avg('s'), avg('o')) : null

  return (
    <div className="kdemo card">
      <div className="kdemo-head">
        <span className="eyebrow">Попробуйте сами</span>
        <h3>Сколько людей ответило на этой неделе?</h3>
      </div>
      <div className="kdemo-people">
        {PEOPLE.map((p, i) => (
          <button key={i} className={`person ${i < n ? 'on' : ''}`} onClick={() => setN(i + 1)}
            aria-label={`${i + 1} ${plural(i + 1, ['ответ', 'ответа', 'ответов'])}`}>
            <span className="person-dot" style={{ background: i < n ? thermal(burnoutIndex(p.f, p.s, p.o)) : undefined }} />
          </button>
        ))}
      </div>
      <input type="range" min="1" max="6" value={n} onChange={(e) => setN(+e.target.value)} className="krange" aria-label="Число ответов" />
      <div className="kdemo-split">
        <div className="kdemo-col">
          <span className="mini-cap">Что ввели сотрудники</span>
          <ul className="kdemo-list">
            {group.map((p, i) => (
              <li key={i}><span className="mono">#{i + 1}</span> усталость {p.f}, стресс {p.s}, переработки {p.o} ч</li>
            ))}
          </ul>
        </div>
        <div className={`kdemo-col kdemo-lead ${visible ? 'is-open' : 'is-fog'}`}>
          <span className="mini-cap">Что видит руководитель</span>
          {visible ? (
            <div className="kdemo-result">
              <b style={{ color: thermal(idx) }}>{idx}</b>
              <span>средний индекс команды · {n} {plural(n, ['ответ', 'ответа', 'ответов'])}</span>
            </div>
          ) : (
            <div className="kdemo-result">
              <b className="fogtext">░░</b>
              <span>Скрыто. Нужно ещё {K_ANON - n} {plural(K_ANON - n, ['ответ', 'ответа', 'ответов'])} — иначе ответ можно угадать</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function Landing({ onStart }) {
  return (
    <div className="landing">
      <header className="topbar">
        <Logo />
        <button className="btn ghost" onClick={() => onStart('login')}>Войти</button>
      </header>

      <section className="hero">
        <div className="hero-text">
          <span className="eyebrow pulse">Еженедельный радар команды</span>
          <h1>Заметьте выгорание <em>до</em> заявления об уходе</h1>
          <p className="lead">
            Раз в неделю каждый отвечает на три вопроса — за 20 секунд. Руководитель видит тепловую
            карту команды, но <b>не видит ни одного личного ответа</b>. Это гарантирует база данных, а не честное слово.
          </p>
          <div className="hero-cta">
            <button className="btn primary" onClick={() => onStart('signup')}>Создать аккаунт</button>
            <button className="btn ghost" onClick={() => onStart('demo')}>Открыть демо-команду →</button>
          </div>
          <ul className="hero-facts">
            <li><b>3</b><span>вопроса в неделю</span></li>
            <li><b>k=3</b><span>порог анонимности</span></li>
            <li><b>0</b><span>личных ответов у руководителя</span></li>
          </ul>
        </div>
        <div className="hero-visual">
          <ThermalRadar weeks={DEMO_WEEKS} compact center={
            <>
              <text x="200" y="209" className="radar-center-num" fill={thermal(78)}>78</text>
              <text x="200" y="225" className="radar-center-cap">индекс</text>
            </>
          } />
          <div className="legend">
            <span><i style={{ background: thermal(15) }} />спокойно</span>
            <span><i style={{ background: thermal(50) }} />напряжение</span>
            <span><i style={{ background: thermal(80) }} />риск</span>
            <span><i className="fog-swatch" />меньше 3 ответов</span>
          </div>
        </div>
      </section>

      <section className="steps">
        {[
          ['01', 'Чек-ин за 20 секунд', 'Усталость, стресс и часы переработок за неделю. Можно поменять ответ до конца недели.'],
          ['02', 'Туман анонимности', 'Пока не ответили минимум трое, неделя закрыта даже для руководителя. Средние округляются.'],
          ['03', 'Радар руководителя', 'Кольца недель окрашены по индексу выгорания. Рост на 15+ пунктов — повод поговорить с командой.'],
        ].map(([n, t, d]) => (
          <article key={n} className="step card">
            <span className="step-n">{n}</span>
            <h3>{t}</h3>
            <p>{d}</p>
          </article>
        ))}
      </section>

      <section className="privacy">
        <div className="privacy-text">
          <span className="eyebrow">Почему это безопасно</span>
          <h2>Руководитель технически не может открыть ваш ответ</h2>
          <p>
            Ответы лежат в таблице, закрытой правилами доступа на уровне строк (Row Level Security):
            каждый пользователь читает только свои записи. Командную статистику выдаёт серверная
            функция — и только средние значения, если за неделю набралось хотя бы три ответа.
          </p>
          <pre className="code">{`select * from checkins;   -- руководитель
→ 1 строка: только его собственный ответ

select * from team_radar(team);
→ неделя с 2 ответами: значения = NULL`}</pre>
        </div>
        <KAnonDemo />
      </section>

      <footer className="foot">
        <Logo size={22} />
        <span>Учебный проект · ГГНТУ · Бизнес-информатика · 2026</span>
      </footer>
    </div>
  )
}
