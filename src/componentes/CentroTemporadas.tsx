import { idLiga, importarGoleadores, importarPartidos, importarClasificacion, importarEstadisticasLiga, diagnosticoApi } from "../services/apiSportService";
import { useEffect, useMemo, useState } from "react";
import { useTemporadas } from "../hooks/useTemporadas";
import type { Competicion, Equipo, NuevaCompeticion, RegistroEstadisticaTemporada } from "../types/Competicion";
import { CentroDatos, type PestanaCentro } from "./CompeticionCentro";

interface Props {
  competicion: Competicion;
  equipos: Equipo[];
  pestanaInicial?: PestanaCentro;
  onGuardarCompeticion: (id: Competicion["id"], datos: NuevaCompeticion) => Promise<void>;
}
export function CentroTemporadas(props: Props) {
  const gestion = useTemporadas(props.competicion.id);
  const [id, setId] = useState("");
  const [posicion,setPosicion]=useState<import("../types/Competicion").PosicionJugador>("Delantero");
  const [equipoId, setEquipoId] = useState("");
  const [jugador, setJugador] = useState("");
  const [goles, setGoles] = useState(0);
  const [extras,setExtras]=useState({partidos:0,asistencias:0,minutos:0,golesEncajados:0,tarjetasAmarillas:0,tarjetasRojas:0});
  useEffect(()=>{ if(!gestion.cargando) setId(String((gestion.temporadas.find(t=>t.activa) ?? gestion.temporadas[0])?.id ?? "")); },[gestion.cargando]);
  const [mensaje, setMensaje] = useState("");
  const [guardando, setGuardando] = useState(false);
  const temporada = gestion.temporadas.find(t => String(t.id) === id);
  const equipos = useMemo(() => {
    const ids = new Set(gestion.participantes.filter(p => String(p.temporadaId) === id).map(p => String(p.equipoId)));
    return props.equipos.filter(e => ids.has(String(e.id)));
  }, [gestion.participantes, id, props.equipos]);
  const historicos = useMemo(() => equipos.map(e => ({ ...e, jugadores: (temporada?.estadisticasJugadores ?? []).filter(r => String(r.equipoId) === String(e.id)).map(r => r.jugador) })), [equipos, temporada?.estadisticasJugadores]);
  const competicionTemporal = useMemo(() => ({ ...props.competicion, numeroEquipos: equipos.length, equiposParticipantes: equipos.map(e => e.nombre), clasificacionImportada: temporada?.clasificacionImportada, calendario: temporada?.calendario ?? [], eliminatorias: temporada?.eliminatorias ?? [] }), [props.competicion, equipos, temporada]);
  async function copiarEstadisticas() {
    if (!temporada || !window.confirm("¿Copiar las estadísticas etiquetadas con esta temporada? Se sustituirá la copia anterior.")) return;
    setGuardando(true); setMensaje("");
    try {
      const datos: RegistroEstadisticaTemporada[] = equipos.flatMap(e => (e.jugadores ?? []).filter(j => j.estadisticas?.temporada === temporada.nombre).map(j => ({ equipoId: e.id, jugador: j })));
      if (!datos.length) { setMensaje("No hay estadísticas con el nombre exacto de esta temporada."); return; }
      await gestion.actualizarTemporada(temporada.id, { estadisticasJugadores: datos });
      setMensaje(`Estadísticas copiadas: ${datos.length} jugadores.`);
    } catch (e) { setMensaje(e instanceof Error ? e.message : "Error al guardar"); }
    finally { setGuardando(false); }
  }
  async function guardarGoleadores(api: boolean, completas = false) {
    if (!temporada) return;
    setGuardando(true); setMensaje("");
    try {
      const registros = [...(temporada.estadisticasJugadores ?? [])];
      const nuevos: RegistroEstadisticaTemporada[] = [];
      if (api) {
        if(!window.confirm("La importación actualizará las estadísticas coincidentes. ¿Continuar?")) return;
        const liga = idLiga(props.competicion);
        if (!liga) throw new Error("Falta el identificador de la competición en API-Sports.");
        const filas = await (completas ? importarEstadisticasLiga(liga, temporada.anioInicio) : importarGoleadores(liga, temporada.anioInicio));
        for (const f of filas) {
          const e = equipos.find(e => String(e.proveedorId) === String(f.equipoApiId)) ?? equipos.find(e => e.nombre.toLowerCase() === f.equipo.toLowerCase());
          if (e) nuevos.push({equipoId:e.id,jugador:{...f.jugador,estadisticas:{...f.jugador.estadisticas,temporada:temporada.nombre}}});
        }
        if (!nuevos.length) throw new Error("No hay goleadores disponibles que coincidan con los participantes de esta temporada.");
        setMensaje(`Importados ${nuevos.length} de ${filas.length} registros de la API.`);
      } else {
        const e = equipos.find(e => String(e.id) === equipoId);
        if (!e || !jugador.trim() || !Number.isInteger(goles) || goles < 0) throw new Error("Selecciona equipo e introduce nombre y goles válidos.");
        const existente = registros.find(r => String(r.equipoId) === equipoId && r.jugador.nombre.toLowerCase() === jugador.trim().toLowerCase())?.jugador ?? e.jugadores?.find(j => j.nombre.toLowerCase() === jugador.trim().toLowerCase());
        nuevos.push({equipoId:e.id,jugador:{...existente,id:existente?.id ?? crypto.randomUUID(),nombre:jugador.trim(),posicion:existente?.posicion ?? posicion,estadisticas:{...(existente?.estadisticas?.temporada === temporada.nombre ? existente.estadisticas : {}),temporada:temporada.nombre,goles,...extras}}});
      }
      for (const n of nuevos) {
        const i = registros.findIndex(r => String(r.equipoId) === String(n.equipoId) && (String(r.jugador.id) === String(n.jugador.id) || r.jugador.nombre.toLowerCase() === n.jugador.nombre.toLowerCase()));
        if (i < 0) registros.push(n); else registros[i] = {...registros[i],jugador:{...registros[i].jugador,...n.jugador,estadisticas:{...registros[i].jugador.estadisticas,...n.jugador.estadisticas}}};
      }
      await gestion.actualizarTemporada(temporada.id,{estadisticasJugadores:registros});
      if (!api) {setMensaje("Goleador guardado.");setJugador("");setGoles(0);}
    } catch(e) {setMensaje(e instanceof Error ? e.message : "Error al guardar goleadores");}
    finally {setGuardando(false);}
  }
  async function importarDatos(tipo: "partidos"|"clasificacion"|"diagnostico") {
    setGuardando(true);setMensaje("");
    try {
      if(tipo==="diagnostico") { const r=await diagnosticoApi(); const d=r.data as {subscription?:{plan?:string;active?:boolean};requests?:{current?:number;limit_day?:number}};setMensaje(`Plan: ${d.subscription?.plan ?? "desconocido"}; peticiones: ${d.requests?.current ?? "?"}/${d.requests?.limit_day ?? "?"}`);return; }
      if(!temporada) throw new Error("Selecciona una temporada.");
      const liga=idLiga(props.competicion);if(!liga) throw new Error("Falta el identificador API de la competición.");
      if(!window.confirm("¿Sustituir los datos de este apartado por los de la API?")) return;
      if(tipo==="partidos") {const calendario=await importarPartidos(liga,temporada.anioInicio);if(!calendario.length) throw new Error("No hay partidos disponibles.");await gestion.actualizarTemporada(temporada.id,{calendario,clasificacionImportada:[]});setMensaje(`${calendario.length} partidos importados.`);}
      else {const clasificacionImportada=await importarClasificacion(liga,temporada.anioInicio);if(!clasificacionImportada.length) throw new Error("No hay clasificación disponible.");await gestion.actualizarTemporada(temporada.id,{clasificacionImportada});setMensaje(`${clasificacionImportada.length} filas importadas.`);}
    } catch(e){setMensaje(e instanceof Error?e.message:"Error de importación");} finally{setGuardando(false);}
  }
  if (gestion.cargando) return <p>Cargando temporadas...</p>;
  if (gestion.error) return <div><p>{gestion.error}</p><button onClick={() => void gestion.cargar()}>Reintentar</button></div>;
  return <div className="space-y-4">
    <label className="block">Temporada <select className="border rounded p-2" disabled={guardando} value={id} onChange={e => { setId(e.target.value); setMensaje(""); }}><option value="">Datos originales</option>{gestion.temporadas.map(t => <option key={String(t.id)} value={String(t.id)}>{t.nombre}</option>)}</select></label>
    {!temporada ? <CentroDatos key="original" {...props}/> : <>
      <div className="flex flex-wrap gap-2">{([ ["partidos","Importar calendario y resultados"],["clasificacion","Importar clasificación"],["diagnostico","Diagnóstico API"]] as const).map(([tipo,texto])=><button key={tipo} className="border rounded p-2" disabled={guardando} onClick={()=>void importarDatos(tipo)}>{texto}</button>)}<button className="border rounded p-2" disabled={guardando} onClick={()=>void guardarGoleadores(true,true)}>Importar estadísticas completas</button></div><button className="border rounded p-2" disabled={guardando} onClick={() => void copiarEstadisticas()}>Copiar estadísticas de jugadores de esta temporada</button>
      <form className="flex flex-wrap gap-2 border rounded p-3" onSubmit={e => {e.preventDefault();void guardarGoleadores(false);}}>
        <select required value={equipoId} onChange={e => setEquipoId(e.target.value)}><option value="">Equipo</option>{equipos.map(e => <option key={String(e.id)} value={String(e.id)}>{e.nombre}</option>)}</select>
        <select value={posicion} onChange={e=>setPosicion(e.target.value as typeof posicion)}>{(["Portero","Defensa","Centrocampista","Delantero"] as const).map(p=><option key={p}>{p}</option>)}</select><input required placeholder="Nombre del jugador" value={jugador} onChange={e => setJugador(e.target.value)}/><label>Goles <input type="number" min="0" value={goles} onChange={e => setGoles(Number(e.target.value))}/></label>
        {Object.entries(extras).map(([k,v])=><label key={k}>{k}<input className="border rounded w-20" type="number" min="0" step="1" value={v} onChange={e=>setExtras(prev=>({...prev,[k]:Math.max(0,Math.floor(Number(e.target.value)||0))}))}/></label>)}<button disabled={guardando} type="submit" className="border rounded p-2">Guardar estadísticas del jugador</button><button disabled={guardando} type="button" className="border rounded p-2" onClick={() => void guardarGoleadores(true)}>Importar goleadores API</button>
      </form>
      {mensaje && <p role="status">{mensaje}</p>}
      {equipos.length === 0 ? <p>Añade participantes a esta temporada desde la ficha de competición.</p> : <CentroDatos key={id} competicion={competicionTemporal} equipos={historicos} pestanaInicial={props.pestanaInicial} onGuardarCompeticion={async (_, datos) => { await gestion.actualizarTemporada(temporada.id, { calendario: datos.calendario, eliminatorias: datos.eliminatorias, clasificacionImportada: [] }); }}/>}
    </>}
  </div>;
}
