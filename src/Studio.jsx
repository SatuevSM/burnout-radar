import {useState} from 'react'
import Logo from './components/Logo.jsx'
import CheckIn from './components/CheckIn.jsx'
import ThermalRadar from './components/ThermalRadar.jsx'
import {weekLabel, shortDate, thermal, zone, fmt, plural} from './lib/scale.js'
import {sample} from './sample.js'
import './studio.css'

const metrics = [
  ['burnout_index','Индекс',100,''],
  ['avg_fatigue','Усталость',10,' из 10'],
  ['avg_stress','Стресс',10,' из 10'],
  ['avg_overtime','Переработки',0,' ч']
]
const advice = {
  hot:'На ближайшей встрече выберите задачу, которую можно отложить. Через неделю проверьте, сократились ли переработки.',
  warm:'Сверьте сроки ближайших задач и договоритесь, кто может подстраховать коллег.',
  calm:'Сохраните текущий темп. Перед новым спринтом уточните, хватает ли команде времени на отдых.'
}
export function Overview({weeks,initial}) {
  const [pos,select] = useState(initial ?? weeks.length-1)
  const [metric,change] = useState(0)
  const w=weeks[pos], prev=weeks[pos-1]
  const [field,label,scale,unit]=metrics[metric]
  const top=scale||Math.max(10,...weeks.map(x=>x.is_visible?x[field]:0))
  const delta=w.is_visible && prev?.is_visible ? w[field]-prev[field] : null
  const status=zone(w.is_visible?w.burnout_index:null)
  return <section className="overview">
    <div className="split">
      <article className="card dial">
        <ThermalRadar compact weeks={weeks} size={276} selected={w.week_start}
          onSelect={date=>select(weeks.findIndex(x=>x.week_start===date))}
          center={<text className="radar-center-num" x="200" y="211" fill="#fff">{w.is_visible?w.burnout_index:'—'}</text>}/>
        <small>Одно кольцо — неделя. Внешнее — текущая.</small>
      </article>
      <article className="card reading" aria-live="polite">
        <div className="row"><b>{weekLabel(w.week_start)}</b><small>{w.respondents} {plural(w.respondents,['ответ','ответа','ответов'])}</small></div>
        {w.is_visible ? <>
          <div className="score"><strong style={{color:thermal(w.burnout_index)}}>{w.burnout_index}</strong><div><b>{status.label}</b><small>Индекс нагрузки из 100</small></div></div>
          <div className="numbers">{metrics.slice(1).map(([key,title,,suffix])=><div key={key}><small>{title}</small><b>{fmt(w[key])}<small>{suffix}</small></b></div>)}</div>
          <p>{advice[status.key]}</p>
        </> : <div className="locked"><span className="eyebrow">Сводка закрыта</span>
          <h2>{w.respondents} из 3 ответов</h2>
          <p>Средние появятся, когда ответят три разных участника. Повторная отправка заменит ответ того же человека.</p>
        </div>}
      </article>
    </div>
    <article className="card timeline">
      <div className="row"><h3>Динамика за {weeks.length} недель</h3>
      <small>{delta==null?'Нет сравнения за неделю':label+' '+(delta>0?'+':'')+fmt(delta)+(metric===3?' ч':'')+' за неделю'}</small></div>
      <div className="filters">{metrics.map(([,title],i)=><button key={title} aria-pressed={i===metric} onClick={()=>change(i)}>{title}</button>)}</div>
      <div className="columns">{weeks.map((x,i)=><button key={x.week_start} aria-pressed={pos===i} onClick={()=>select(i)}
        aria-label={weekLabel(x.week_start)+' '+label+' '+(x.is_visible?fmt(x[field])+unit:'скрыто')}>
        <b>{x.is_visible?fmt(x[field]):'—'}</b>
        <i style={{height:x.is_visible?Math.max(2,92*x[field]/top):92,background:x.is_visible?thermal(x.burnout_index):undefined}}/>
        <span>{shortDate(x.week_start)}</span>
      </button>)}</div>
      <small>Выберите неделю на графике. Цвет показывает общий индекс, штриховка — меньше трёх ответов.</small>
      <details><summary>Как читать показатели</summary><p>Усталость и стресс переводим со шкалы 1–10 на шкалу 0–100. Каждая оценка даёт до 40 баллов. Каждый час сверх нормы добавляет балл, максимум 20. Для команды берём исходные средние и затем округляем индекс. На экране средние округлены до 0,5.</p><p>0–34 — спокойно, 35–59 — напряжение, 60–100 — высокая нагрузка. Это ориентир для разговора, а не медицинская оценка.</p></details>
    </article>
  </section>
}

export function Home({start}){
  const weeks=sample([6,6,5])
  return <main className="shell">
    <header className="row mast"><Logo/><button className="btn" onClick={()=>start('login')}>Войти</button></header>
    <section className="intro">
      <div><span className="eyebrow pulse">Еженедельный опрос команды</span>
        <h1>Как команда<br/>справляется<br/><em>с нагрузкой?</em></h1>
        <p>Сотрудники отмечают усталость, стресс и часы сверх нормы. Руководитель видит, когда пора пересмотреть сроки и распределение задач.</p>
        <div className="actions"><button className="btn primary big" onClick={()=>start('demo')}>Попробовать демо ↗</button><button className="btn" onClick={()=>start('signup')}>Создать аккаунт</button></div>
        <small>Демо работает без регистрации на учебных данных.</small>
      </div>
      <article className="card preview"><div className="row"><b>Команда продукта</b><small>Пример · 8 недель</small></div>
        <ThermalRadar weeks={weeks} compact size={350}/>
        <div className="row"><span>Индекс нагрузки</span><b>{zone(weeks.at(-1).burnout_index).label}</b></div>
      </article>
    </section>
    <section className="stepsNew">{[['Сотрудник','Раз в неделю ответьте на три вопроса. Свои оценки можно изменить до воскресенья включительно.'],['Руководитель','Сравните недели и выберите, какие задачи перенести. Имена рядом с ответами не отображаются.'],['Приватность','Пока ответили один или два человека, PostgreSQL возвращает только количество ответов и дату недели.']].map(([h,p],i)=><article key={h}><span>0{i+1}</span><h3>{h}</h3><p>{p}</p></article>)}</section>
  </main>
}

export function Demo({exit}){
  const [answer,set]=useState(null)
  const [form,open]=useState(false)
  const weeks=sample(answer)
  function go(next){ open(next); window.scrollTo(0,0) }
  return <main className="shell tour">
    <header className="row mast"><Logo/><button className="btn small" onClick={exit}>Закрыть демо</button></header>
    <span className="eyebrow">Демо · учебные данные</span><h1>{form?'Опрос сотрудника':'Команда продукта'}</h1>
    <div className="row prompt"><div><b>{form?'Как прошла ваша неделя?':answer?'Сводка открыта · 3 из 3':'Сводка закрыта · 2 из 3'}</b>
      <p>{form?'Выберите любые значения для примера.':answer?'Сравните показатели с прошлой неделей на графике.':'Добавьте ответ от лица третьего сотрудника, чтобы увидеть средние.'}</p></div>
      <button className="btn primary" onClick={()=>{if(answer)set(null);go(!answer&&!form)}}>{form?'Назад к сводке':answer?'Начать заново':'Пройти опрос →'}</button>
    </div>
    {form?<CheckIn simulate={values=>{set(values);go(false)}}/>:<Overview key={answer?'open':'closed'} weeks={weeks}/>}
  </main>
}
