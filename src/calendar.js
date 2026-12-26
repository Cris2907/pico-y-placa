const key=d=>d.toISOString().slice(0,10), date=(y,m,d)=>new Date(Date.UTC(y,m-1,d)), add=(d,n)=>date(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()+n);
const fmt=(d,opts)=>d.toLocaleDateString('es-CO',{...opts,timeZone:'UTC'}), monthDay=d=>fmt(d,{month:'short',day:'numeric'});
function localToday(){return new Date(new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota'}).format(new Date())+'T00:00:00Z')}
function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,h=(19*a+b-Math.floor(b/4)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30,l=(32+2*(b%4)+2*Math.floor(c/4)-h-c%4)%7,k=h+l-7*Math.floor((a+11*h+22*l)/451)+114;return date(y,Math.floor(k/31),k%31+1)}
function holidays(y){const map={},put=(d,name)=>map[key(d)]=[map[key(d)],name].filter(Boolean).join(' / '),mon=d=>add(d,(8-d.getUTCDay())%7);
for(const [m,d,n,shift] of [[1,1,'Año Nuevo'],[1,6,'Reyes Magos',1],[3,19,'San José',1],[5,1,'Día del Trabajo'],[6,29,'San Pedro y San Pablo',1],[7,20,'Independencia de Colombia'],[8,7,'Batalla de Boyacá'],[8,15,'Asunción de la Virgen',1],[10,12,'Diversidad Étnica y Cultural',1],[11,1,'Todos los Santos',1],[11,11,'Independencia de Cartagena',1],[12,8,'Inmaculada Concepción'],[12,25,'Navidad']])put(shift?mon(date(y,m,d)):date(y,m,d),n);
if(y>=2026)put(mon(date(y,7,9)),'Virgen de Chiquinquirá');
for(const [offset,n] of [[-3,'Jueves Santo'],[-2,'Viernes Santo'],[43,'Ascensión del Señor'],[64,'Corpus Christi'],[71,'Sagrado Corazón']])put(add(easter(y),offset),n);return map}

export {key,date,add,fmt,monthDay,localToday,holidays};
export function restriction(rule, d, holiday) {
  const day = key(d);
  if (day < rule.start || day > rule.end) return {unknown:true,label:'Sin confirmar',note:holiday || 'Consulta la información oficial antes de salir.'};
  if(rule.guideOnly) return {unknown:true,label:'Consulta las normas para motos',note:'La rotación de carros no se usa para motos en esta consulta.'};
  const pause = rule.suspensions?.find(({start,end}) => start <= day && day <= end);
  if (pause) return {
    label: 'Sin pico y placa',
    note: 'Medida suspendida hasta el ' + fmt(new Date(pause.end),{dateStyle:'long'}),
    source: pause.source
  };
  if (holiday || [0,6].includes(d.getUTCDay())) return {label:'Sin pico y placa',note:holiday || 'Fin de semana'};
  return {label:'Pico y placa',digits:rule.weekly ? rule.weekly[d.getUTCDay()] : (d.getUTCDate()%2 ? rule.odd : rule.even),note:rule.hours+' · Último dígito de la placa'};
}

export function detectCity({latitude,longitude,accuracy}) {
  const centers = [['Medellín',6.244,-75.581],['Bogotá',4.711,-74.072],['Cali',3.45,-76.5]];
  for (const [name,lat,lon] of centers) {
    const km = 111.2 * Math.hypot(latitude-lat,(longitude-lon)*Math.cos(lat*Math.PI/180));
    if (km+accuracy/1000 < 20) return name;
  }
  return '';
}

export function status(result, digit) {
  if (result.unknown) return 'unknown';
  if (!result.digits) return 'free';
  if (digit === null) return 'general';
  return result.digits.includes(digit) ? 'restricted' : 'free';
}

export function timeWindow(rule,day){
  return rule.hours.split(' – ').map(time=>Date.parse(key(day)+'T'+time+':00-05:00'));
}
export function countdown(rule,day,now){
  const [start,end]=timeWindow(rule,day);
  if(now>=end) return 'Terminó el horario de hoy';
  const minutes=Math.ceil(((now<start?start:end)-now)/60000);
  return (now<start?'Empieza en ':'Termina en ')+Math.floor(minutes/60)+' h '+minutes%60+' min';
}
export function events(rule,digit,today,now,holiday=d=>holidays(d.getUTCFullYear())[key(d)]){
  if(digit===null||rule.guideOnly) return [];
  const list=[];
  for(let i=0;i<31;i++){
    const d=add(today,i);
    if(key(d)>rule.end) break;
    const result=restriction(rule,d,holiday(d));
    if(status(result,digit)!=='restricted') continue;
    const [start,end]=timeWindow(rule,d);
    if(end>now) list.push({day:key(d),start,end,alarm:Date.parse(key(add(d,-1))+'T20:00:00-05:00')});
  }
  return list;
}
const stamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
export function agenda(list,city,kind,digit,now){
  const title='Pico y placa · '+city+' · '+kind+' '+digit;
  const rows=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Via Colombia//Pico y placa//ES'];
  for(const e of list){
    rows.push('BEGIN:VEVENT','UID:'+e.day+'-'+city.normalize('NFD').replace(/[^a-zA-Z]/g,'')+'-'+kind+digit+'@ownbrand.dev',
      'DTSTAMP:'+stamp(now),'DTSTART:'+stamp(e.start),'DTEND:'+stamp(e.end),'SUMMARY:'+title,'TRANSP:TRANSPARENT');
    if(e.alarm>now) rows.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+title,'TRIGGER;VALUE=DATE-TIME:'+stamp(e.alarm),'END:VALARM');
    rows.push('END:VEVENT');
  }
  return rows.concat('END:VCALENDAR','').join('\r\n');
}
export function google(e,city,kind,digit){
  return 'https://calendar.google.com/calendar/render?'+new URLSearchParams({
    action:'TEMPLATE',text:'Pico y placa · '+city+' · '+kind+' '+digit,dates:stamp(e.start)+'/'+stamp(e.end),ctz:'America/Bogota'
  });
}

export function holidayHat(day){
  const month=day.getUTCMonth();
  return month===11 || (month===0 && day.getUTCDate()<=7);
}

export function shiftMonth(day,delta){
  const y=day.getUTCFullYear(),m=day.getUTCMonth()+1+delta;
  return date(y,m,Math.min(day.getUTCDate(),date(y,m+1,0).getUTCDate()));
}
export function validDigit(value){
  return Number.isInteger(value)&&value>=0&&value<=9?value:null;
}
export function favorites(value){
  if(!Array.isArray(value))return [];
  const entries=new Map();
  for(const v of value){
    if(!v||!['Medellín','Bogotá','Cali'].includes(v.city)||!['Moto','Carro'].includes(v.kind)
      ||(v.kind==='Moto'&&v.city!=='Medellín')||validDigit(v.digit)===null)continue;
    const id=v.city+' · '+v.kind+' '+v.digit;
    entries.set(id,{city:v.city,kind:v.kind,digit:v.digit,id});
  }
  return [...entries.values()];
}
export function cityPath(city,kind,day,today){
  const slug=({'Medellín':'medellin','Bogotá':'bogota',Cali:'cali'})[city];
  const query=new URLSearchParams();
  if(kind==='Moto')query.set('tipo','moto');
  if(+day!==+today)query.set('fecha',key(day));
  return slug+'/'+(query.size?'?'+query:'');
}
export function queryDay(value,fallback){
  if(!/^20\d\d-\d\d-\d\d$/.test(value))return fallback;
  const parsed=new Date(value);
  return Number.isFinite(+parsed)&&key(parsed)===value?parsed:fallback;
}
export function validSchedule(data){
  const digits=a=>Array.isArray(a)&&a.length>0&&a.every(n=>validDigit(n)!==null);
  return ['Medellín','Bogotá','Cali'].every(name=>{
    const r=data?.[name];
    return r&&queryDay(r.start,null)&&queryDay(r.end,null)&&r.start<=r.end
      &&typeof r.source==='string'&&r.source.startsWith('https://')
      &&/^([01]\d|2[0-3]):[0-5]\d – ([01]\d|2[0-3]):[0-5]\d$/.test(r.hours)
      &&(!r.regional||Array.isArray(r.regional))
      &&(!r.suspensions||Array.isArray(r.suspensions)&&r.suspensions.every(s=>s&&queryDay(s.start,null)&&queryDay(s.end,null)&&s.source?.startsWith?.('https://')))
      &&(name==='Bogotá'?!r.weekly&&digits(r.odd)&&digits(r.even):Array.isArray(r.weekly)&&r.weekly.length===7&&r.weekly.slice(1,6).every(digits));
  });
}
