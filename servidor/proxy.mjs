import { createServer } from 'node:http';
const key = process.env.APISPORTS_KEY;
const permitidas = new Set(['/leagues','/teams','/players','/players/topscorers','/status','/players/squads','/fixtures','/standings','/teams/statistics','/players/topassists','/players/topyellowcards','/players/topredcards']);
const cache = new Map();
const pendientes = new Map();
let dia = '', usadas = 0;
const limite = 100;
createServer(async (req,res) => {
  const responder = (status, data) => { res.writeHead(status, {'Content-Type':'application/json'}); res.end(JSON.stringify(data)); };
  try {
    const url = new URL(req.url, 'http://localhost');
    const ruta = url.pathname.replace(/^\/api\/football/, '');
    if (req.method !== 'GET' || !url.pathname.startsWith('/api/football/') || !permitidas.has(ruta)) return responder(404,{error:'Ruta no permitida'});
    if (!key) return responder(503,{error:'Configura APISPORTS_KEY en el servidor'});
    url.searchParams.sort();
    const id = ruta + url.search;
    const anterior = cache.get(id);
    if (anterior && Date.now()-anterior.fecha < 21600000) return responder(200,anterior.data);
    const hoy = new Date().toISOString().slice(0,10);
    if (hoy !== dia) { dia=hoy; usadas=0; }
    let tarea = pendientes.get(id);
    if (!tarea) {
      if (usadas >= limite) return responder(429,{error:'Límite diario local alcanzado'});
      usadas++;
      tarea = (async () => {
        const r = await fetch('https://v3.football.api-sports.io'+id,{headers:{'x-apisports-key':key},signal:AbortSignal.timeout(15000)});
        const data = await r.json();
        if (ruta === "/status" && data.response) { const {subscription,requests}=data.response; data.response={subscription,requests}; }
        if (r.ok && !Object.keys(data.errors ?? {}).length) { if(cache.size>=500) cache.delete(cache.keys().next().value); cache.set(id,{fecha:Date.now(),data}); }
        return {status:r.status,data};
      })().finally(()=>pendientes.delete(id));
      pendientes.set(id,tarea);
    }
    const resultado = await tarea; responder(resultado.status,resultado.data);
  } catch { responder(502,{error:'No se pudo consultar el proveedor'}); }
}).listen(3001,'127.0.0.1',()=>console.log('Proxy local en puerto 3001'));
