import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {key,date,add,fmt,monthDay,localToday,holidays,restriction,detectCity} from './calendar';
import {draw} from './route';
import './style.css';

const cities=['Medellín','Bogotá'];
const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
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
  const [city,setCity]=useState(storedCity),[locationText,setLocationText]=useState('Choose your city'),
    [rules,setRules]=useState(null),[failed,setFailed]=useState(false),
    [selected,setSelected]=useState(localToday),[today,setToday]=useState(localToday);
  const manual=useRef(false);
  function choose(name){manual.current=true;setCity(name);try{localStorage.setItem('pico-city',name)}catch{}}
  useEffect(()=>{
    if(storedCity()||!navigator.geolocation)return;
    setLocationText('Detecting your city…');
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(manual.current)return;
      const match=detectCity(coords);if(match)choose(match);else setLocationText('Choose your city');
    },()=>setLocationText('Choose your city'),{timeout:7000,maximumAge:300000});
  },[]);
  useEffect(()=>{fetch(import.meta.env.BASE_URL+'rotations.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setRules).catch(()=>setFailed(true))},[]);
  useEffect(()=>{const id=setInterval(()=>{const next=localToday();if(+today!==+next){setSelected(prev=>+prev===+today?next:prev);setToday(next)}},30000);return ()=>clearInterval(id)},[today]);
  const y=selected.getUTCFullYear(),m=selected.getUTCMonth()+1;
  const monday=add(selected,-((selected.getUTCDay()+6)%7)),week=days.map((_,i)=>add(monday,i));
  const holiday=useHolidays([...new Set([y,...week.map(d=>d.getUTCFullYear())])].sort().join(','));
  const rule=rules?.[city],current=rule&&restriction(rule,selected,holiday(selected));
  return <><header><div className="wrap bar"><strong><i className="brand">≋</i> Vía Colombia</strong><select aria-label="City" value={city} onChange={e=>choose(e.target.value)}><option value="" disabled>Choose city</option>{cities.map(c=><option key={c}>{c}</option>)}</select></div></header>
  <main className="wrap"><div className="intro"><div><small>MOBILITY CALENDAR</small><h1>Pico y Placa{city && ` en ${city}`}</h1></div><span className="vehicle">Private cars</span></div>
  {!city?<section className="month"><h2>{locationText}</h2><p>Select a city to see its calendar.</p><nav className="choices">{cities.map(c=><button key={c} onClick={()=>choose(c)}>{c}</button>)}</nav></section>:
  !current?<p>{failed?'Schedule unavailable. Reload to retry.':'Loading schedule…'}</p>:
  <><section className="hero"><RouteMap/><div className="content"><small>{city.toUpperCase()} / {+today===+selected?'TODAY · ':''}{fmt(selected,{weekday:'long',month:'short',day:'numeric'})}</small><h2>{current.label}</h2><div id="plates">{current.digits?.map(n=><span className="plate" key={n}>{n}</span>)}</div><p>{current.note}{current.source && <> · <a style={{color:'inherit'}} href={current.source}>View notice</a></>}</p></div></section>
  {city==='Bogotá'&&<p className="regional">Citywide private-car rules. Holiday return traffic can have separate restrictions on entry corridors. <a href="https://www.movilidadbogota.gov.co/pico-y-placa">Regional rules</a></p>}
  <div className="sectionhead"><div><small>WEEKLY OVERVIEW</small><h2>{monthDay(monday)} – {monthDay(week[6])}</h2></div><nav><button aria-label="Previous week" onClick={()=>setSelected(add(selected,-7))}>‹</button><button id="now" onClick={()=>setSelected(localToday())}>Today</button><button aria-label="Next week" onClick={()=>setSelected(add(selected,7))}>›</button></nav></div>
  <div id="week">{week.map((d,i)=>{const s=restriction(rule,d,holiday(d));return <button key={key(d)} className={'day '+(+selected===+d?'selected':'')} aria-pressed={+selected===+d} onClick={()=>setSelected(d)}><b>{days[i]}</b><time>{monthDay(d)}</time>{s.digits?<strong>{s.digits.join(' · ')}</strong>:<em>{holiday(d)?'✦ Holiday':s.label}</em>}</button>})}</div>
  <section className="month"><div className="sectionhead"><div><small>MONTHLY CALENDAR</small><h2>{fmt(selected,{month:'long',year:'numeric'})}</h2></div><nav><button aria-label="Previous month" onClick={()=>setSelected(date(y,m-1,1))}>‹</button><button aria-label="Next month" onClick={()=>setSelected(date(y,m+1,1))}>›</button></nav></div>
  <div className="grid">{days.map(n=><label key={n}>{n}</label>)}{Array.from({length:(date(y,m,1).getUTCDay()+6)%7},(_,i)=><span key={'blank'+i}/>)}{Array.from({length:date(y,m+1,0).getUTCDate()},(_,i)=>{const d=date(y,m,i+1),h=holiday(d);return <button key={i} className={'cell '+(h?'holiday ':'')+(+d===+selected?'selected':'')} aria-label={[monthDay(d),h].filter(Boolean).join(', ')} onClick={()=>setSelected(d)}>{i+1}{h&&<span>✦ {h}</span>}</button>})}</div><p className="legend">✦ Colombian public holiday</p></section>
  <footer>Rotation verified {rule.verified} · <a href={rule.source}>{city} official schedule</a><br/>Holiday data from <a href="https://calendarioconfestivos.co/api/">Calendario con Festivos</a> (CC BY 4.0), with local calculation when unavailable.</footer></>}</main></>;
}
createRoot(document.getElementById('root')).render(<App/>);
