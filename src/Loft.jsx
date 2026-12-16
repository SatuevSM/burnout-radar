import {useEffect,useRef,useState} from 'react'
import './loft.css'

const areas=['Студия задач','Переговорная','Зона отдыха','Поддержка']
export function Office({go,relax,tasks,plans,score,survey,now,count}){
 const mount=useRef(), turn=useRef(.64),[loading,status]=useState('Загружаем офис…')
 const visit=i=>[()=>go('tasks'),()=>go('plans'),relax,()=>go('help')][i]()
 useEffect(()=>{
 let stop=false,clean
 const url='https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js'
 import(/* @vite-ignore */ url).then(T=>{
 if(stop)return
 clean=scene(T,mount.current,turn,visit);status('')
 }).catch(()=>{if(!stop)status('3D недоступно. Откройте нужную зону кнопкой ниже.')})
 return()=>{stop=true;clean?.()}
 },[])
 return <div className="loft">
 <div className="lobby"><div><small>Команда · последняя сводка</small><h2>Индекс нагрузки <em>{score??'—'}</em></h2></div>
 <button className="ghostBtn" onClick={()=>go('signals')}>Сигналы · {count} ↗</button>
 <button className="action" onClick={survey}>Мой опрос · {now.respondents} отв.</button></div>
 <div className="diorama"><div ref={mount} className="viewport"/>{loading&&<span>{loading}</span>}
 <div className="camera"><button onClick={()=>turn.current-=.32} aria-label="Повернуть влево">↶</button><button onClick={()=>turn.current=.64}>Общий вид</button><button onClick={()=>turn.current+=.32} aria-label="Повернуть вправо">↷</button></div></div>
 <div className="zoneKeys">{areas.map((name,i)=><button key={name} onClick={()=>visit(i)}><b>{name} ↗</b><small>{['Открыто задач · '+tasks,'Решения · '+plans,'Минута тишины','Личный помощник'][i]}</small></button>)}</div></div>
}

