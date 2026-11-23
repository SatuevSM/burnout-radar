import TrendChart from './TrendChart.jsx'
import { burnoutIndex, thermal, weekLabel, zone } from '../lib/scale.js'

export default function MyHistory({ mine, weeks }) {
  const byWeek = Object.fromEntries(mine.map((c) => [c.week_start, c]))
  const points = weeks.map((w) => {
    const c = byWeek[w.week_start]
    return { week_start: w.week_start, is_visible: !!c, burnout_index: c ? burnoutIndex(c.fatigue, c.stress, c.overtime_hours) : null }
  })
  const answered = points.filter((p) => p.is_visible)
  const lastTwo = answered.slice(-2)
  const tired = lastTwo.length === 2 && lastTwo.every((p) => p.burnout_index >= 60)

  return (
    <div className="history">
      <div className="card private-banner">
        <span className="lock-ico">🔒</span>
        <div>
          <b>Это видите только вы</b>
          <p>Личная динамика по вашим ответам. Ни руководитель, ни коллеги не имеют к ней доступа.</p>
        </div>
      </div>

      {tired && (
        <div className="card care">
          <h3>Две недели подряд в красной зоне</h3>
          <p>Это сигнал, а не приговор. Попробуйте: заранее закрыть один вечер без работы, обсудить приоритеты с руководителем, честно отметить переработки — так команда увидит реальную картину.</p>
        </div>
      )}

      <div className="card">
        <div className="card-head"><h3>Мой индекс</h3><span className="mini-cap">{answered.length} из {weeks.length} недель</span></div>
        {answered.length ? <TrendChart points={points} label="Мой индекс" /> : <p className="empty">Пока нет ответов. Пройдите первый чек-ин — и здесь появится ваша линия.</p>}
      </div>

      {answered.length > 0 && (
        <div className="card">
          <h3>Мои ответы</h3>
          <ul className="my-list">
            {[...mine].sort((a, b) => b.week_start.localeCompare(a.week_start)).map((c) => {
              const idx = burnoutIndex(c.fatigue, c.stress, c.overtime_hours)
              return (
                <li key={c.id}>
                  <span className="dot" style={{ background: thermal(idx) }} />
                  <span className="when">{weekLabel(c.week_start)}</span>
                  <span className="vals mono">У {c.fatigue} · С {c.stress} · {c.overtime_hours} ч</span>
                  <b className="mono" style={{ color: thermal(idx) }}>{idx}</b>
                  <small>{zone(idx).label}</small>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
