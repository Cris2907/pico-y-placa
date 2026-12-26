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
  const centers = [['Medellín',6.244,-75.581],['Bogotá',4.711,-74.072]];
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