function scene(T,host,turn,visit){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))
 const canvas=renderer.domElement
 host.append(canvas)
 const world=new T.Scene(),cam=new T.OrthographicCamera(-10,10,8,-8,.1,100)
 const sun=new T.DirectionalLight(0xffe6c5,2.05)
 sun.position.set(6,12,5);world.add(sun,new T.HemisphereLight(0xfffaff,0xc4b6dc,1.95))
 const cube=new T.BoxGeometry(),oval=new T.SphereGeometry(1,14,10),cyl=new T.CylinderGeometry(1,1,1,20)
 const mats=new Map(),moves=[],groups=[]
 let parent=world
 function shape(g,x,y,z,a,b,c,color){
 if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.8}))
 const m=new T.Mesh(g,mats.get(color));m.position.set(x,y,z);m.scale.set(a,b,c);parent.add(m);return m
 }
 const box=(...p)=>shape(cube,...p),ball=(...p)=>shape(oval,...p),tube=(x,y,z,r,h,c)=>shape(cyl,x,y,z,r,h,r,c)
 const ink=0x34334e,wood=0xcb8458,cream=0xffe8c0,green=0x2a9977,coral=0xf57547
 function plant(x,z,h=1){
 tube(x,.28,z,.31,.56,cream);tube(x,.54,z,.34,.09,wood)
 for(let j=0;j<6;j++){const a=j*1.04;let leaf=ball(x+.21*Math.sin(a),.54+h*.36,z+.21*Math.cos(a),.13,h*.54,.16,j%2?green:0x82c36c);leaf.rotation.z=-.6*Math.sin(a);leaf.rotation.x=.6*Math.cos(a)}
 }
 function person(x,z,color,angle=0){
 const p=parent,g=new T.Group();parent.add(g);parent=g;g.position.set(x,0,z);g.rotation.y=angle
 for(const side of [-1,1]){box(side*.16,.32,0,.22,.49,.23,ink);box(side*.16,.11,.08,.25,.18,.38,0xfff8e4);ball(side*.35,.8,.09,.12,.26,.13,color)}
 box(0,.77,0,.55,.57,.42,color)
 const skin=color===green?0xae6645:0xffb68c
 box(0,1.37,0,.63,.61,.57,skin);box(0,1.68,-.03,.7,.21,.64,ink);box(-.24,1.51,.24,.17,.19,.13,ink)
 for(const s of [-1,1])box(s*.15,1.37,.29,.065,.095,.025,ink)
 box(.01,1.23,.29,.12,.03,.02,wood)
 const f=moves.length;moves.push(t=>{g.scale.y=1+.025*Math.sin(t*2+f)})
 parent=p;return g
 }
 function table(x,z,w,d){
 box(x,.91,z,w,.15,d,cream)
 for(const a of [-1,1])for(const b of [-1,1])box(x+a*(w/2-.16),.44,z+b*(d/2-.16),.105,.88,.105,wood)
 }
 function sofa(x,z,color){
 box(x,.38,z,2.75,.55,1,color);box(x,.89,z-.44,2.8,1,.26,color)
 for(const j of [-1,1]){box(x+j*1.29,.69,z,.28,.61,1,color);box(x+j*.57,.69,z,1.1,.15,.8,cream);box(x+j*.84,.99,z-.18,.47,.47,.17,j<0?coral:cream).rotation.z=.18*j}
 }
 box(0,-.4,0,14.5,.55,10.5,0x303350)
 box(0,-.13,0,14.35,.17,10.35,wood)
 const colors=[0x697fca,0x9a76cc,0x3baf98,0xe8805d]
 for(let i=0;i<4;i++){
 const group=new T.Group();groups.push(group);world.add(group);parent=group
 group.position.set(i%2?3.55:-3.55,0,i>1?2.55:-2.55)
 for(let j=0;j<12;j++)box(0,-.045,-2.29+j*.416,7,.09,.407,j%2?0xe6b787:0xf2c897)
 box(0,.024,.02,5.55,.04,3.65,colors[i])
 box(0,.05,.02,5.25,.02,3.38,[0xa0bceb,0xcbb9e8,0x98d9c2,0xffb995][i])
 if(i<2){
 box(0,1.51,-2.46,7,3,.16,i?0xc2b6e9:0x9bb5de)
 box(0,3.04,-2.46,7,.12,.22,cream)
 for(const x of [-2,0,2]){
 box(x,1.87,-2.34,1.87,1.74,.12,cream);box(x,1.87,-2.25,1.73,1.57,.09,0x8fdcfb)
 for(let j=0;j<5;j++){const h=.3+((j+Math.abs(x))%3)*.18;box(x-.66+.33*j,1.11+h/2,-2.18,.31,h,.06,0x80acdc)}
 box(x,1.87,-2.12,.065,1.58,.06,cream)
 }}
 if(i%2===0){
 box(-3.46,1.12,0,.15,2.25,5,0xb2c9dd)
 for(let j=0;j<3;j++){box(-3.25,.68+j*.63,0,.43,.09,3.9,wood);for(let q=0;q<8;q++)box(-3.24,.95+j*.63,-1.66+q*.22,.3,.37+q%3*.05,.18,[cream,green,coral,ink][(q+j)%4])}
 }
 plant(2.9,-1.83);plant(-2.63,1.75,.73)
 if(i===0){
 for(const x of [-1.4,1.25]){
 table(x,0,2.38,1.1);box(x,1.22,0,.12,.48,.1,ink);box(x,1.58,0,1.25,.76,.11,ink);box(x,1.58,.065,1.13,.64,.03,0x324870)
 for(let j=0;j<4;j++)box(x-.18,1.77-j*.13,.09,.35+.13*(j%3),.045,.02,j%2?0xffb488:0x87fff5)
 box(x,1,.35,.7,.06,.26,ink);tube(x+.87,1.12,.23,.12,.25,coral)
 person(x,-.94,x>0?green:coral)
 }}else if(i===1){
 table(0,0,3.68,1.65)
 for(const x of [-1.1,1.1]){person(x,-1.28,0x6362be);box(x,1.02,0,.62,.04,.81,0xffffff);tube(x+.5,1.1,0,.1,.22,green)}
 person(2.25,.05,coral,-1.57)
 for(let j=0;j<3;j++){const u=(j-1)*1.21;tube(u,.3,1.55,.075,.54,ink);box(u,.59,1.55,.71,.16,.62,0x56447e);box(u,1,1.82,.7,.76,.13,0x68538d)}
 }else if(i===2){
 sofa(-.4,-.88,green);tube(-.36,.38,.73,.83,.14,cream);tube(-.36,.19,.73,.18,.36,wood);tube(-.53,.56,.73,.13,.23,coral)
 for(let j=0;j<3;j++){const puff=ball(-.53,.85,.73,.044,.09,.05,0xfff7ee);moves.push(t=>{puff.position.y=.72+((t+j*.33)%1)*.56;puff.position.x=-.53+.06*Math.sin(t*6+j)})}
 plant(-2.38,-1.52,1.61);person(1.86,-.77,0xeab442,-.8)
 }else{
 sofa(.05,-1,0x8761b1);person(-1.95,.28,green,1.3);person(1.95,.28,0x5375c9,-1.3)
 table(0,.75,1.65,.82);box(0,1.04,.74,.7,.09,.49,coral)
 tube(2.61,1.06,1.62,.06,2.12,ink);tube(2.61,2.02,1.62,.46,.5,0xffd060);tube(2.61,.11,1.62,.36,.17,ink)
 }}
 parent=world
 const walker=person(0,0,0x7052b4,1.57)
 moves.push(t=>{walker.position.x=4.6*Math.sin(t*.36);walker.rotation.y=1.57*Math.sign(Math.cos(t*.36));walker.position.y=.045*Math.abs(Math.sin(t*5))})
 const ray=new T.Raycaster(),point=new T.Vector2()
 function zone(e){
 const r=canvas.getBoundingClientRect();point.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height)
 ray.setFromCamera(point,cam);let m=ray.intersectObjects(groups,true)[0]?.object
 while(m&&m.parent!==world)m=m.parent
 return groups.indexOf(m)
 }
 let x=null,angle=.64,drag=false
 canvas.onpointerdown=e=>{x=e.clientX;drag=false;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(x!==null&&Math.abs(e.clientX-x)>3){drag=true;turn.current-=(e.clientX-x)/150;x=e.clientX}
 else if(x===null){const z=zone(e);canvas.title=areas[z]||'';canvas.style.cursor=z<0?'grab':'pointer'}}
 canvas.onpointercancel=()=>{x=null}
 canvas.onpointerup=e=>{x=null;const i=zone(e);if(!drag&&i>=0)visit(i)}
 function size(){
 const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return
 const a=w/h,b=Math.max(7.6,9.55/a)
 Object.assign(cam,{left:-a*b,right:a*b,top:b,bottom:-b})
 cam.updateProjectionMatrix();renderer.setSize(w,h)
 }
 const observer=new ResizeObserver(size);observer.observe(host);size()
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches
 let last=-100
 renderer.setAnimationLoop(ms=>{
 if(ms-last<32||document.hidden)return;last=ms
 angle+=(turn.current-angle)*(still?1:.17)
 cam.position.set(20*Math.sin(angle),18,20*Math.cos(angle));cam.lookAt(0,1.23,0)
 if(!still)moves.forEach(fn=>fn(ms*.001))
 renderer.render(world,cam)
 })
 return()=>{observer.disconnect();renderer.setAnimationLoop(null);[cube,cyl,oval,...mats.values()].forEach(m=>m.dispose());renderer.dispose();canvas.remove()}
}