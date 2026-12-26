import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {key,date,add,fmt,monthDay,localToday,holidays,restriction,status,detectCity} from './calendar';
import {draw} from './route';
import './style.css';

const cities=['Medellín','Bogotá'];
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
  const [city,setCity]=useState(storedCity),[locationText,setLocationText]=useState('Elige tu ciudad'),
    [rules,setRules]=useState(null),[failed,setFailed]=useState(false),
    [selected,setSelected]=useState(localToday),[today,setToday]=useState(localToday);
  const manual=useRef(false);
  function choose(name){manual.current=true;setCity(name);try{localStorage.setItem('pico-city',name)}catch{}}
  useEffect(()=>{
    if(storedCity()||!navigator.geolocation)return;
    setLocationText('Buscando tu ciudad…');
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(manual.current)return;
      const match=detectCity(coords);if(match)choose(match);else setLocationText('Elige tu ciudad');
    },()=>setLocationText('Elige tu ciudad'),{timeout:7000,maximumAge:300000});
  },[]);
  useEffect(()=>{fetch(import.meta.env.BASE_URL+'rotations.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setRules).catch(()=>setFailed(true))},[]);
  useEffect(()=>{const id=setInterval(()=>{const next=localToday();if(+today!==+next){setSelected(prev=>+prev===+today?next:prev);setToday(next)}},30000);return ()=>clearInterval(id)},[today]);
  const y=selected.getUTCFullYear(),m=selected.getUTCMonth()+1;
  const monday=add(selected,-((selected.getUTCDay()+6)%7)),week=days.map((_,i)=>add(monday,i));
  const holiday=useHolidays([...new Set([y,...week.map(d=>d.getUTCFullYear())])].sort().join(','));
  const rule=rules?.[city],current=rule&&restriction(rule,selected,holiday(selected));
  const [digit,setDigit]=useState(()=>{
    try {
      const value=localStorage.getItem('pico-digit');
      if (/^[0-9]$/.test(value)) return Number(value);
    } catch {}
    return null;
  });
  function pick(n){
    setDigit(n);
    try {
      if(n===null) localStorage.removeItem('pico-digit');
      else localStorage.setItem('pico-digit',String(n));
    } catch {}
  }
  const state=current && status(current,digit);
  const headline=state==='restricted'?'Tu placa tiene restricción':
    state==='free' && current.digits?'Sin restricción para tu placa':current?.label;
  const long=d=>fmt(d,{dateStyle:'full'});
  function dayButton(d,weekly=false){
    const h=holiday(d),info=restriction(rule,d,h),type=status(info,digit);
    const summary=type==='unknown'?'Sin confirmar':type==='restricted'?'Restricción':
      type==='free'?'Libre':info.digits.join(' · ');
    return <button key={key(d)} className={type} aria-pressed={+selected===+d}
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
  <main className="wrap">
    <div className="intro"><h1>Pico y placa{city && ' en '+city}</h1><span>Carros particulares</span></div>
    {!city?<section className="panel"><h2>{locationText}</h2>
      <p>Consulta los días de restricción según el último número de tu placa.</p>
      <nav>{cities.map(c=><button key={c} onClick={()=>choose(c)}>{c}</button>)}</nav>
    </section>:!current?<p>{failed?'No se pudo cargar el calendario. Recarga la página.':'Cargando calendario…'}</p>:
    <>
      <section className="hero"><RouteMap/><div className="content" aria-live="polite">
        <small>{+selected===+today?'Hoy · ':''}{long(selected)}</small>
        <h2>{headline}</h2>
        {current.digits && <div className="plates">Restringidos
          {current.digits.map(n=><b key={n} className={n===digit?'match':''}>{n}</b>)}
        </div>}
        <p>{current.digits?rule.hours:current.note}
          {current.source && <> · <a href={current.source}>Ver anuncio</a></>}
          {current.unknown && <> · <a href={rule.source}>Consultar fuente</a></>}
        </p>
      </div></section>
      <section className="panel picker">
        <div className="row"><strong>Último dígito de tu placa</strong>
          {digit!==null && <button className="clear" onClick={()=>pick(null)}>Ver todas</button>}
        </div>
        <div className="digits">{Array.from({length:10},(_,n)=>
          <button key={n} aria-label={'Placa terminada en '+n} aria-pressed={digit===n}
            onClick={()=>pick(digit===n?null:n)}>{n}</button>)}</div>
        <p>{digit===null?'Elige un número para ver qué días te aplica.':'Placa terminada en '+digit+' · Guardado en este navegador.'}</p>
      </section>
      {city==='Bogotá' && <p>En los retornos de festivos pueden aplicar otras medidas en las entradas a Bogotá. <a href="https://www.movilidadbogota.gov.co/pico-y-placa">Pico y placa regional</a></p>}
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
        <p>Selecciona el último número de la placa y toca una fecha. El horario habitual es de {rule.hours.replace(' – ',' a ')} (hora de Colombia). Verifica las excepciones antes de salir.</p>
        <p>Calendario hasta el {fmt(new Date(rule.end),{dateStyle:'long'})} · <a href={rule.source}>Fuente oficial de {city}</a></p>
        Festivos de <a href="https://calendarioconfestivos.co/api/">Calendario con Festivos</a> (CC BY 4.0) con cálculo local de respaldo.
      </footer>
    </>}
  </main></>;
}
createRoot(document.getElementById('root')).render(<App/>);
