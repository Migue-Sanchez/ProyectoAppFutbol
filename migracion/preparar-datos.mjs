import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
const ruta = process.argv[2] || 'datos/competiciones.json';
const datos = JSON.parse(readFileSync(ruta,'utf8'));
for (const nombre of ['temporadas','temporadaParticipantes']) {
  if (!(nombre in datos)) datos[nombre]=[];
  if (!Array.isArray(datos[nombre])) throw new Error(nombre+' no es un array');
}
const copia = ruta+'.'+Date.now()+'.bak';
copyFileSync(ruta,copia); writeFileSync(ruta,JSON.stringify(datos,null,2)+'\n');
console.log('Datos preparados. Copia: '+copia);
