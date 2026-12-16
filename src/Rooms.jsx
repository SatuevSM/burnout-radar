import {useState,useEffect,useRef} from 'react'
import {weekLabel} from './lib/scale.js'
import './rooms.css'

export function Theme(){
 const [light,set]=useState(()=>localStorage.getItem('brTheme')==='day')
 useEffect(()=>{document.documentElement.dataset.skin=light?'day':'night';localStorage.setItem('brTheme',light?'day':'night')},[light])
 return <button className="skinBtn" aria-label="Сменить тему" title={light?'Тёмная тема':'Светлая тема'} onClick={()=>set(!light)}>{light?'☾':'☀'}</button>
}
export function Pause(){
 const [left,set]=useState(60),[on,start]=useState(false)
 useEffect(()=>{if(!on||!left)return;const timer=setTimeout(()=>set(left-1),1000);return()=>clearTimeout(timer)},[on,left])
 return <center><div className={'orbBall '+(on&&left?'run':'')}>{left} с</div><p>{left?'Отведите взгляд от экрана. Расслабьте плечи и дышите в удобном темпе.':'Пауза завершена. Как вы себя чувствуете?'}</p><button className="action" onClick={()=>{if(!left){set(60);start(true)}else start(!on)}}>{!left?'Ещё минута':on?'Пауза':'Начать'}</button></center>
}
const ideas=[

 ['Слишком много задач и срочных дедлайнов','Уточнить главный приоритет','Выпишите три ближайших срока. Спросите руководителя, какой результат нужен первым и какую задачу можно сдвинуть.',/задач|срок|дедлайн|успев/],
 ['Усталость и нехватка сил','Выделить время на перерыв','Сделайте короткую паузу без уведомлений. После неё выберите один небольшой шаг вместо всей очереди.',/устал|сил|выгор|отдых/],
 ['Напряжение в команде','Обсудить ситуацию один на один','Опишите конкретный эпизод без оценки человека. Скажите, что вам помешало, и предложите одно изменение.',/коллег|ссор|конфликт|стресс/],
 ['Постоянные переработки по вечерам','Согласовать границу рабочего дня','За 20 минут до конца дня запишите незавершённое, следующий шаг и время возврата. Отдельно договоритесь о канале экстренной связи. Через три дня сравните время ухода с обычным.',/вечер|переработ|ноч/],
 ['Не могу сосредоточиться из-за встреч','Забронировать время без встреч','Найдите два созвона без решений. Предложите заменить их сообщениями на одну неделю. Сразу заблокируйте освободившееся время в календаре. В пятницу посчитайте возвращённые минуты.',/встреч|фокус|сосредоточ/],
 ['Горят сроки, некому делегировать','Согласовать урезанную версию к сроку','За 10 минут отделите обязательный результат от доработок. Сравните трудоёмкость с часами до сдачи. Отправьте два варианта на выбор. Через сутки проверьте, что лишние пункты действительно сняты.',/делегир|нехватка людей|некому/],
 ['Требования меняются каждый день','Ввести правило обмена приоритетов','В течение трёх дней принимайте срочную задачу только взамен другой. Записывайте, что отложили. В пятницу сравните число незавершённых дел с понедельником.',/меняют|приоритет|требован/],
 ['Жду решения от смежной команды','Снять зависимость до обеда','Сформулируйте один вопрос с двумя вариантами. Укажите, какое решение обратимо и что можно продолжить без ответа. Назначьте время повторной проверки.',/жду|зависим|блокир/]]
