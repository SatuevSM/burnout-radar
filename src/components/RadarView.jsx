import { useEffect, useState } from 'react'
import ThermalRadar from './ThermalRadar.jsx'
import TrendChart from './TrendChart.jsx'
import { thermal, zone, weekLabel, fmt, K_ANON, plural } from '../lib/scale.js'

export default function RadarView({ weeks, team }) {
  const current = weeks[weeks.length - 1]
  const [sel, setSel] = useState(current?.week_start)
  useEffect(() => { setSel(current?.week_start) }, [team.id, current?.week_start])

  const w = weeks.find((x) => x.week_start === sel) || current
  if (!w) return null
  const z = zone(w.is_visible ? w.burnout_index : null)

  const visible = weeks.filter((x) => x.is_visible)
  const last = visible[visible.length - 1]
  const prev = visible[visible.length - 2]
  const delta = last && prev ? last.burnout_index - prev.burnout_index : null
  const alert = last && (last.burnout_index >= 60 || (delta != null && delta >= 15))

  return (
    <div className="radar-view">
      {alert && (
        <div className="alert">
          <span className="alert-dot" />
          <div>
            <b>{last.burnout_index >= 60 ? 'Команда в зоне риска выгорания' : 'Резкий рост напряжения'}</b>
            <p>
              Индекс за {weekLabel(last.week_start)} — {last.burnout_index}
              {delta != null && ` (${delta > 0 ? '+' : ''}${delta} к прошлой видимой неделе)`}.
              Обсудите нагрузку на ближайшей встрече, пересмотрите сроки и переработки.
            </p>
          </div>
        </div>
      )}

      <div className="radar-grid">
        <div className="card radar-card">
          <ThermalRadar weeks={weeks} selected={sel} onSelect={setSel} />
          <p className="radar-hint">Кольцо — неделя. Снаружи — текущая, к центру — прошлые. Нажмите на кольцо.</p>
        </div>

        <div className="card week-card" style={{ '--c': w.is_visible ? thermal(w.burnout_index) : 'rgba(243,236,228,.35)' }}>
          <span className="eyebrow">{w.week_start === current.week_start ? 'Текущая неделя' : 'Неделя'}</span>
          <h3>{weekLabel(w.week_start)}</h3>
          {w.is_visible ? (
            <>
              <div className="big-index">
                <b className="mono">{w.burnout_index}</b>
                <div><span className={`zone-tag z-${z.key}`}>{z.label}</span><small>{z.hint}</small></div>
              </div>
              <div className="metrics">
                <div><small>Усталость</small><b className="mono">{fmt(w.avg_fatigue)}</b><i style={{ width: `${(w.avg_fatigue / 10) * 100}%` }} /></div>
                <div><small>Стресс</small><b className="mono">{fmt(w.avg_stress)}</b><i style={{ width: `${(w.avg_stress / 10) * 100}%` }} /></div>
                <div><small>Переработки, ч</small><b className="mono">{fmt(w.avg_overtime)}</b><i style={{ width: `${Math.min(w.avg_overtime, 20) * 5}%` }} /></div>
                <div><small>В красной зоне</small><b className="mono">{w.red_zone_share}%</b><i style={{ width: `${w.red_zone_share}%` }} /></div>
              </div>
              <p className="fine">Средние по {w.respondents} {plural(w.respondents, ['ответу', 'ответам', 'ответам'])}, округлены до 0,5. «Красная зона» — усталость или стресс 8+.</p>
            </>
          ) : (
            <div className="fog-box">
              <div className="fog-meter">
                {Array.from({ length: K_ANON }).map((_, i) => <span key={i} className={i < w.respondents ? 'on' : ''} />)}
              </div>
              <b>Туман анонимности</b>
              <p>
                {w.respondents === 0
                  ? 'На этой неделе ещё никто не ответил.'
                  : `Ответили ${w.respondents} из ${K_ANON} необходимых.`}{' '}
                Пока ответов меньше {K_ANON}, база данных не отдаёт значения даже руководителю — иначе по ним можно было бы угадать конкретного человека.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h3>Динамика индекса</h3>
          {delta != null && (
            <span className={`delta ${delta > 0 ? 'up' : 'down'}`}>{delta > 0 ? '▲' : '▼'} {Math.abs(delta)} за неделю</span>
          )}
        </div>
        <TrendChart points={weeks} />
      </div>
    </div>
  )
}
