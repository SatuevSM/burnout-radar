import { useEffect, useState } from 'react'
import { rpc } from '../lib/supabase.js'
import { thermal, levelTo100, FATIGUE_LABELS, STRESS_LABELS, burnoutIndex, zone, humanError, K_ANON, plural } from '../lib/scale.js'

function CellScale({ label, question, value, onChange, labels }) {
  return (
    <fieldset className="scale">
      <legend>
        <span className="scale-label">{label}</span>
        <span className="scale-q">{question}</span>
      </legend>
      <div className="cells" role="radiogroup" aria-label={label}>
        {Array.from({ length: 10 }).map((_, i) => {
          const v = i + 1
          const on = v <= value
          return (
            <button key={v} type="button" role="radio" aria-checked={v === value}
              className={`cell ${on ? 'on' : ''} ${v === value ? 'cur' : ''}`}
              style={{ '--c': thermal(levelTo100(v)), '--i': i }}
              onClick={() => onChange(v)}>
              <span>{v}</span>
            </button>
          )
        })}
      </div>
      <div className="scale-read">
        <b className="mono" style={{ color: thermal(levelTo100(value)) }}>{value}/10</b>
        <span>{labels[value]}</span>
      </div>
    </fieldset>
  )
}

export default function CheckIn({ team, existing, respondents, onSaved, simulate }) {
  const [f, setF] = useState(existing?.fatigue ?? 5)
  const [s, setS] = useState(existing?.stress ?? 5)
  const [o, setO] = useState(existing?.overtime_hours ?? 0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (existing) { setF(existing.fatigue); setS(existing.stress); setO(existing.overtime_hours) }
  }, [existing?.id])

  const idx = burnoutIndex(f, s, o)
  const z = zone(idx)

  async function save() {
    setBusy(true); setError('')
    try {
      if (simulate) { simulate([f,s,o]); return }
      await rpc('submit_checkin', { p_team: team.id, p_fatigue: f, p_stress: s, p_overtime: o })
      setDone(true)
      onSaved && onSaved()
    } catch (e) {
      setError(humanError(e))
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    const n = respondents ?? 0
    return (
      <div className="card done">
        <div className="done-ring" style={{ '--c': thermal(idx) }}><span>✓</span></div>
        <h3>Ответ сохранён</h3>
        <p>
          Руководитель увидит его только в составе среднего по команде.
          {n < K_ANON
            ? ` Сейчас ответили ${n} ${plural(n, ['человек', 'человека', 'человек'])} — неделя откроется, когда наберётся ${K_ANON}.`
            : ` На этой неделе уже ${n} ${plural(n, ['ответ', 'ответа', 'ответов'])}, радар обновлён.`}
        </p>
        <button className="btn ghost" onClick={() => setDone(false)}>Изменить ответ</button>
      </div>
    )
  }

  return (
    <div className="checkin card">
      <div className="checkin-head">
        <div>
          <span className="eyebrow">Чек-ин этой недели</span>
          <h3>{existing ? 'Вы уже отвечали — можно обновить' : 'Как прошла неделя?'}</h3>
        </div>
        <div className="live-index" style={{ '--c': thermal(idx) }}>
          <span className="mono">{idx}</span>
          <small>{z.label}</small>
        </div>
      </div>

      <CellScale label="Усталость" question="Насколько вы устали к концу недели?" value={f} onChange={setF} labels={FATIGUE_LABELS} />
      <CellScale label="Стресс" question="Насколько сильным было давление?" value={s} onChange={setS} labels={STRESS_LABELS} />

      <fieldset className="scale">
        <legend>
          <span className="scale-label">Переработки</span>
          <span className="scale-q">Сколько часов сверх нормы за неделю?</span>
        </legend>
        <div className="overtime">
          <button type="button" className="step-btn" onClick={() => setO(Math.max(0, o - 1))} aria-label="Меньше">−</button>
          <div className="ot-num">
            <b className="mono" style={{ color: thermal(Math.min(o, 20) * 5) }}>{o}</b>
            <span>{plural(o, ['час', 'часа', 'часов'])}</span>
          </div>
          <button type="button" className="step-btn" onClick={() => setO(Math.min(60, o + 1))} aria-label="Больше">+</button>
        </div>
        <div className="chips">
          {[0, 2, 5, 10, 15, 20].map((v) => (
            <button type="button" key={v} className={`chip ${o === v ? 'on' : ''}`} onClick={() => setO(v)}>{v}</button>
          ))}
        </div>
      </fieldset>

      {error && <p className="err" role="alert">{error}</p>}
      <button className="btn primary wide big" disabled={busy} onClick={save}>
        {busy ? 'Отправляем…' : simulate ? 'Добавить третий ответ →' : existing ? 'Обновить ответ' : 'Сохранить ответ'}
      </button>
      <p className="fine">{simulate ? 'Учебный пример. Значения остаются в этой вкладке.' : 'В приложении личный ответ доступен только вам. Команда увидит средние от трёх ответов.'}</p>
    </div>
  )
}
