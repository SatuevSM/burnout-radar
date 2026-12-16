import {useState,useEffect,useRef} from 'react'
import {weekLabel} from './lib/scale.js'
import './rooms.css'

export function Theme(){
 const [light,set]=useState(()=>localStorage.getItem('brTheme')==='day')
 useEffect(()=>{document.documentElement.dataset.skin=light?'day':'night';localStorage.setItem('brTheme',light?'day':'night')},[light])
 return <button className="skinBtn" aria-label="Сменить тему" title={light?'Тёмная тема':'Светлая тема'} onClick={()=>set(!light)}>{light?'☾':'☀'}</button>
}
const seq=n=>Array.from({length:n},(_,i)=>i)
function Person({x,y,color,hair='#38293a',flip=false}){
 return <g transform={'translate('+x+' '+y+') scale('+(flip?-1:1)+' 1)'}>
 <ellipse cy="2" rx="11" ry="3" fill="#38263f55"/>
 <path fill="#302e49" d="M-6 0v-10H5V1H1v-7h-3v7h-5z"/>
 <g className="breathe"><rect x="-7" y="-17" width="14" height="10" rx="2" fill={color}/>
 <path fill="#ffbf94" d="M-6-27H7v12H-6zM-8-12h3v5h-3zm14 0h4v4H6z"/>
 <path fill={hair} d="M-8-18v-10h3v-3H5v2h3v5H2v-2h-4v4h-3v4z"/>
 <path fill="#39283c" d="M0-22h2v2H0zm5 0h2v2H5z"/>
 <path d="M1-18h3" stroke="#ae645e"/></g></g>
}
function Plant({x,y}){return <g transform={'translate('+x+' '+y+')'}><path fill="#d07754" d="M-6-9H6L4 0h-8z"/><path fill="#ffbe83" d="M-7-10H7v3H-7z"/><path className="leaf" fill="#348e76" d="M-1-10l-9-7v-5l6 1 3 4v-11l5 3v10l4-5h4v5l-8 5z"/><path fill="#85cb83" d="M-2-10l-5-6h4l3 4 4-4h4l-5 6z"/></g>}
const titles=['Студия задач','Переговорная','Комната отдыха','Личная поддержка']
function Room({i,click}){
 const wall=['#9ab5e0','#a79adc','#8fcab7','#ecad91'][i],wood='#ae715e'
 return <button className="pixelRoom" onClick={click}><svg viewBox="0 0 192 120" shapeRendering="crispEdges" aria-hidden="true">
 <rect width="192" height="120" fill={wall}/><path fill="#45395144" d="M0 0h192v5H6v57H0z"/>
 <rect y="55" width="192" height="6" fill="#725568"/>
 {seq(6).map(j=><g key={j}><rect y={61+j*10} width="192" height="10" fill={j%2?'#e5af83':'#f0c094'}/>{seq(5).map(k=><rect key={k} x={k*47-j%2*25} y={61+j*10} width="1" height="10" fill="#ca9171"/>)}</g>)}
 <rect x="12" y="10" width="62" height="39" fill="#615474"/><rect className="skyPane" x="15" y="13" width="56" height="32"/>
 <circle cx="58" cy="21" r="5" fill="#ffe7a1"/>
 {seq(7).map(j=><g key={j}><rect x={15+j*8} y={28+j*7%12} width="8" height="17" fill={j%2?'#626893':'#8589b8'}/><rect className="twinkle" x={17+j*8} y={31+j*7%12} width="3" height="3" fill="#ffe6a2"/></g>)}
 <path fill="#ffdfbf" d="M11 44h64v5H11zM41 12h3v33h-3zM14 26h58v2H14z"/>
 <path fill={wood} d="M98 38h79v4H98z"/>{seq(7).map(j=><rect key={j} x={101+5*j} y={20+j%3*3} width="4" height={18-j%3*3} fill={['#faf4cb','#59678f','#d45c55'][j%3]}/>)}
 <Plant x={162} y={38}/><rect x="29" y="72" width="137" height="38" rx="12" fill={['#707da9','#75628e','#4c948b','#b96364'][i]}/><rect x="34" y="76" width="127" height="30" rx="10" fill="none" stroke="#ffe4bc99" strokeWidth="2"/>
 {i<2?<><Person x={69} y={75} color="#ff815b"/><Person x={124} y={73} flip color="#72dfd0" hair="#8d4735"/>
 <path fill="#725061" d="M42 78h110v19h-5V86H47v11h-5z"/><rect x="39" y="69" width="116" height="13" fill="#ffdcab"/>
 {i===0?[0,1].map(j=><g key={j} transform={'translate('+j*55+' 0)'}><rect x="51" y="58" width="26" height="16" rx="2" fill="#383853"/><rect x="54" y="60" width="20" height="11" fill="#647ab1"/><path className="twinkle" stroke="#b7fff0" strokeWidth="2" d="M56 63h11M56 67h15"/></g>):<><rect x="81" y="71" width="27" height="8" fill="#fff5d6"/><Person x={99} y={100} color="#ffc355"/><g className="breathe"><rect x="73" y="24" width="24" height="12" rx="4" fill="white"/><text x="78" y="32" fontSize="9" fill="#444">•••</text></g></>}
 </>:<><rect x="37" y="57" width="81" height="32" rx="6" fill="#495471"/><rect x="42" y="60" width="70" height="19" rx="4" fill="#7782ac"/><rect x="43" y="77" width="69" height="8" fill="#a2add4"/><rect x="49" y="66" width="15" height="12" fill="#ffd38b"/><Person x={87} y={89} color="#ec806b"/><rect x="123" y="80" width="32" height="16" fill="#835263"/><rect x="121" y="77" width="36" height="9" fill="#ffdda9"/><rect x="132" y="72" width="9" height="8" fill="white"/><path className="steam" d="M136 70q-5-4 0-9" fill="none" stroke="white" strokeWidth="2"/>
 {i===3&&<Person x={160} y={104} flip color="#86e1cd"/>}</>}
 <Plant x={17} y={91}/><Plant x={179} y={77}/>
 <g className="cat"><path fill="#403649" d="M0 0v-9l3 3h4l3-3v6h8v4H0z"/><path stroke="#ffdb82" d="M2-3h2m2 0h2"/></g>
 </svg><span>{titles[i]} <b>↗</b></span></button>
}
export function Office({go,relax,tasks,plans}){return <section className="floor">{titles.map((t,i)=><Room key={t} i={i} click={()=>i===2?relax():go(['tasks','plans','','help'][i])}/>)}<p>Открытые задачи · {tasks}</p><p>Командные решения · {plans}</p></section>}
export function Pause(){
 const [left,set]=useState(60),[on,start]=useState(false)
 useEffect(()=>{if(!on||!left)return;const timer=setTimeout(()=>set(left-1),1000);return()=>clearTimeout(timer)},[on,left])
 return <center><div className={'orbBall '+(on&&left?'run':'')}>{left} с</div><p>{left?'Отведите взгляд от экрана. Расслабьте плечи и дышите в удобном темпе.':'Пауза завершена. Как вы себя чувствуете?'}</p><button className="action" onClick={()=>{if(!left){set(60);start(true)}else start(!on)}}>{!left?'Ещё минута':on?'Пауза':'Начать'}</button></center>
}
const ideas=[
 ['Слишком много задач и срочных дедлайнов','Уточнить главный приоритет','Выпишите три ближайших срока. Спросите руководителя, какой результат нужен первым и какую задачу можно сдвинуть.',/задач|срок|дедлайн|успев/],
 ['Усталость и нехватка сил','Выделить время на перерыв','Сделайте короткую паузу без уведомлений. После неё выберите один небольшой шаг вместо всей очереди.',/устал|сил|выгор|отдых/],
 ['Напряжение и конфликт с коллегами','Обсудить ситуацию один на один','Опишите конкретный эпизод без оценки человека. Скажите, что вам помешало, и предложите одно изменение.',/коллег|ссор|конфликт|стресс/],
 ['Постоянные переработки по вечерам','Согласовать границу рабочего дня','Обсудите, какие обращения действительно требуют ответа вечером. Остальные перенесите на утро.',/вечер|переработ|ноч/],
 ['Не могу сосредоточиться из-за встреч','Забронировать время без встреч','Выберите полчаса для одной задачи. Предупредите коллег, когда вернётесь к сообщениям.',/встреч|фокус|сосредоточ/]]
