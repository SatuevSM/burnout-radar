import {Theme,Office,Support,Pause,Archive} from './Rooms.jsx'
import {supabase,rpc} from './lib/supabase.js'
import {Signals,Builder,Plans,baseline,plusWeek,topics} from './Cycle.jsx'
import {useEffect,useRef,useState} from 'react'
import Logo from './components/Logo.jsx'
import ThermalRadar from './components/ThermalRadar.jsx'
import {sample} from './sample.js'
import {weekLabel,shortDate,fmt,zone,burnoutIndex,plural} from './lib/scale.js'
import './studio.css'

const icons={
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 check:'M4 12l5 5L20 6',plus:'M5 12h14 M12 5v14',close:'M6 6l12 12 M6 18L18 6',
 task:'M9 6h12 M9 12h12 M9 18h12 M2 5l2 2 3-4 M2 12l2 2 3-4 M2 18h3',
 clock:'M12 7v5l4 2 M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
 bolt:'M14 2L4 14h7l-1 8 10-12h-7z',
 pulse:'M2 12h5l3-9 4 18 3-9h5',
 calendar:'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M9 15h6',
 copy:'M8 8h12v13H8z M4 16V3h12',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21a8 7 0 0 1 16 0',
 back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
 reset:'M4 10a8 8 0 1 1 1 7 M4 4v6h6'
}
function I({n}){return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icons[n]}/></svg>}
const fields=['burnout_index','avg_fatigue','avg_stress','avg_overtime']
const labels=['Индекс','Усталость','Стресс','Переработки']
const tones=['#ff9369','#b29aff','#ffbb67','#66d9bf']
const signal=v=>v<35?'#6bdcc6':v<60?'#ffc76d':'#ff896f'
const day=(offset=0)=>{const d=new Date();d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function calendar(t){
 const stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
 const title=t.title.replace(/([\\;,])/g,'\\$1').replace(/[\r\n]/g,' ')
 const rows=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Burnout Radar//RU','BEGIN:VEVENT','UID:'+t.id+'@burnout-radar','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+t.date.replaceAll('-',''),'SUMMARY:'+title,'END:VEVENT','END:VCALENDAR']
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([rows.join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'}))
 a.download='Radar-'+t.date+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
function Modal({children,close,title}){
 const ref=useRef()
 useEffect(()=>{const d=ref.current;d.showModal();return ()=>d.close()},[])
 return <dialog className="orbDialog" ref={ref} onCancel={close} aria-label={title} onClick={e=>{if(e.target===ref.current)close()}}>
 <div><div className="line"><h3>{title}</h3><button className="ic" onClick={close} aria-label="Закрыть"><I n="close"/></button></div>{children}</div></dialog>
}
function Survey({answer,save}){
 const [data,set]=useState(answer||[5,5,0])
 return <form onSubmit={e=>{e.preventDefault();save(data)}}>
 <p>Как прошла эта неделя?</p>
 {['Усталость','Стресс','Часы сверх нормы'].map((t,i)=><label key={t} className="sliderRow" style={{'--accent':tones[i+1]}}>
 <span className="line">{t}<b>{data[i]} {i===2?'ч':'из 10'}</b></span>
 <input type="range" min={i===2?0:1} max={i===2?60:10} value={data[i]} onChange={e=>set(data.map((x,j)=>i===j?+e.target.value:x))}/>
 <span className="line"><small>{['Полон сил','Спокойно','0 часов'][i]}</small><small>{['Без сил','Очень напряжённо','60 часов'][i]}</small></span></label>)}
 <div className="line personal"><span>Мой индекс нагрузки</span><b style={{color:signal(burnoutIndex(...data))}}>{burnoutIndex(...data)} / 100</b></div>
 <button className="action full">{answer?'Обновить ответ':'Отправить ответ'} <I n="check"/></button>
 <small>Пробный опрос. Оценки останутся в этой вкладке.</small></form>
}
function Plot({weeks,pos,select}){
 const [metric,change]=useState(0),[span,setSpan]=useState(8)
 const key=fields[metric], rows=weeks.slice(-span), offset=weeks.length-rows.length
 const max=metric===0?100:Math.max(10,...rows.map(w=>w.is_visible?w[key]:0))
 const prev=weeks[pos-1],w=weeks[pos]
 const delta=w.is_visible&&prev?.is_visible?w[key]-prev[key]:null
 return <section className="tile plot">
 <div className="line"><h3>Динамика команды</h3><select aria-label="Период графика" value={span} onChange={e=>{const x=+e.target.value;setSpan(x);if(pos<weeks.length-x)select(weeks.length-1)}}><option value="8">8 недель</option><option value="4">4 недели</option></select></div>
 <div className="switches">{labels.map((t,i)=><button key={t} aria-pressed={metric===i} onClick={()=>change(i)}>{t}</button>)}</div>
 <div className="bars" key={metric+'-'+span}>{rows.map((r,i)=><button key={r.week_start} onClick={()=>select(offset+i)} aria-pressed={offset+i===pos} aria-label={weekLabel(r.week_start)+' '+labels[metric]+' '+(r.is_visible?fmt(r[key]):'скрыто')}>
 <b>{r.is_visible?fmt(r[key]):<I n="lock"/>}</b><i style={r.is_visible?{height:Math.max(3,r[key]/max*102),background:metric?tones[metric]:signal(r[key]),animationDelay:i*35+'ms'}:{height:85}}/><small>{shortDate(r.week_start)}</small></button>)}</div>
 <small>{delta==null?'Нет сравнения с предыдущей неделей':labels[metric]+' '+(delta>0?'+':'')+fmt(delta)+(metric===3?' ч':'')+' к предыдущей неделе'}</small>
 </section>
}
function Tasks({tasks,toggle,create,all=false}){
 const done=tasks.filter(t=>t.done).length
 return <section className="tile plan">
 <div className="line"><h3>Мои задачи · {done}/{tasks.length}</h3><button className="ic" onClick={()=>create('')} aria-label="Добавить задачу"><I n="plus"/></button></div>
 <div className="track"><i style={{width:(tasks.length?100*done/tasks.length:0)+'%'}}/></div>
 {!tasks.length&&<p>Добавьте задачу после обсуждения нагрузки.</p>}
 {tasks.slice(0,all?tasks.length:3).map(t=><div className="todo" key={t.id}>
 <button className="tick" aria-label={t.title} aria-pressed={t.done} onClick={()=>toggle(t.id)}>{t.done&&<I n="check"/>}</button>
 <div><span>{t.title}</span><small>{t.done?'Выполнено':t.date===day()?'Сегодня':new Date(t.date+'T12:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'})}</small></div>
 <button className="ic" aria-label="Скачать событие календаря" title="В календарь · .ics" onClick={()=>calendar(t)}><I n="calendar"/></button></div>)}
 <small>План хранится в этом браузере</small></section>
}
function makeTasks(){return ['Согласовать сроки релиза','Освободить вечер от встреч','Обсудить дежурства','Выделить два часа без созвонов','Сверить нагрузку после релиза','Подготовить повестку встречи'].map((title,i)=>({title,id:crypto.randomUUID(),date:day(i),done:i===2}))}
function Workspace({surveyTab,weeks,teamName,scope,answer,save,enter,exit,reset,next,team,history=weeks}){
 const demo=!!save, last=weeks.length-1, now=weeks[last]
 const [pos,select]=useState(()=>now.is_visible?last:(weeks.findLastIndex(w=>w.is_visible)<0?last:weeks.findLastIndex(w=>w.is_visible)))
 const [page,go]=useState(location.hash==='#office'?'office':'radar'),[modal,setModal]=useState(null),[note,tell]=useState('')
 const lead=demo||team?.role==='lead'
 const seed=()=>demo?[
 {id:'focus',metric:'avg_stress',baseline:weeks[4].week_start,due:weeks[7].week_start,measure:2,owner_role:'team',stage:'active',target:4},
 {id:'release',metric:'avg_overtime',baseline:weeks[2].week_start,due:weeks[3].week_start,reviewed:weeks[3].week_start,measure:0,owner_role:'lead',stage:'done',target:2,snapshot:1},
 {id:'shift',metric:'avg_fatigue',baseline:weeks[3].week_start,due:weeks[4].week_start,reviewed:weeks[4].week_start,measure:1,owner_role:'team',stage:'revise',target:3,snapshot:6}
 ]:[]
 const [plans,list]=useState(seed),[busy,wait]=useState(false),[err,fail]=useState('')
 const base=baseline(history)
 const count=base?topics.filter(t=>base[t.key]>=t.threshold).length:0
 useEffect(()=>{
 if(demo)return
 let live=true
 supabase.from('radar_plans').select('*').eq('team_id',team.id).order('created_at',{ascending:false}).then(({data,error})=>{if(live){if(error)tell('Не удалось загрузить решения');else list(data)}})
 return ()=>{live=false}
 },[team?.id,history])
 function choose(index){fail('');setModal({type:'plan',index})}
 async function startPlan(params){
 wait(true);fail('')
 try{
 const p=demo?{id:crypto.randomUUID(),metric:params.p_metric,baseline:base.week_start,due:now.week_start,measure:params.p_measure,owner_role:params.p_role,target:base[params.p_metric]-params.p_drop,stage:'active'}:await rpc('plan_start',{p_team:team.id,...params})
 list(existing=>[Array.isArray(p)?p[0]:p,...existing]);close();go('plans');tell('План запущен');window.scrollTo(0,0)
 }catch(e){fail(e.code==='23505'?'План уже активен. Обновите страницу.':e.message)}finally{wait(false)}
 }
 async function finish(p,w){
 wait(true)
 try{
 const saved=demo?{...p,reviewed:w.week_start,snapshot:w[p.metric],stage:w[p.metric]<=p.target?'done':'revise'}:await rpc('plan_finish',{p_id:p.id,p_week:w.week_start})
 list(old=>old.map(x=>x.id===p.id?(Array.isArray(saved)?saved[0]:saved):x));tell('Результат зафиксирован')
 }catch(e){tell(e.message)}finally{wait(false)}
 }
 const menu=<><button aria-pressed={page==="office"} onClick={()=>go("office")}><I n="user"/>Офис</button><button aria-pressed={page==="help"} onClick={()=>go("help")}><I n="pulse"/>Поддержка</button><button aria-pressed={page==="archive"} onClick={()=>go("archive")}><I n="calendar"/>Опросы</button><button aria-pressed={page==='radar'} onClick={()=>go('radar')}><I n="grid"/>Обзор</button>
 <button aria-pressed={page==='signals'} onClick={()=>go('signals')}><I n="bolt"/>Сигналы <b>{count}</b></button>
 <button aria-pressed={page==='plans'} onClick={()=>go('plans')}><I n="clock"/>Решения <b>{plans.length}</b></button></>
 const storage='br:tasks:'+(demo?'office-v1':scope)
 const [tasks,update]=useState(()=>{try{return JSON.parse(localStorage.getItem(storage))||(demo?makeTasks():[])}catch{return []}})
 useEffect(()=>{try{localStorage.setItem(storage,JSON.stringify(tasks))}catch{tell('Задачи доступны только до закрытия вкладки')}},[tasks,storage])
 useEffect(()=>{if(!note)return;const id=setTimeout(()=>tell(''),3400);return()=>clearTimeout(id)},[note])
 useEffect(()=>{if(now.is_visible)select(last)},[now.is_visible,now.week_start])
 const w=weeks[pos],v=w.is_visible?w.burnout_index:null,prev=weeks[pos-1],pending=tasks.filter(t=>!t.done).length
 const action=v==null?'Напомнить команде об опросе':v>=60?'Перенести несрочные задачи':v>=35?'Сверить приоритеты спринта':'Запланировать встречу по итогам недели'
 const create=title=>setModal({type:'task',title})
 const toggle=id=>{update(tasks.map(t=>t.id===id?{...t,done:!t.done}:t));tell(tasks.find(t=>t.id===id).done?'Задача возвращена в работу':'Задача выполнена ✓')}
 const board={tasks,create,toggle}
 const openSurvey=()=>{if(plans.some(p=>p.reviewed===now.week_start)){go('plans');tell('Неделя завершена. Перейдите к следующей неделе.')}else setModal({type:'survey'})}
 const close=()=>setModal(null)
 async function copy(){
 const text=teamName+' · '+weekLabel(w.week_start)+'\n'+(w.is_visible?'Индекс нагрузки '+v+'/100. Усталость '+fmt(w.avg_fatigue)+'/10, стресс '+fmt(w.avg_stress)+'/10, переработки '+fmt(w.avg_overtime)+' ч.\nНа встрече — '+action.toLowerCase()+'.':'Сводка пока закрыта.')
 try{await navigator.clipboard.writeText(text);tell('Сводка скопирована')}catch{window.prompt('Скопируйте сводку',text)}
 }
 return <div className={'orbit '+(demo?'sandboxed':'embedded')}>
 {demo&&<header className="orbitHead"><Logo/><div className="crumb">Рабочее пространство <I n="next"/> Продукт</div><span className="tag">Демо</span><Theme/><button className="ghostBtn" onClick={exit||(()=>enter('login'))}>{exit?'В кабинет':'Войти'}</button>{!exit&&<button className="ghostBtn signup" onClick={()=>enter('signup')}>Регистрация</button>}</header>}
 <div className="orbitLayout">
 {demo&&<aside className="rail"><div className="identity"><strong>П</strong><div>Продукт<small>3 участника</small></div></div>
 {menu}
 <button onClick={openSurvey}><I n="pulse"/>Мой опрос{answer&&<I n="check"/>}</button>
 <button aria-pressed={page==='tasks'} onClick={()=>go('tasks')}><I n="task"/>Задачи <b>{pending}</b></button>
 <button className="resetBtn" title="Сбросить пробный ответ" onClick={()=>{reset();list(seed());select(last-1);go('radar');tell('Сценарий сброшен')}}><I n="reset"/>Сбросить демо</button>
 </aside>}
 <main className="workArea">
 {demo?<div className="line titleLine"><div><small>Продуктовая команда</small><h1>{({office:'Наш офис',help:'Личная поддержка',archive:'Опросы команды',tasks:'Мои задачи',radar:'Нагрузка команды',signals:'Сигналы нагрузки',plans:'План действий'})[page]}</h1></div>
 <button className="action" onClick={page==='tasks'?()=>create(''):openSurvey}><I n={page==='tasks'?'plus':'pulse'}/>{page==='tasks'?'Новая задача':answer?'Изменить ответ':'Пройти опрос'}</button></div>:
 <div className="switches">{menu}<button aria-pressed={page==='tasks'} onClick={()=>go('tasks')}>Мои задачи · {pending}</button></div>}
 {page==='office'?<Office go={go} tasks={pending} plans={plans.length} relax={()=>setModal({type:'pause'})}/>:page==='help'?<Support add={create} pause={()=>setModal({type:'pause'})}/>:page==='archive'?<Archive weeks={weeks} open={demo?openSurvey:surveyTab}/>:page==='signals'?<Signals rows={history} plans={plans} lead={lead} choose={choose} showPlans={()=>go('plans')}/>:page==='plans'?<Plans plans={plans} rows={history} demo={demo} lead={lead} busy={busy} finish={finish} review={()=>go('signals')} add={create} calendar={calendar} answerSurvey={openSurvey} next={()=>{next();select(last-1);go('signals');tell('Открыта новая неделя')}}/>:page==='tasks'?<Tasks {...board} all/>:<>
 <button className="participate" onClick={()=>select(last)}>
 <span className="liveDot"/><strong>Эта неделя</strong><span>{weekLabel(now.week_start)}</span>
 <div className="dots">{[1,2,3].map(i=><i key={i} className={now.respondents>=i?'filled':''}/>)}</div>
 <span>{now.respondents} {plural(now.respondents,['ответ','ответа','ответов'])} · {now.is_visible?'сводка открыта':'до открытия '+(3-now.respondents)}</span><I n="next"/></button>
 <div className="line period"><div><button className="ic" disabled={pos===0} aria-label="Предыдущая неделя" onClick={()=>select(pos-1)}><I n="back"/></button><b>{weekLabel(w.week_start)}</b><button className="ic" disabled={pos===last} aria-label="Следующая неделя" onClick={()=>select(pos+1)}><I n="next"/></button></div>
 <button className="ghostBtn" onClick={copy}><I n="copy"/>Скопировать сводку</button></div>
 <div className="heroGrid">
 <section className="tile heat">
 <div className="wheel"><ThermalRadar compact weeks={weeks} selected={w.week_start} onSelect={date=>select(weeks.findIndex(r=>r.week_start===date))} center={<text className="radar-center-num" fill="white" x="200" y="211">{v??'—'}</text>}/></div>
 <div className="heatInfo" key={w.week_start+':'+v}><small>Индекс нагрузки</small>
 <strong style={{color:v==null?'#bac2cd':signal(v)}}>{v??'—'}<small> / 100</small></strong>
 <b>{v==null?'Сводка закрыта':zone(v).label}</b>
 <p>{v==null?'Для открытия нужны три ответа.':prev?.is_visible?(v===prev.burnout_index?'Без изменений':(v>prev.burnout_index?'↑ ':'↓ ')+Math.abs(v-prev.burnout_index)+' за неделю'):'Первый доступный срез'}</p></div></section>
 <section className="tile vitals">{fields.slice(1).map((k,i)=><div key={k} style={{'--tint':tones[i+1]}}><span><I n={['bolt','pulse','clock'][i]}/></span><div><small>{labels[i+1]}</small><div className="track"><i style={{width:(w.is_visible?Math.min(100,w[k]*(i===2?5:10)):0)+'%'}}/></div></div><b>{w.is_visible?fmt(w[k]):'—'}<small>{i===2?' ч':' / 10'}</small></b></div>)}</section>
 </div>
 <div className="lowerGrid"><Plot weeks={weeks} pos={pos} select={select}/><Tasks {...board}/></div>
 <div className="tip"><I n="bolt"/><div><b>{action}</b><small>{v==null?'Индивидуальные оценки скрыты.':v>=60?'Выберите одну задачу, которую можно снять с ближайшего релиза.':'Обсудите нагрузку на следующей встрече команды.'}</small></div>
 <button className="ghostBtn" onClick={()=>go("signals")}>Разобрать сигналы <I n="next"/></button></div>
 </>}
 </main></div>
 {modal&&<Modal title={modal.type==='pause'?'Комната отдыха':modal.type==='plan'?'Выбор решения':modal.type==='task'?'Новая задача':'Мой опрос'} close={close}>
 {modal.type==='pause'?<Pause/>:modal.type==='plan'?<Builder index={modal.index} rows={history} lead={lead} demo={demo} onSave={startPlan} error={err} busy={busy}/>:modal.type==='survey'?<Survey answer={answer} save={data=>{save(data);select(last);go(plans.some(p=>p.stage==='active')?'plans':'radar');close();tell(answer?'Сводка обновлена':'Получено 3 ответа · сводка открыта');window.scrollTo(0,0)}}/>:
 <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);const title=f.get('title').trim();if(!title)return;update([{title,date:f.get('date'),done:false,id:crypto.randomUUID()},...tasks]);close();tell('Задача добавлена')}}>
 <label>Что нужно сделать<input name="title" required pattern=".*\S.*" maxLength={95} autoFocus defaultValue={modal.title} placeholder="Название задачи"/></label>
 <label>Срок<input name="date" required type="date" min={day()} defaultValue={day(1)}/></label>
 <button className="action full">Добавить задачу</button></form>}
 </Modal>}
 {note&&<div className="notice" role="status">{note}</div>}
 </div>
}
export function Overview({surveyTab,weeks,scope,teamName,team}){return <Workspace surveyTab={surveyTab} weeks={weeks.slice(-8)} history={weeks} team={team} scope={scope} teamName={teamName}/>}
export function Demo({exit,enter}){
 const [answer,set]=useState(null),[past,keep]=useState(()=>sample(null).slice(0,-1))
 const current={...sample(answer).at(-1),week_start:plusWeek(past.at(-1).week_start,1)}
 const history=[...past,current]
 return <Workspace weeks={history.slice(-8)} history={history} scope="preview" teamName="Команда продукта" answer={answer} save={set}
 next={()=>{keep(history);set(null)}} reset={()=>{set(null);keep(sample(null).slice(0,-1))}} exit={exit} enter={enter}/>
}
export function Home({start}){return <Demo enter={start}/>}

