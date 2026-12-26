import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {timeWindow,shiftMonth,validDigit,favorites,cityPath,queryDay,validSchedule,holidayHat,key,date,add,fmt,monthDay,localToday,holidays,restriction,status,detectCity,events,agenda,google,countdown} from './calendar';
import {draw} from './route';
import './style.css';

const cities=['Medellín','Bogotá','Cali'];
const base=import.meta.env.BASE_URL;
const path=location.pathname.slice(base.length).replace(/index\.html$/,'');
const initial=({'medellin/':'Medellín','medellin/manana/':'Medellín','bogota/':'Bogotá','cali/':'Cali','motos/':'Medellín'})[path];
const params=new URLSearchParams(location.search);
const tomorrowPage=path==='medellin/manana/';
function read(k,fallback){try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
if('serviceWorker' in navigator) navigator.serviceWorker.register(base+'sw.js').catch(()=>{});
function Brand(){
  const [day,setDay]=useState(localToday);
  useEffect(()=>{
    function refresh(){
      const next=localToday();
      setDay(old=>+old===+next?old:next);
    }
    const id=setInterval(refresh,30000);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{clearInterval(id);document.removeEventListener('visibilitychange',refresh)};
  },[]);
  return <a className="brand" href={base} aria-label="Vía Colombia · Ownbrand · Inicio">
    <svg width="48" height="58" viewBox="0 0 48 58" fill="none" aria-hidden="true">
      <rect x="4" y="14" width="40" height="40" rx="12" fill="#362451"/>
      <g transform="translate(2 12) scale(.022916667)">
        <path d="M791.151 1228.45C743.415 1228.45 705.624 1217.96 677.778 1196.99C650.293 1176.01 630.584 1144.37 618.65 1102.06C607.077 1059.75 601.291 1006.77 601.291 943.119V522.171C601.291 467.202 606.715 419.465 617.565 378.962C628.414 338.458 647.762 306.996 675.608 284.574C703.454 262.152 742.873 250.942 793.864 250.942C832.197 250.942 898.377 258.536 922.606 271.555C946.836 284.212 965.461 302.475 978.48 326.343C991.86 349.85 1001.08 378.239 1006.15 411.509C1011.21 444.78 1013.74 482.029 1013.74 523.256V944.204C1013.74 1007.85 1007.95 1060.83 996.381 1103.14C985.17 1145.46 965.822 1177.1 938.338 1198.07C911.215 1219.05 838.888 1228.45 791.151 1228.45ZM791.151 1131.89C811.765 1131.89 827.496 1126.11 838.345 1114.54C849.194 1102.6 856.608 1082.89 860.586 1055.41C864.564 1027.92 866.553 990.855 866.553 944.204V515.661C866.553 458.522 862.033 416.211 852.992 388.726C843.951 361.241 824.241 347.499 793.864 347.499C762.401 347.499 741.064 361.241 729.854 388.726C719.004 415.849 713.58 457.98 713.58 515.119V944.204C713.58 991.217 715.569 1028.47 719.547 1055.95C723.525 1083.07 731.119 1102.6 742.33 1114.54C753.541 1126.11 769.815 1131.89 791.151 1131.89Z" fill="#d6fa9e"/>
<path d="M891.088 1669.06V714.331H1082.28C1136.39 714.331 1190.44 721.564 1220.11 736.03C1249.77 750.495 1270.61 773.459 1282.63 804.922C1294.66 836.385 1300.87 877.792 1301.27 929.145V949.758C1301.27 1002.92 1295.66 1046.32 1284.44 1079.95C1273.62 1113.22 1252.57 1137.27 1221.31 1152.1C1246.56 1161.14 1266.2 1176.87 1280.23 1199.29C1294.26 1221.71 1304.08 1248.65 1309.69 1280.12C1315.7 1311.58 1318.71 1345.39 1318.71 1381.56V1401.63C1317.91 1463.83 1310.89 1514.64 1297.67 1554.06C1284.84 1593.48 1263.39 1622.59 1233.33 1641.39C1203.27 1659.84 1150.02 1669.06 1097.92 1669.06H891.088ZM1015.55 1578.47H1091.9C1115.55 1578.47 1145.95 1573.22 1158.78 1562.74C1171.61 1552.25 1180.62 1533.99 1185.83 1507.95C1191.05 1481.55 1193.65 1445.02 1193.65 1398.37V1365.28C1193.65 1306.33 1188.44 1264.02 1178.02 1238.35C1167.6 1212.31 1132.99 1199.29 1098.52 1199.29H1015.55V1578.47ZM1015.55 1113.04H1085.89C1102.73 1113.04 1116.35 1111.41 1126.77 1108.16C1137.2 1104.54 1157.38 1097.49 1162.99 1087C1169 1076.51 1173.01 1060.96 1175.01 1040.35C1177.02 1019.74 1178.02 992.07 1178.02 957.353V930.772C1178.02 894.608 1175.01 867.666 1169 849.946C1162.99 832.226 1141.2 820.472 1127.98 814.686C1115.15 808.9 1098.12 806.007 1076.87 806.007H1015.55V1113.04Z" fill="#d6fa9e"/>
      </g>
      {holidayHat(day)&&<g className="santa" transform="rotate(-13 17 17)">
        <path d="M6 17Q7 4 15 3Q21 2 29 14L28 17Z" fill="#de3345"/>
        <path d="M6 17Q7 4 15 3Q12 5 13 12L26 15Z" fill="#af2036"/>
        <path d="M15 3Q11 3 3 11L6 13L14 9Z" fill="#e9434d"/>
        <g fill="#fffaf2" stroke="#ceb8b5" strokeWidth=".7">
          <circle cx="4" cy="11.5" r="3.5"/>
          <path d="M8 14Q18 11 28 13Q32 14 30 19Q29 20 27 19Q18 17 9 20Q5 21 5 17Q5 15 8 14Z"/>
        </g>
      </g>}
    </svg>
    Vía Colombia
  </a>;
}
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
  return <details><summary>Recordatorios · {plan.length} {plan.length===1?'fecha':'fechas'}</summary>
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
  const loaded=useRef(new Set());
  useEffect(()=>{
    const controller=new AbortController();
    for(const year of years.split(',')){
      if(loaded.current.has(year)||+year<1984 || +year>2035) continue;
      fetch('https://calendarioconfestivos.co/api/festivos/'+year+'.json',{signal:controller.signal})
        .then(async r=>{if(!r.ok)throw Error();return r.json()})
        .then(data=>{
          if(data.pais!=='CO'||data.anio!=year||!Array.isArray(data.festivos))return;
          const names={};
          for(const {fecha,nombre} of data.festivos){
            if(typeof nombre!=='string'||!fecha?.startsWith(year+'-'))return;
            names[fecha]=[names[fecha],nombre].filter(Boolean).join(' / ');
          }
          if(controller.signal.aborted)return;
          loaded.current.add(year);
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
    [selected,setSelected]=useState(()=>queryDay(params.get('fecha'),add(localToday(),tomorrowPage?1:0))),[today,setToday]=useState(localToday);
  useEffect(()=>{
    const url=new URL(location.href);
    if(+selected===+add(today,tomorrowPage?1:0))url.searchParams.delete('fecha');
    else url.searchParams.set('fecha',key(selected));
    if(url.href!==location.href)history.replaceState(null,'',url);
  },[selected,today]);
  const manual=useRef(false);
  function visit(name,type=kind,day=selected){
    manual.current=true;
    try{localStorage.setItem('pico-city',name)}catch{}
    location.assign(base+cityPath(name,type,day,localToday()));
  }
  function switchKind(type){
    const url=new URL(location.href);
    url.searchParams.set('tipo',type==='Moto'?'moto':'carro');
    history.replaceState(null,'',url);
    setKind(type);
  }
  function choose(name){manual.current=true;setCity(name);try{localStorage.setItem('pico-city',name)}catch{}}
  useEffect(()=>{
    if(initial||storedCity()||!navigator.geolocation)return;
    setLocationText('Buscando tu ciudad…');
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(manual.current)return;
      const match=detectCity(coords);if(match)choose(match);else setLocationText('Elige tu ciudad');
    },()=>setLocationText('Elige tu ciudad'),{timeout:7000,maximumAge:300000});
  },[]);
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),10000);
    let mounted=true;
    setFailed(false);
    fetch(base+'rotations.json',{cache:'no-cache',signal:controller.signal})
      .then(r=>{if(!r.ok)throw Error();return r.json()})
      .then(data=>{if(!validSchedule(data))throw Error();if(mounted)setRules(data)})
      .catch(()=>{if(mounted)setFailed(true)})
      .finally(()=>clearTimeout(timeout));
    return ()=>{mounted=false;clearTimeout(timeout);controller.abort()};
  },[attempt]);
  useEffect(()=>{const id=setInterval(()=>{const next=localToday();if(+today!==+next){setNow(Date.now());setSelected(prev=>tomorrowPage&&+prev===+add(today,1)?add(next,1):+prev===+today?next:prev);setToday(next)}},30000);return ()=>clearInterval(id)},[today]);
  const y=selected.getUTCFullYear(),m=selected.getUTCMonth()+1;
  const monday=add(selected,-((selected.getUTCDay()+6)%7)),week=days.map((_,i)=>add(monday,i));
  const holiday=useHolidays([...new Set([y,today.getUTCFullYear(),add(today,31).getUTCFullYear(),...week.map(d=>d.getUTCFullYear())])].sort().join(','));
  const [kind,setKind]=useState(params.has('tipo')?(params.get('tipo')==='moto'?'Moto':'Carro'):path==='motos/'?'Moto':'Carro');
  const [vehicles,setVehicles]=useState(()=>favorites(read('via-vehicles',[])));
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),15000);return()=>clearInterval(timer)},[]);
  const basic=rules?.[city];
  const rule=basic&&kind==='Moto'&&city!=='Medellín'?{...basic,guideOnly:true}:basic;
  const current=rule&&restriction(rule,selected,holiday(selected));
  const [numbers,setNumbers]=useState(()=>({Carro:validDigit(read('pico-digit',null)),Moto:validDigit(read('via-moto',null))}));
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
  const plan=rule?events(rule,digit,today,now,holiday):[];
  const state=current && status(current,digit);
  const finished=state==='restricted'&&+selected===+today&&now>=timeWindow(rule,today)[1];
  const headline=finished?'Restricción finalizada':state==='restricted'?'Tu placa tiene restricción':
    state==='free' && current.digits?'Sin restricción para tu placa':current?.label;
  const long=d=>fmt(d,{dateStyle:'full'});
  function dayButton(d,weekly=false){
    const h=holiday(d),info=restriction(rule,d,h),type=status(info,digit);
    const summary=regional(d)?'Regional':type==='unknown'?'Sin confirmar':type==='restricted'?'Restricción':
      type==='free'?'Libre':info.digits.join(' · ');
    return <button key={key(d)} className={regional(d)?'regionalDay':type} aria-pressed={+selected===+d}
      aria-label={[long(d),summary,h].filter(Boolean).join(', ')}
      aria-current={+today===+d?'date':undefined} onClick={()=>setSelected(d)}>
      {weekly && <small>{days[(d.getUTCDay()+6)%7]}</small>}
      <b>{d.getUTCDate()}{h && <sup>✦</sup>}</b>
      {weekly ? <span>{summary}</span> : <i/>}
    </button>;
  }
  return <><header><div className="wrap bar">
    <Brand/>
    <select aria-label="Ciudad" value={city} onChange={e=>visit(e.target.value)}>
      <option value="" disabled>Ciudad</option>
      {cities.map(c=><option key={c}>{c}</option>)}
    </select>
  </div></header>
  <Tools/><main className="wrap">
    <div className="intro"><h1>Pico y placa{kind==='Moto'?' para motos':''}{tomorrowPage&&+selected===+tomorrow?' mañana':''}{city && ' en '+city}</h1>
      <nav>{['Carro','Moto'].map(type=><button key={type} aria-pressed={kind===type} onClick={()=>switchKind(type)}>{type}</button>)}</nav>
    </div>
    {vehicles.length>0&&<div className="saved">{vehicles.map(v=><button key={v.id} aria-pressed={active===v.id} onClick={()=>{pick(v.digit,v.kind);if(v.city!==city)visit(v.city,v.kind,localToday());else{switchKind(v.kind);setSelected(localToday())}}}>{v.id}</button>)}</div>}
    {!city?<section className="panel"><h2>{locationText}</h2>
      <p>Consulta los días de restricción según tu placa.</p>
      <nav>{cities.map(c=><button key={c} onClick={()=>visit(c)}>{c}</button>)}</nav>
    </section>:!current?<p role="status">{failed?<>No se pudo verificar el calendario. <button onClick={()=>retry(n=>n+1)}>Reintentar</button></>:'Cargando calendario…'}</p>:
    rule.guideOnly?<section className="panel" role="status">
      <h2>Consulta para motos en {city}</h2>
      <p>La tabla de carros particulares no permite determinar si puedes circular en moto. Confirma las medidas por zona y horario.</p>
      <a href={rule.source}>Movilidad en {city}</a> · <a href={base+'motos/'}>Guía de motos</a>
    </section>:
    <>
      <section className="hero"><RouteMap/><div className="content" aria-live="polite">
        <small>{+selected===+today?'Hoy · ':''}{long(selected)}</small>
        <h2>{regional(selected)?'Revisa el ingreso regional':headline}</h2>
        {state==='restricted'&&+selected===+today&&!finished&&<strong>{countdown(rule,today,now)}</strong>}
        {regional(selected)&&<p>Entrada por corredores regulados · pares de 12 a 16 h, impares de 16 a 20 h. <a href={rule.source}>Ver medida</a></p>}
        {current.digits && <div className="plates">Restringidos
          {current.digits.map(n=><b key={n} className={n===digit?'match':''}>{n}</b>)}
        </div>}
        <p>{current.digits?rule.hours:regional(selected)&&current.unknown?'Medida urbana sin confirmar':current.note}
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
          <nav><button aria-label="Semana anterior" onClick={()=>setSelected(prev=>add(prev,-7))}>‹</button>
          <button onClick={()=>setSelected(localToday())}>Hoy</button>
          <button aria-label="Semana siguiente" onClick={()=>setSelected(prev=>add(prev,7))}>›</button></nav>
        </div>
        <div className="week">{week.map(d=>dayButton(d,true))}</div>
      </section>
      <section className="panel">
        <div className="row"><h2>{fmt(selected,{month:'long',year:'numeric'})}</h2>
          <nav>{[-1,1].map(n=><button key={n} aria-label={n<0?'Mes anterior':'Mes siguiente'}
            onClick={()=>setSelected(prev=>shiftMonth(prev,n))}>{n<0?'‹':'›'}</button>)}</nav>
        </div>
        <p className="selection" role="status">{monthDay(selected)} · {regional(selected)?'Ingreso regional':headline}{current.digits?' · '+current.digits.join(' · '):''}</p>
        <div className="month">{days.map(n=><small key={n}>{n}</small>)}
          {Array.from({length:(date(y,m,1).getUTCDay()+6)%7},(_,i)=><span key={'blank'+i}/>)}
          {Array.from({length:date(y,m+1,0).getUTCDate()},(_,i)=>dayButton(date(y,m,i+1)))}
        </div>
        <div className="legend"><span className="restricted"><i/>{digit===null?'Con restricción':'Te aplica'}</span>
          {kind==='Carro'&&rule.regional&&<span className="regionalDay"><i/>Ingreso regional</span>}<span className="free"><i/>Libre</span><span className="unknown"><i/>Sin confirmar</span><span>✦ Festivo</span></div>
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
createRoot(document.getElementById('root')).render(path==='barranquilla/'?<><header><div className="wrap bar"><Brand/></div></header><Tools/><h1 className="wrap">Movilidad en Barranquilla</h1></>:<App/>);