function Capacity({add}){
 const [need,n]=useState(18),[free,f]=useState(12)
 const gap=Math.max(0,need-free)
 return <section className="capacity"><b>Что реально сдать к сроку?</b>
 <label>Объём работы · {need} ч<input type="range" min="1" max="80" value={need} onChange={e=>n(+e.target.value)}/></label>
 <label>Свободно до срока · {free} ч<input type="range" min="0" max="80" value={free} onChange={e=>f(+e.target.value)}/></label>
 <p>{gap?'Не хватает '+gap+' ч. В срок помещается '+Math.floor(100*free/need)+'% работы по времени. Предложите сократить объём или пересмотреть срок.':'План помещается. Резерв составит '+(free-need)+' ч.'}</p>
 {gap>0&&<button className="action" onClick={()=>add('Перенести '+gap+' ч работы за рамки текущего срока')}>Создать задачу на пересмотр объёма</button>}</section>
}
const phrases=['До пятницы успею сделать А или Б. Что оставляем первым?','Предлагаю на два дня оставить одну основную задачу. В четверг сверим остаток.','На встрече мы приняли разные сроки. Давай за 15 минут определим один и зафиксируем его письменно.','После 18 часов передаю срочные обращения дежурному. Что считаем срочным?','Давайте заменим два статуса короткими сообщениями. В пятницу сверим, сколько времени вернулось.','К сроку помещается основная версия без дополнительных функций. Полную могу сдать позже. Какой вариант согласуем?','Если берём новую задачу сегодня, какую из текущих переносим?','Для продолжения нужен выбор между А и Б. Сможем согласовать до 12 часов?']
let model
export function Support({add,pause,initial}){
 const [text,set]=useState(''),[idx,pick]=useState(initial),[status,msg]=useState(''),[busy,wait]=useState(false)
 const seq=useRef(0)
 async function ask(){
 const id=++seq.current
 function fallback(){
 if(seq.current!==id)return
 const n=/делегир|некому|не хватает людей/i.test(text)?5:ideas.findIndex(x=>x[3].test(text))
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
 const best=Math.max(...scores);if(best>.25)pick(/делегир|некому|не хватает людей/i.test(text)?5:scores.indexOf(best))
 msg(best>.25?'Подбор MiniLM · на устройстве':'Нет точного совпадения. Выберите тему.')
 }catch{fallback()}finally{clearTimeout(timeout);if(seq.current===id)wait(false)}
 }
 return <div className="supportBox tile"><h3>Что сейчас мешает работать?</h3><p>Личный подбор практических шагов. Текст не сохраняется и не передаётся команде. Для медицинских вопросов обратитесь к специалисту.</p>
 <textarea value={text} disabled={busy} onChange={e=>{seq.current++;pick(null);msg("");set(e.target.value)}} maxLength={350} placeholder="Например, весь день на созвонах и не успеваю к сроку"/>
 <div className="line"><button disabled={!text.trim()||busy} className="action" onClick={ask}>Подобрать с ИИ</button><button className="ghostBtn" onClick={pause}>Минута отдыха</button></div>
 <small>Первый запуск скачает модель MiniLM. Можно сразу выбрать тему вручную.</small>
 <div className="switches">{ideas.map(([t],i)=><button key={t} aria-pressed={idx===i} onClick={()=>{seq.current++;wait(false);pick(i);msg('Выбранная тема')}}>{t}</button>)}</div>
 <small role="status">{status}</small>{idx!=null&&<div className="tile"><h3>{ideas[idx][1]}</h3><p>{ideas[idx][2]}</p>{(idx===0||idx===5)&&<Capacity add={add}/>}<blockquote>{phrases[idx]}</blockquote><button className="ghostBtn" onClick={async()=>{try{await navigator.clipboard.writeText(phrases[idx]);msg('Текст скопирован')}catch{msg('Выделите текст и скопируйте вручную')}}}>Скопировать фразу</button> <button className="ghostBtn" onClick={()=>add(ideas[idx][1])}>+ В личные задачи</button></div>}</div>
}
export function Archive({weeks,open}){return <div className="planList"><div className="line"><h3>Недельные опросы</h3><button className="action" onClick={open}>Мой опрос</button></div>{[...weeks].reverse().map(w=><div className="tile line" key={w.week_start}><b>{weekLabel(w.week_start)}</b><span>Ответов · {w.respondents}</span><small>{w.is_visible?'Индекс '+w.burnout_index+' · Усталость '+w.avg_fatigue+' · Стресс '+w.avg_stress+' · Сверх нормы '+w.avg_overtime+' ч':'Ожидаем три ответа'}</small></div>)}</div>}
