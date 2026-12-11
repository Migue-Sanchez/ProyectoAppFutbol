import { useState } from "react";
const dominios: Record<string,string> = { FIFA:"fifa.com", UEFA:"uefa.com", CONMEBOL:"conmebol.com", CONCACAF:"concacaf.com", AFC:"the-afc.com", CAF:"cafonline.com", OFC:"oceaniafootball.com" };
const logos: Record<string,string> = Object.fromEntries(Object.entries(dominios).map(([k,v])=>[k,`https://www.google.com/s2/favicons?domain=${v}&sz=128`]));
const simbolos:Record<string,string>={Europa:"🌍",Sudamerica:"🌎",Norteamerica:"🌎",Centroamerica:"🌎",Asia:"🌏",Africa:"🌍",Oceania:"🌏",Mundial:"🌐",Clubes:"🏟️",Selecciones:"🏆"};
export function TarjetaRegion({nombre,onClick}:{nombre:string;onClick:()=>void}) {
 const [fallo,setFallo]=useState(false);
 return <button type="button" className="tarjeta-region" onClick={onClick}>
 <span className="tarjeta-region-imagen">{logos[nombre]&&!fallo?<img src={logos[nombre]} alt={`Imagen representativa de ${nombre}`} onError={()=>setFallo(true)}/>:<span aria-hidden="true">{simbolos[nombre]??"⚽"}</span>}</span>
 <strong>{({Sudamerica:"Sudamérica",Norteamerica:"Norteamérica",Centroamerica:"Centroamérica",Africa:"África",Oceania:"Oceanía"} as Record<string,string>)[nombre]??nombre}</strong><span className="tarjeta-region-sub">Ver competiciones →</span></button>;
}
