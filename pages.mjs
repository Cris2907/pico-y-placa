import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const base='/pico-y-placa/',home='https://ownbrand.dev'+base;
const rules=JSON.parse(readFileSync('dist/rotations.json'));
const layout=readFileSync('dist/index.html','utf8');
const write=(path,body)=>writeFileSync('dist/'+path,body);
const source=(url,label)=>'<a href="'+url+'">'+label+'</a>';
const med=source(rules.Medellín.source,'Secretaría de Movilidad de Medellín');
const bog=source(rules.Bogotá.source,'Alcaldía de Bogotá');
const cal=source(rules.Cali.source,'EnRuta Cali');
const ba=source('https://www.barranquilla.gov.co/wp-content/uploads/dlm_uploads/2026/10/gaceta-1329-2.pdf#page=10','Gaceta Distrital 1329-2, artículos 3 y 4');
const fine=source('https://bogota.gov.co/mi-ciudad/movilidad/movilidad-en-bogota-tramite-de-la-salida-de-patios-de-manera-virtual','Inmovilización y salida de patios');
const pages=[
['','Inicio','Pico y placa hoy en Colombia','Consulta por fecha y placa en Medellín, Bogotá y Cali. Compara horarios, guarda vehículos y revisa las medidas para motos y los accesos a Barranquilla.',
'¿Qué número debo mirar?','Para carros particulares usa el último dígito. Para motos en Medellín usa el primero. Cada ciudad define su horario y sus excepciones.',
'¿Cómo consulto mañana?','Elige una ciudad y toca Mañana. Los días sin información verificada aparecen como «Sin confirmar». Las medidas regionales se consultan aparte.'],
['medellin/','Medellín','Pico y placa hoy en Medellín','Carros y motos de 5:00 a. m. a 8:00 p. m. en días hábiles. Consulta la suspensión de fin de año y la rotación del segundo semestre de 2026.',
'¿Cómo rotan los números?','Lunes 5 y 8, martes 1 y 4, miércoles 0 y 2, jueves 3 y 6, viernes 7 y 9. La '+source(rules.Medellín.suspensions[0].source,'suspensión anunciada')+' va del 23 de diciembre de 2026 al 11 de enero de 2027 inclusive.',
'¿Qué vías tienen excepción?','Dentro de Medellín, Las Palmas, La Iguaná y el Sistema Vial del Río figuran entre las vías exentas. Revisa los tramos exactos antes de cruzar a otro municipio. '+med+'.'],
['bogota/','Bogotá','Pico y placa hoy en Bogotá','Consulta la placa por día par o impar y revisa el pico y placa regional antes de entrar a Bogotá. Horario urbano habitual de 6:00 a. m. a 9:00 p. m.',
'¿Qué carros tienen restricción?','En días hábiles pares se restringen las terminaciones 1 a 5. En impares, 6, 7, 8, 9 y 0. El 31 de diciembre de 2026 se levanta la medida. Revisa los requisitos de las '+source('https://bogota.gov.co/mi-ciudad/movilidad/matricule-su-carro-en-bogota-medidas-para-equilibrar-la-movilidad','excepciones del Decreto 003 de 2023')+' antes de circular.',
'¿Cuándo aplica el retorno regional?','El 27 de diciembre de 2026 y el 3 y 11 de enero de 2027, en los corredores de ingreso regulados entran placas pares de 12 a 16 h e impares de 16 a 20 h. '+bog+'.'],
['cali/','Cali','Pico y placa hoy en Cali','Consulta la rotación de carros particulares en Cali para el segundo semestre de 2026. Horario de 6:00 a. m. a 7:00 p. m. en días hábiles.',
'¿Qué placas tienen restricción en Cali?','Lunes 9 y 0, martes 1 y 2, miércoles 3 y 4, jueves 5 y 6, viernes 7 y 8. La tabla cubre hasta el 31 de diciembre de 2026.',
'¿Aplica a las motos?','Esta tabla corresponde a carros particulares. No uses el último dígito de una moto para interpretar esta rotación. Consulta las excepciones y las normas vigentes en '+cal+'.'],
['barranquilla/','Barranquilla','Pico y placa en Barranquilla','Guía para distinguir las restricciones por zona y horario de las medidas por placa en Barranquilla. Consulta las reglas de circulación de motos en el Centro.',
'¿Hay una rotación para carros particulares?','No tenemos una rotación distrital por dígito verificada para particulares. Eso no implica que todas las vías estén abiertas. Revisa los avisos de '+source('https://barranquilla.gov.co/','la Alcaldía')+' antes de salir.',
'¿Qué debo revisar si voy en moto?','El decreto publicado en octubre de 2026 contempla restricciones nocturnas de 11 p. m. a 5 a. m. y un perímetro especial en el Centro. Hay excepciones por tramo, horario y acompañante. Consulta la '+ba+'.'],
['medellin/manana/','Medellín mañana','Pico y placa mañana en Medellín','Planea el viaje del día siguiente según la hora colombiana. Comprueba si mañana es festivo, hay una suspensión o le toca a tu carro o moto.',
'¿Cómo preparo mi salida?','Mira la fecha completa en el calendario. Si tu número aparece restringido, el horario habitual va de 5 a 20 h. Los fines de semana y festivos no aplica la rotación ordinaria.',
'¿Puedo recibir un aviso la noche anterior?','Selecciona tu dígito y descarga el calendario de próximos días confirmados. La alarma se programa a las 8 p. m. de la víspera. Verifica los permisos de tu calendario. '+med+'.'],
['motos/','Motos','Pico y placa para motos en Colombia','Consulta la rotación de motos en Medellín y compara las medidas para motociclistas en Bogotá, Cali y Barranquilla.',
'¿Qué dígito cuenta en Medellín?','En una placa ABC12D se usa el 1. Las motos de dos y cuatro tiempos siguen la rotación por el primer número, según la '+med+'.',
'¿La misma regla aplica en todo el país?','No. Las tablas de carros de '+bog+' y '+cal+' no sirven para calcular la restricción de motos. En Barranquilla revisa las zonas y los horarios de la '+ba+'.']
];
const nav='<nav aria-label="Guías">'+pages.map(([path,name])=>source(base+path,name)).join('')+'</nav>';
for(const [path,name,title,desc,q1,a1,q2,a2] of pages){
  const url=home+path;
  const data={'@context':'https://schema.org','@type':'WebPage',name:title,url,description:desc,inLanguage:'es-CO'};
  const guide='<article class="wrap guide">'+nav+'<h2>'+title+'</h2><p>'+desc+'</p>'+
    [[q1,a1],[q2,a2],['¿Qué pasa si incumplo la restricción?','La infracción C14 puede generar multa e inmovilización. Confirma el valor vigente y el procedimiento con la autoridad local. '+fine+'.']].map(([q,a])=>'<details><summary>'+q+'</summary><p>'+a+'</p></details>').join('')+
    '<p>Guía independiente · Revisión del 26 de diciembre de 2026. Consulta la norma vigente antes de viajar.</p></article>';
  mkdirSync('dist/'+path,{recursive:true});
  write(path+'index.html',layout.replace(/<title>[\s\S]*?<\/head>/,
    (layout.match(/<script type="module"[^>]*><\/script>|<link rel="stylesheet"[^>]*>/g)||[]).join('')+'<title>'+title+' | Vía Colombia</title><meta name="description" content="'+desc+'"><link rel="canonical" href="'+url+'"><meta property="og:url" content="'+url+'"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+desc+'"><meta name="theme-color" content="#362451"><link rel="manifest" href="'+base+'manifest.webmanifest"><link rel="apple-touch-icon" href="'+base+'icon-192.png"><script type="application/ld+json">'+JSON.stringify(data)+'</script></head>')
    .replace(/<div id="root">[\s\S]*?<\/div>/,'<div id="root"><h1>'+title+'</h1><noscript>Activa JavaScript para consultar por placa.</noscript></div>'+guide));
}
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(([path])=>'<url><loc>'+home+path+'</loc></url>').join('')+'</urlset>');
// A road and lane markings at both install sizes. No image dependencies.
function num(n){const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b}
function chunk(name,body){
 const data=Buffer.concat([Buffer.from(name),body]);let crc=-1;
 for(const x of data){crc^=x;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 return Buffer.concat([num(body.length),data,num(~crc)]);
}
const icons=[192,512].map(size=>{
 const buf=Buffer.alloc(size*(1+size*3));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const v=y/size,u=Math.abs(x/size-.5);
   const paint=v>.21&&v<.79&&(Math.abs(u-.33*v)<.026||(u<.017&&v%.16<.084));
   buf.writeUIntBE(paint?0xd6fa9e:0x362451,y*(1+size*3)+1+x*3,3);
 }
 const file='icon-'+size+'.png';
 write(file,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([num(size),num(size),Buffer.from([8,2,0,0,0])])),chunk('IDAT',deflateSync(buf)),chunk('IEND',Buffer.alloc(0))]));
 return {src:file,sizes:size+'x'+size,type:'image/png'};
});
write('manifest.webmanifest',JSON.stringify({name:'Pico y placa · Vía Colombia',short_name:'Pico y placa',lang:'es-CO',start_url:base,scope:base,display:'standalone',background_color:'#f6f6f3',theme_color:'#362451',icons}));
const files=[...pages.map(([path])=>base+path),...readdirSync('dist/assets').map(f=>base+'assets/'+f),...['rotations.json','manifest.webmanifest',...icons.map(i=>i.src)].map(f=>base+f)];
const hash=createHash('sha256');
for(const f of files)hash.update(readFileSync('dist/'+f.slice(base.length)+(f.endsWith('/')?'index.html':'')));
write('sw.js','const version="via-pico-'+hash.digest('hex').slice(0,16)+'",files='+JSON.stringify(files)+';\n'+readFileSync('worker.js','utf8'));
