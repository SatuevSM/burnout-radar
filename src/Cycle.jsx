import {useState} from 'react'
import {fmt,weekLabel} from './lib/scale.js'

export const topics=[
 {key:'avg_fatigue',label:'Усталость',threshold:7,unit:'',color:'#c1a7ff',question:'Хватает ли времени на восстановление между рабочими днями?',choices:[
 ['Два вечера без встреч','Перенесите поздние созвоны на первую половину дня. Оставьте два вечера свободными для всей команды.'],
 ['Разделить дежурства','Составьте ротацию дежурств, чтобы один человек не закрывал несколько смен подряд.'],
 ['Снизить число параллельных задач','Оставьте по одной основной задаче на человека и пересмотрите очередь на следующей встрече.']]},
 {key:'avg_stress',label:'Стресс',threshold:7,unit:'',color:'#ffbb67',question:'Какие изменения приоритетов мешают завершать начатое?',choices:[
 ['Зафиксировать приоритеты','Согласуйте три результата недели. Новую срочную задачу берите только вместо одной из текущих.'],
 ['Снять блокировки','Проведите короткую встречу с владельцами зависимых задач и согласуйте сроки ответов.'],
 ['Выделить время для фокусной работы','Забронируйте два общих окна без созвонов и уведомлений.']]},
 {key:'avg_overtime',label:'Переработки',threshold:5,unit:' ч',color:'#66d9bf',question:'Какая часть работ регулярно выходит за пределы рабочего дня?',choices:[
 ['Перенести часть релиза','Разделите обязательные и дополнительные функции. Перенесите одну дополнительную функцию в следующий спринт.'],
 ['Перераспределить очередь','Посмотрите на очередь открытых задач и передайте часть работы свободным коллегам.'],
 ['Оставить резерв на срочные задачи','Запланируйте меньше задач на неделю, выделив время для внеплановых обращений.']]}
]
export function plusWeek(iso,n){return new Date(Date.parse(iso)+604800000*n).toISOString().slice(0,10)}
export function baseline(rows){return rows.slice(-8,-1).filter(w=>w.is_visible).at(-1)}
export function resultFor(plan,rows,demo){
 return rows.find(w=>w.is_visible && (plan.reviewed?w.week_start===plan.reviewed:
 w.week_start>=plan.due && (demo||w.week_start<rows.at(-1).week_start)))
}
export function Signals({rows,plans,lead,choose,showPlans}){
 const base=baseline(rows)
 if(!base)return <div className="tile"><h3>Ждём первую завершённую неделю</h3><p>Для разбора нагрузки нужны ответы минимум трёх участников за одну неделю.</p></div>
 const prev=rows.find(w=>w.week_start===plusWeek(base.week_start,-1)&&w.is_visible)
 return <div className="signals"><h3>Последняя открытая неделя до текущей · {weekLabel(base.week_start)}</h3>
 {topics.map((t,i)=>{
 const n=base[t.key],dl=prev?n-prev[t.key]:null,open=plans.some(p=>p.stage==='active'&&p.metric===t.key)
 return <section key={t.key} className="tile signalBox" style={{'--tone':t.color}}>
 <div className="line"><b>{t.label}</b><small>{n>=t.threshold?'Выше порога или на нём':dl>=1?'Растёт':'Под наблюдением'}</small></div>
 <strong>{fmt(n)}{t.unit}</strong><small>{dl===null?'Нет предыдущей сводки':(dl>0?'+':'')+fmt(dl)+t.unit+' за неделю'} · Порог {t.threshold}{t.unit}</small>
 <p>{t.question}</p><button className="ghostBtn" onClick={()=>open?showPlans():choose(i)}>{open?'К плану →':lead?'Выбрать решение →':'Варианты действий'}</button>
 </section>})}</div>
}
export function Builder({index,rows,lead,demo,onSave,busy,error}){
 const t=topics[index],base=baseline(rows)
 const [opt,set]=useState(0),[delta,drop]=useState(1),[delay,postpone]=useState(1),[role,assign]=useState('lead')
 const possible=[1,2,3].filter(x=>base[t.key]-x>=(index===2?0:1))
 return <div className="builder"><p>{t.label} · {fmt(base[t.key])}{t.unit} за {weekLabel(base.week_start)}</p>
 {t.choices.map(([name,desc],i)=><button key={name} aria-pressed={opt===i} onClick={()=>set(i)}>{name}{opt===i&&<small>{desc}</small>}</button>)}
 {lead&&possible.length>0?<><div className="line">
 <label>Снизить до<select value={delta} onChange={e=>drop(+e.target.value)}>{possible.map(x=><option key={x} value={x}>{fmt(base[t.key]-x)}{t.unit}</option>)}</select></label>
 <label>Ответственный<select value={role} onChange={e=>assign(e.target.value)}><option value="lead">Руководитель</option><option value="team">Команда</option></select></label></div>
 {!demo&&<label>Контрольная неделя<select value={delay} onChange={e=>postpone(+e.target.value)}>{[1,2,3,4].map(x=><option key={x} value={x}>{weekLabel(plusWeek(rows.at(-1).week_start,x-1))}</option>)}</select></label>}
 {error&&<p role="alert">{error}</p>}
 <button disabled={busy} className="action full" onClick={()=>onSave({p_metric:t.key,p_measure:opt,p_role:role,p_delay:delay,p_drop:delta})}>{busy?'Сохраняем…':'Запустить план'}</button>
 <small>{demo?'В демо контрольная неделя завершается после третьего ответа.':'Итог можно подвести после окончания контрольной недели.'}</small></>:<p>{lead?'Показатель уже у минимума.':'Создание плана доступно руководителю.'}</p>}</div>
}
export function Plans({plans,rows,demo,lead,finish,review,add,calendar,busy,answerSurvey,next}){
 return <div className="planList"><div className="line"><h3>Командные решения</h3><button className="ghostBtn" onClick={review}>К сигналам →</button></div>
 {!plans.length&&<div className="tile"><h3>Нет активных решений</h3><p>Откройте сигналы, выберите показатель и согласуйте меру на ближайшую неделю.</p></div>}
 {plans.map(p=>{
 const t=topics.find(x=>x.key===p.metric),[title,desc]=t.choices[p.measure],active=p.stage==='active'
 const before=rows.find(x=>x.week_start===p.baseline&&x.is_visible),after=resultFor(p,rows,demo)
 const final=p.snapshot??after?.[p.metric],met=final!=null&&final<=p.target
 const status=active?(after?'Проверить результат':'В работе'):p.stage==='done'?'Цель достигнута':'Нужна новая мера'
 return <section className="tile record" key={p.id}><div className="line"><small>{t.label} · {p.owner_role==='team'?'Команда':'Руководитель'}</small><b className="status">{status}</b></div>
 <h3>{title}</h3><p>{desc}</p>
 <div className="compare">{[['Было',before?.[p.metric],p.baseline],['Цель ≤',p.target,p.due],['Результат',final,p.reviewed||after?.week_start]].map(([label,n,date])=><div key={label}><small>{label}</small><strong>{fmt(n)}{n!=null?t.unit:''}</strong><small>{date?weekLabel(date):'Ждём сводку'}</small></div>)}</div>
 {final!=null?<p>{met?'Цель достигнута. Обсудите, стоит ли сохранить эту практику.':'До цели ещё '+fmt(final-p.target)+t.unit+'. Обсудите препятствия и выберите другую меру.'}</p>:<p>Для результата нужны три ответа за контрольную неделю или более поздний период.</p>}
 <div className="recordActions">
 {active&&lead&&after&&<button className="action" disabled={busy} onClick={()=>finish(p,after)}>{met?'Зафиксировать результат':'Отправить на пересмотр'}</button>}
 {active&&demo&&!after&&<button className="action" onClick={answerSurvey}>Пройти опрос</button>}
 {!active&&demo&&p.reviewed===rows.at(-1).week_start&&<button className="action" onClick={next}>Следующая неделя →</button>}
 {active&&<><button className="ghostBtn" onClick={()=>add(title)}>+ Моя задача</button><button className="ghostBtn" onClick={()=>calendar({id:p.id,date:plusWeek(p.due,1),title:'Проверить результат · '+title})}>В календарь</button></>}
 </div></section>})}</div>
}
