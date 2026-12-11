import { idLiga, obtenerEquiposDeCompeticionApiSports } from "../services/apiSportService";
import { equiposRepository, temporadaParticipantesRepository } from "../repositories/jsonServer";
import { useState } from "react";
import { useTemporadas } from "../hooks/useTemporadas";
import type { Competicion, Equipo } from "../types/Competicion";
import { esCompeticionDeSelecciones, obtenerCategoriaEquipo, obtenerClubesDeCompeticion } from "../utils/competicionStats";
import { EscudoClub } from "./EscudoClub";

interface Props {
  competicion: Competicion;
  equipos: Equipo[];
  onDatosActualizados?: () => Promise<void>;
  onSeleccionarEquipo?: (equipo: Equipo) => void;
}

export function GestionTemporadas({ competicion, equipos, onSeleccionarEquipo, onDatosActualizados }: Props) {
  const gestion = useTemporadas(competicion.id);
  const [id, setId] = useState("");
  const [nombre, setNombre] = useState("");
  const [inicio, setInicio] = useState(String(new Date().getFullYear()));
  const [fin, setFin] = useState("");
  const [activa, setActiva] = useState(true);
  const [nuevoNombre, setNuevoNombre] = useState("");
  const [equipoId, setEquipoId] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const temporada = gestion.temporadas.find(t => String(t.id) === id);
  const participantes = gestion.participantes.filter(p => String(p.temporadaId) === id);
  const ids = new Set(participantes.map(p => String(p.equipoId)));
  const disponibles = equipos.filter(e => !ids.has(String(e.id)) && obtenerCategoriaEquipo(e) === (esCompeticionDeSelecciones(competicion) ? "seleccion" : "club"));
  const campo = "min-w-0 p-2 rounded-lg border border-[#C7C1B5] bg-white text-sm";
  const boton = "px-3 py-2 rounded-lg border border-[#143D32] text-[#143D32] text-sm font-semibold disabled:opacity-50";

  function seleccionar(valor: string) {
    const t = gestion.temporadas.find(t => String(t.id) === valor);
    setId(valor); setNombre(t?.nombre ?? "");
    setInicio(String(t?.anioInicio ?? new Date().getFullYear()));
    setFin(t?.anioFin === undefined ? "" : String(t.anioFin));
    setActiva(t?.activa ?? true); setEquipoId(""); setMensaje("");
  }
  async function ejecutar(accion: () => Promise<void>) {
    setOcupado(true); setMensaje("");
    try { await accion(); } catch (e) {
      setMensaje(e instanceof Error ? e.message : "No se pudo completar la operación.");
      await gestion.cargar();
    } finally { setOcupado(false); }
  }
  async function guardar() {
    const anioInicio = Number(inicio), anioFin = fin === "" ? undefined : Number(fin);
    if (!nombre.trim() || !Number.isInteger(anioInicio) || anioInicio < 1 || (anioFin !== undefined && (!Number.isInteger(anioFin) || anioFin < anioInicio))) throw new Error("Introduce un nombre y años válidos.");
    if (gestion.temporadas.some(t => String(t.id) !== id && t.nombre.trim().toLowerCase() === nombre.trim().toLowerCase())) throw new Error("Ya existe esa temporada.");
    const datos = { nombre: nombre.trim(), anioInicio, anioFin, activa };
    if (temporada) await gestion.actualizarTemporada(temporada.id, datos);
    else {
      const creada = await gestion.crearTemporada({ ...datos, competicionId: competicion.id, origen: "manual" });
      setId(String(creada.id));
    }
    setMensaje("Temporada guardada.");
  }
  async function importarParticipantes() {
    if (!temporada) return;
    const liga = idLiga(competicion);
    if (!liga) throw new Error("Falta el identificador de liga en API-Sports.");
    const {equipos: filas} = await obtenerEquiposDeCompeticionApiSports(liga, temporada.anioInicio);
    if (!filas.length) throw new Error("No hay participantes disponibles para ese año.");
    const existentes = await equiposRepository.listar();
    const vinculados = new Set(ids);
    for (const f of filas) {
      const categoria = esCompeticionDeSelecciones(competicion) ? "seleccion" : "club";
      let e = existentes.find(e => obtenerCategoriaEquipo(e) === categoria && ((f.proveedorId != null && String(e.proveedorId) === String(f.proveedorId)) || e.nombre.toLowerCase() === f.nombre.toLowerCase()));
      if (!e) {e = await equiposRepository.crear({nombre:f.nombre,categoria,pais:f.pais ?? "",ciudad:f.ciudad ?? "",estadio:f.estadio ?? "",fechaFundacion:f.fechaFundacion,activo:true,proveedorId:f.proveedorId,escudoUrl:f.escudoUrl,estadioUrl:f.estadioUrl,origen:"api",jugadores:[]});existentes.push(e);}
      else await equiposRepository.actualizar(e.id,{proveedorId:f.proveedorId ?? e.proveedorId,escudoUrl:f.escudoUrl ?? e.escudoUrl,estadioUrl:f.estadioUrl ?? e.estadioUrl});
      if (!vinculados.has(String(e.id))) {await temporadaParticipantesRepository.crear({temporadaId:temporada.id,equipoId:e.id,origen:"api",proveedorId:f.proveedorId});vinculados.add(String(e.id));}
    }
    await gestion.cargar(); await onDatosActualizados?.(); setMensaje(`Participantes consultados: ${filas.length}.`);
  }
  return <section className="space-y-3 p-4 rounded-xl bg-[#FAF8F3] border border-[#E2DDD2]">
    <h4 className="font-bold text-[#143D32]">Temporadas y participantes</h4>
    {gestion.cargando ? <p>Cargando temporadas...</p> : gestion.error ? <div role="alert"><p>{gestion.error}</p><button className={boton} onClick={() => void gestion.cargar()}>Reintentar</button></div> : <>
      <fieldset disabled={ocupado} className="space-y-3">
        <label className="block text-sm">Temporada <select className={campo + " w-full"} value={id} onChange={e => seleccionar(e.target.value)}><option value="">Nueva temporada</option>{[...gestion.temporadas].sort((a,b) => b.anioInicio-a.anioInicio).map(t => <option key={String(t.id)} value={String(t.id)}>{t.nombre}</option>)}</select></label>
        <form className="space-y-2" onSubmit={e => { e.preventDefault(); void ejecutar(guardar); }}>
          <label className="block text-sm">Nombre<input required className={campo + " w-full"} placeholder="2026/27" value={nombre} onChange={e => setNombre(e.target.value)}/></label>
          <div className="grid grid-cols-2 gap-2"><label className="text-sm">Año inicial<input required type="number" min="1" className={campo + " w-full"} value={inicio} onChange={e => setInicio(e.target.value)}/></label><label className="text-sm">Año final (opcional)<input type="number" min={inicio} className={campo + " w-full"} value={fin} onChange={e => setFin(e.target.value)}/></label></div>
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={activa} onChange={e => setActiva(e.target.checked)}/> Activa</label>
          <button className={boton} type="submit">{temporada ? "Guardar cambios" : "Crear temporada"}</button>
          {temporada && <button className={boton + " ml-2"} type="button" onClick={() => { if (window.confirm("¿Eliminar esta temporada y sus vínculos de participación? Las fichas de equipos se conservarán.")) void ejecutar(async () => { await gestion.eliminarTemporada(temporada); seleccionar(""); }); }}>Eliminar temporada</button>}
        </form>
        {temporada && <div className="space-y-3 border-t border-[#E2DDD2] pt-3">
          <button type="button" className={boton} onClick={() => void ejecutar(importarParticipantes)}>Importar participantes de esta temporada desde API</button>
          <div className="flex gap-2"><input className={campo} placeholder="Nombre del nuevo participante" value={nuevoNombre} onChange={e => setNuevoNombre(e.target.value)}/><button type="button" className={boton} disabled={!nuevoNombre.trim()} onClick={() => void ejecutar(async () => {const categoria = esCompeticionDeSelecciones(competicion) ? "seleccion" : "club"; const existentes = await equiposRepository.listar(); const e = existentes.find(e => obtenerCategoriaEquipo(e) === categoria && e.nombre.toLowerCase() === nuevoNombre.trim().toLowerCase()) ?? await equiposRepository.crear({nombre:nuevoNombre.trim(),categoria,pais:"",ciudad:"",estadio:"",activo:true,jugadores:[],origen:"manual"}); if (!ids.has(String(e.id))) await gestion.agregarParticipante({temporadaId:temporada.id,equipoId:e.id,origen:"manual"}); await onDatosActualizados?.();setNuevoNombre("");})}>Crear y añadir</button></div>
          <h5 className="font-semibold">Participantes de {temporada.nombre} ({participantes.length})</h5>
          <div className="flex flex-wrap gap-2"><select aria-label="Equipo disponible" className={campo + " flex-1"} value={equipoId} onChange={e => setEquipoId(e.target.value)}><option value="">Seleccionar equipo existente</option>{disponibles.map(e => <option key={String(e.id)} value={String(e.id)}>{e.nombre} · {e.pais}</option>)}</select><button className={boton} disabled={!equipoId} onClick={() => void ejecutar(async () => { const equipo = disponibles.find(e => String(e.id) === equipoId); if (!equipo) return; await gestion.agregarParticipante({ temporadaId: temporada.id, equipoId: equipo.id, origen: "manual" }); setEquipoId(""); })}>Añadir</button></div>
          <button className={boton} onClick={() => void ejecutar(async () => { for (const equipo of obtenerClubesDeCompeticion(competicion, equipos)) { if (!ids.has(String(equipo.id))) await gestion.agregarParticipante({ temporadaId: temporada.id, equipoId: equipo.id, origen: "manual" }); } setMensaje("Participantes originales copiados."); })}>Copiar participantes de la competición</button>
          {participantes.length === 0 && <p className="text-sm">Todavía no hay participantes en esta temporada.</p>}
          {participantes.map(p => { const e = equipos.find(e => String(e.id) === String(p.equipoId)); return <div key={String(p.id)} className="flex items-center justify-between gap-2 p-2 bg-white rounded-lg border border-[#E2DDD2]"><button type="button" disabled={!e || !onSeleccionarEquipo} className="flex items-center gap-2 text-left" onClick={() => { if (e) onSeleccionarEquipo?.(e); }}>{e && <EscudoClub nombre={e.nombre} escudoUrlManual={e.escudoUrl} claseImagen="w-8 h-8"/>}{e?.nombre ?? `Equipo no encontrado (${p.equipoId})`}</button><button className={boton} onClick={() => void ejecutar(() => gestion.quitarParticipante(p))}>Quitar</button></div>; })}
        </div>}
      </fieldset>
      {ocupado && <p role="status">Guardando...</p>}
      {mensaje && <p role="status" className="text-sm">{mensaje}</p>}
    </>}
  </section>;
}
