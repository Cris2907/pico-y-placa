import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {key,date,add,fmt,monthDay,localToday,holidays,restriction,status,detectCity,events,agenda,google,countdown} from './calendar';
import {draw} from './route';
import './style.css';

const cities=['Medellín','Bogotá','Cali'];
const base=import.meta.env.BASE_URL;
const path=location.pathname.slice(base.length);
const initial=({'medellin/':'Medellín','medellin/manana/':'Medellín','bogota/':'Bogotá','cali/':'Cali','motos/':'Medellín'})[path];
const tomorrowPage=path==='medellin/manana/';
function read(k,fallback){try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
if('serviceWorker' in navigator) navigator.serviceWorker.register(base+'sw.js').catch(()=>{});
function Tools(){
  const [dark,toggle]=useState(()=>read('via-dark',window.matchMedia?.('(prefers-color-scheme: dark)').matches||false));
  const [offline,setOffline]=useState(!navigator.onLine);
  const [install,prompt]=useState(null);
  useEffect(()=>{document.documentElement.dataset.mode=dark?'dark':'light';save('via-dark',dark)},[dark]);
  useEffect(()=>{
    const update=()=>setOffline(!navigator.onLine);
    const offer=e=>{e.preventDefault();prompt(e)};
    window.addEventListener('beforeinstallprompt',offer);
    window.addEventListener('online',update);window.addEventListener('offline',update);
    return ()=>{window.removeEventListener('beforeinstallprompt',offer);window.removeEventListener('online',update);window.removeEventListener('offline',update)};
  },[]);
  return <div className="wrap tools">
    <a href={base}>Inicio</a>
    <button onClick={()=>toggle(!dark)}>{dark?'☀ Modo claro':'◐ Modo oscuro'}</button>
    {install?<button onClick={()=>{install.prompt();prompt(null)}}>Instalar</button>:
      <details><summary>Instalar</summary><p>En Safari de iPhone, toca Compartir y Agregar a inicio. En Chrome, busca Instalar aplicación en el menú. Abre la app con conexión antes de usarla sin internet.</p></details>}
    {offline&&<b>Sin conexión · Datos guardados. Verifica si hubo cambios antes de salir.</b>}
  </div>
}
function Alerts({plan,city,kind,digit,now}){
  if(!plan.length)return <p>Sin próximas restricciones confirmadas para este número en los próximos 31 días.</p>;
  const link='data:text/calendar;charset=utf-8,'+encodeURIComponent(agenda(plan,city,kind,digit,now));
  return <details><summary>Recordatorios · {plan.length} fechas</summary>
    <p>Próxima fecha el {fmt(new Date(plan[0].day),{dateStyle:'full'})}. Solo incluye restricciones urbanas confirmadas de los próximos 31 días.</p>
    <a href={link} download="pico-y-placa.ics">Descargar para Apple o Google Calendar</a>
    <p>Importa el archivo .ics y comprueba los avisos de las 8 p. m. de la noche anterior. Se omiten avisos pasados. Las fechas importadas no se actualizan solas.</p>
    <a href={google(plan[0],city,kind,digit)} target="_blank" rel="noreferrer">Añadir próxima fecha a Google Calendar</a> · Configura allí la alerta.
  </details>;
}
const days=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
function storedCity(){
  try {const value=localStorage.getItem('pico-city');return cities.includes(value)?value:''} catch {return ''}
}
function useHolidays(years){
  const [feeds,setFeeds]=useState({});
  useEffect(()=>{
    const controller=new AbortController();
    for(const year of years.split(',')){
      if(+year<1984 || +year>2035) continue;
      fetch('https://calendarioconfestivos.co/api/festivos/'+year+'.json',{signal:controller.signal})
        .then(async r=>{if(!r.ok)throw Error();return r.json()})
        .then(data=>{
          if(data.pais!=='CO'||data.anio!=year||!Array.isArray(data.festivos))return;
          const names={};
          for(const {fecha,nombre} of data.festivos){
            if(typeof nombre!=='string'||!fecha?.startsWith(year+'-'))return;
            names[fecha]=[names[fecha],nombre].filter(Boolean).join(' / ');
          }
          setFeeds(prev=>({...prev,[year]:names}));
        }).catch(()=>{});
    }
    return ()=>controller.abort();
  },[years]);
  return d=>{const year=d.getUTCFullYear();return feeds[year]?.[key(d)] || holidays(year)[key(d)]}
}
function RouteMap(){
  const ref=useRef(null);
  useEffect(()=>{const observer=new ResizeObserver(()=>draw(ref.current));observer.observe(ref.current);return ()=>observer.disconnect()},[]);
  return <canvas id="map" ref={ref} aria-hidden="true"/>;
}
function App(){
  const [city,setCity]=useState(()=>initial||storedCity()),[locationText,setLocationText]=useState('Elige tu ciudad'),
    [rules,setRules]=useState(null),[failed,setFailed]=useState(false),
    [selected,setSelected]=useState(()=>add(localToday(),tomorrowPage?1:0)),[today,setToday]=useState(localToday);
  const manual=useRef(false);
  function choose(name){manual.current=true;setCity(name);try{localStorage.setItem('pico-city',name)}catch{}}
  useEffect(()=>{
    if(initial||storedCity()||!navigator.geolocation)return;
    setLocationText('Buscando tu ciudad…');
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(manual.current)return;
      const match=detectCity(coords);if(match)choose(match);else setLocationText('Elige tu ciudad');
    },()=>setLocationText('Elige tu ciudad'),{timeout:7000,maximumAge:300000});
  },[]);
  useEffect(()=>{fetch(import.meta.env.BASE_URL+'rotations.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setRules).catch(()=>setFailed(true))},[]);
  useEffect(()=>{const id=setInterval(()=>{const next=localToday();if(+today!==+next){setSelected(prev=>tomorrowPage&&+prev===+add(today,1)?add(next,1):+prev===+today?next:prev);setToday(next)}},30000);return ()=>clearInterval(id)},[today]);
  const y=selected.getUTCFullYear(),m=selected.getUTCMonth()+1;
  const monday=add(selected,-((selected.getUTCDay()+6)%7)),week=days.map((_,i)=>add(monday,i));
  const holiday=useHolidays([...new Set([y,...week.map(d=>d.getUTCFullYear())])].sort().join(','));
  const [kind,setKind]=useState(path==='motos/'?'Moto':'Carro');
  const [vehicles,setVehicles]=useState(()=>read('via-vehicles',[]));
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),15000);return()=>clearInterval(timer)},[]);
  const basic=rules?.[city];
  const rule=basic&&kind==='Moto'&&city!=='Medellín'?{...basic,guideOnly:true}:basic;
  const current=rule&&restriction(rule,selected,holiday(selected));
  const [numbers,setNumbers]=useState(()=>({Carro:read('pico-digit',null),Moto:read('via-moto',null)}));
  const digit=numbers[kind];
  function pick(n,type=kind){
    setNumbers(prev=>({...prev,[type]:n}));
    save(type==='Moto'?'via-moto':'pico-digit',n);
  }
  const active=city+' · '+kind+' '+digit;
  const saved=vehicles.some(v=>v.id===active);
  function toggle(){
    const next=saved?vehicles.filter(v=>v.id!==active):[...vehicles,{city,kind,digit,id:active}];
    setVehicles(next);save('via-vehicles',next);
  }
  const tomorrow=add(today,1);
  const preview=rule&&restriction(rule,tomorrow,holiday(tomorrow));
  const regional=d=>kind==='Carro'&&rule?.regional?.includes(key(d));
  const plan=rule?events(rule,digit,today,now):[];
  const state=current && status(current,digit);
  const headline=state==='restricted'?'Tu placa tiene restricción':
    state==='free' && current.digits?'Sin restricción para tu placa':current?.label;
  const long=d=>fmt(d,{dateStyle:'full'});
  function dayButton(d,weekly=false){
    const h=holiday(d),info=restriction(rule,d,h),type=status(info,digit);
    const summary=regional(d)?'Regional':type==='unknown'?'Sin confirmar':type==='restricted'?'Restricción':
      type==='free'?'Libre':info.digits.join(' · ');
    return <button key={key(d)} className={regional(d)?'general':type} aria-pressed={+selected===+d}
      aria-label={[long(d),summary,h].filter(Boolean).join(', ')}
      aria-current={+today===+d?'date':undefined} onClick={()=>setSelected(d)}>
      {weekly && <small>{days[(d.getUTCDay()+6)%7]}</small>}
      <b>{d.getUTCDate()}{h && <sup>✦</sup>}</b>
      {weekly ? <span>{summary}</span> : <i/>}
    </button>;
  }
  return <><header><div className="wrap bar">
    <strong><i>≋</i> Vía Colombia</strong>
    <select aria-label="Ciudad" value={city} onChange={e=>choose(e.target.value)}>
      <option value="" disabled>Ciudad</option>
      {cities.map(c=><option key={c}>{c}</option>)}
    </select>
  </div></header>
  <Tools/><main className="wrap">
    <div className="intro"><h1>Pico y placa{kind==='Moto'?' para motos':''}{tomorrowPage&&+selected===+tomorrow?' mañana':''}{city && ' en '+city}</h1>
      <nav>{['Carro','Moto'].map(type=><button key={type} aria-pressed={kind===type} onClick={()=>setKind(type)}>{type}</button>)}</nav>
    </div>
    {vehicles.length>0&&<div className="saved">{vehicles.map(v=><button key={v.id} aria-pressed={active===v.id} onClick={()=>{choose(v.city);setKind(v.kind);pick(v.digit,v.kind);setSelected(localToday())}}>{v.id}</button>)}</div>}
    {!city?<section className="panel"><h2>{locationText}</h2>
      <p>Consulta los días de restricción según tu placa.</p>
      <nav>{cities.map(c=><button key={c} onClick={()=>choose(c)}>{c}</button>)}</nav>
    </section>:!current?<p>{failed?'No se pudo cargar el calendario. Recarga la página.':'Cargando calendario…'}</p>:
    <>
      <section className="hero"><RouteMap/><div className="content" aria-live="polite">
        <small>{+selected===+today?'Hoy · ':''}{long(selected)}</small>
        <h2>{regional(selected)?'Revisa el ingreso regional':headline}</h2>
        {state==='restricted'&&+selected===+today&&<strong>{countdown(rule,today,now)}</strong>}
        {regional(selected)&&<p>Entrada por corredores regulados · pares de 12 a 16 h, impares de 16 a 20 h. <a href={rule.source}>Ver medida</a></p>}
        {current.digits && <div className="plates">Restringidos
          {current.digits.map(n=><b key={n} className={n===digit?'match':''}>{n}</b>)}
        </div>}
        <p>{current.digits?rule.hours:current.note}
          {current.source && <> · <a href={current.source}>Ver anuncio</a></>}
          {current.unknown && <> · <a href={rule.source}>Consultar fuente</a></>}
        </p>
      </div></section>
      <button className="tomorrow" onClick={()=>setSelected(tomorrow)}>
        <span>Mañana · {monthDay(tomorrow)}</span>
        <strong>{regional(tomorrow)?'Ingreso regional':preview.unknown?preview.label:!preview.digits?'Sin pico y placa':digit===null?'Placas '+preview.digits.join(' · '):preview.digits.includes(digit)?'Te aplica · '+rule.hours:'Sin restricción para tu placa'} →</strong>
      </button>
      {!rule.guideOnly && <section className="panel picker">
        <div className="row"><strong>{kind==='Moto'?'Primer número de tu placa':'Último dígito de tu placa'}</strong>
          {digit!==null && <button className="clear" onClick={()=>pick(null)}>Ver todas</button>}
        </div>
        <div className="digits">{Array.from({length:10},(_,n)=>
          <button key={n} aria-label={(kind==='Moto'?'Primer número ':'Placa terminada en ')+n} aria-pressed={digit===n}
            onClick={()=>pick(digit===n?null:n)}>{n}</button>)}</div>
        <p>{digit===null?'Elige un número para ver qué días te aplica.':active+' · Solo en este navegador.'}</p>
        {digit!==null&&<div className="actions">
          <button onClick={toggle}>{saved?'Quitar de favoritos':'Guardar vehículo'}</button>
          <Alerts {...{plan,city,kind,digit,now}}/>
        </div>}
      </section>}
      {city==='Bogotá' && kind==='Carro' && <p>Los retornos pueden tener medidas adicionales. <a href={rule.source}>Pico y placa regional</a></p>}
      <section className="panel">
        <div className="row"><h2>{monthDay(monday)} – {monthDay(week[6])}</h2>
          <nav><button aria-label="Semana anterior" onClick={()=>setSelected(add(selected,-7))}>‹</button>
          <button onClick={()=>setSelected(localToday())}>Hoy</button>
          <button aria-label="Semana siguiente" onClick={()=>setSelected(add(selected,7))}>›</button></nav>
        </div>
        <div className="week">{week.map(d=>dayButton(d,true))}</div>
      </section>
      <section className="panel">
        <div className="row"><h2>{fmt(selected,{month:'long',year:'numeric'})}</h2>
          <nav>{[-1,1].map(n=><button key={n} aria-label={n<0?'Mes anterior':'Mes siguiente'}
            onClick={()=>setSelected(date(y,m+n,1))}>{n<0?'‹':'›'}</button>)}</nav>
        </div>
        <div className="month">{days.map(n=><small key={n}>{n}</small>)}
          {Array.from({length:(date(y,m,1).getUTCDay()+6)%7},(_,i)=><span key={'blank'+i}/>)}
          {Array.from({length:date(y,m+1,0).getUTCDate()},(_,i)=>dayButton(date(y,m,i+1)))}
        </div>
        <div className="legend"><span className="restricted"><i/>{digit===null?'Con restricción':'Te aplica'}</span>
          <span className="free"><i/>Libre</span><span className="unknown"><i/>Sin confirmar</span><span>✦ Festivo</span></div>
        {holiday(selected) && <p>{holiday(selected)}</p>}
      </section>
      <footer><strong>¿Cómo consultar el pico y placa en {city}?</strong>
        <p>{rule.guideOnly?'No se aplica la tabla de carros a motocicletas.':('Elige el '+(kind==='Moto'?'primer':'último')+' número de tu placa. Horario de '+rule.hours.replace(' – ',' a ')+' (hora de Colombia).')} Verifica las excepciones antes de salir.</p>
        {rule.guideOnly && <p><a href={base+'motos/'}>Ver guía de motos</a></p>}<p>Calendario hasta el {fmt(new Date(rule.end),{dateStyle:'long'})} · <a href={rule.source}>Fuente oficial de {city}</a></p>
        Festivos de <a href="https://calendarioconfestivos.co/api/">Calendario con Festivos</a> (CC BY 4.0) con cálculo local de respaldo.
      </footer>
    </>}
  </main></>;
}
createRoot(document.getElementById('root')).render(path==='barranquilla/'?<><Tools/><h1 className="wrap">Movilidad en Barranquilla</h1></>:<App/>);