let model
export function Support({add,pause}){
 const [text,set]=useState(''),[idx,pick]=useState(null),[status,msg]=useState(''),[busy,wait]=useState(false)
 const seq=useRef(0)
 async function ask(){
 const id=++seq.current
 function fallback(){
 if(seq.current!==id)return
 const n=ideas.findIndex(x=>x[3].test(text))
 pick(n<0?null:n)
 msg(n<0?'Пока нет совпадения. Выберите тему вручную.':'Предварительный подбор по ключевым словам.')
 wait(false)
 }
 const timeout=setTimeout(fallback,12000)
 wait(true);msg('Модель загружается в браузер…');pick(null)
 try{
 const url='https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2'
 const {pipeline,env}=await import(/* @vite-ignore */ url)
 env.allowLocalModels=false;env.backends.onnx.wasm.numThreads=1
 model??=await pipeline('feature-extraction','Xenova/paraphrase-multilingual-MiniLM-L12-v2')
 const [q,...vectors]=(await model([text,...ideas.map(x=>x[0])],{pooling:'mean',normalize:true})).tolist()
 if(seq.current!==id)return; const scores=vectors.map(v=>v.reduce((s,n,i)=>s+n*q[i],0))
 const best=Math.max(...scores);if(best>.25)pick(scores.indexOf(best))
 msg(best>.25?'Подбор MiniLM · на устройстве':'Нет точного совпадения. Выберите тему.')
 }catch{fallback()}finally{clearTimeout(timeout);if(seq.current===id)wait(false)}
 }
 return <div className="supportBox tile"><h3>Что сейчас мешает работать?</h3><p>Личный подбор практических шагов. Текст не сохраняется и не передаётся команде. Для медицинских вопросов обратитесь к специалисту.</p>
 <textarea value={text} disabled={busy} onChange={e=>{seq.current++;pick(null);msg("");set(e.target.value)}} maxLength={350} placeholder="Например, весь день на созвонах и не успеваю к сроку"/>
 <div className="line"><button disabled={!text.trim()||busy} className="action" onClick={ask}>Подобрать с ИИ</button><button className="ghostBtn" onClick={pause}>Минута отдыха</button></div>
 <small>Первый запуск скачает модель MiniLM. Можно сразу выбрать тему вручную.</small>
 <div className="switches">{ideas.map(([t],i)=><button key={t} aria-pressed={idx===i} onClick={()=>{seq.current++;wait(false);pick(i);msg('Выбранная тема')}}>{t}</button>)}</div>
 <small role="status">{status}</small>{idx!=null&&<div className="tile"><h3>{ideas[idx][1]}</h3><p>{ideas[idx][2]}</p><button className="ghostBtn" onClick={()=>add(ideas[idx][1])}>+ В личные задачи</button></div>}</div>
}
export function Archive({weeks,open}){return <div className="planList"><div className="line"><h3>Недельные опросы</h3><button className="action" onClick={open}>Мой опрос</button></div>{[...weeks].reverse().map(w=><div className="tile line" key={w.week_start}><b>{weekLabel(w.week_start)}</b><span>Ответов · {w.respondents}</span><small>{w.is_visible?'Индекс '+w.burnout_index+' · Усталость '+w.avg_fatigue+' · Стресс '+w.avg_stress+' · Сверх нормы '+w.avg_overtime+' ч':'Ожидаем три ответа'}</small></div>)}</div>}
