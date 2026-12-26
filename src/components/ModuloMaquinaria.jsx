import React, { useState } from 'react';
import {
  Truck,
  Search,
  PlusCircle,
  UserCheck,
  MapPin,
  Gauge,
  Filter,
  Users,
  ArrowLeft,
  History,
  ClipboardCheck,
  Calendar,
  User,
  Wrench,
  X,
  Clock
} from 'lucide-react';
import { ETIQUETA_ROL } from '../data/omenData';

const CATEGORIAS = [
  'Maquinaria Pesada',
  'Transporte Pesado',
  'Movimiento de Tierra',
  'Energía / Planta',
  'Izaje Industrial',
  'Equipo Auxiliar'
];

function sumarDiasAFechaISO(fechaBaseISO, dias) {
  const base = fechaBaseISO ? new Date(`${fechaBaseISO}T12:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) return '';
  base.setDate(base.getDate() + Number(dias || 30));
  return base.toISOString().split('T')[0];
}

function calcularEstadoFecha(fechaISO) {
  if (!fechaISO) return null;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const objetivo = new Date(`${fechaISO}T00:00:00`);
  if (Number.isNaN(objetivo.getTime())) return null;

  const diffDias = Math.round((objetivo - hoy) / (1000 * 60 * 60 * 24));
  if (diffDias < 0) {
    return {
      vencida: true,
      proxima: true,
      texto: `Vencida hace ${Math.abs(diffDias)} ${Math.abs(diffDias) === 1 ? 'día' : 'días'}`
    };
  }
  if (diffDias === 0) {
    return { vencida: true, proxima: true, texto: 'Vence HOY' };
  }
  if (diffDias <= 5) {
    return {
      vencida: false,
      proxima: true,
      texto: `En ${diffDias} ${diffDias === 1 ? 'día' : 'días'}`
    };
  }
  return { vencida: false, proxima: false, texto: `Faltan ${diffDias} días` };
}

export default function ModuloMaquinaria({
  flota,
  historial = [],
  usuarios,
  usuarioActual,
  camposAdaptables = [],
  permisos,
  onAgregarMaquina,
  onToggleAsignacionUsuario,
  onIrARegistroMaquina,
  onGuardarActualizacionMaquina
}) {
  const [busqueda, setBusqueda] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('TODAS');
  const [filtroEstado, setFiltroEstado] = useState('TODOS');
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [maquinaDetalleId, setMaquinaDetalleId] = useState(null);

  // Estado para formulario rápido de actualización/reparo dentro del detalle
  const [mostrarFormActualizacion, setMostrarFormActualizacion] = useState(false);
  const [tipoEvento, setTipoEvento] = useState('INSPECCION');
  const [estadoResultante, setEstadoResultante] = useState('OPERATIVO');
  const [horometroActualizacion, setHorometroActualizacion] = useState('');
  const [repuestosActualizacion, setRepuestosActualizacion] = useState('');
  const [costoActualizacion, setCostoActualizacion] = useState('');
  const [observacionActualizacion, setObservacionActualizacion] = useState('');
  const [valoresExtra, setValoresExtra] = useState({});

  // Check de actualización de próximo mantenimiento (solo Admin / Supervisor)
  const [actualizarProxMant, setActualizarProxMant] = useState(false);
  const [nuevaFechaProxMant, setNuevaFechaProxMant] = useState('');
  const [nuevoHoroProxMant, setNuevoHoroProxMant] = useState('');

  const personalOperativo = usuarios.filter(
    (u) => u.activo && (u.rol === 'SUPERVISOR' || u.rol === 'INSPECTOR_CAMPO')
  );
  const [usuarioSeleccionadoId, setUsuarioSeleccionadoId] = useState(
    personalOperativo[0]?.id || ''
  );

  // Campos del formulario para agregar maquinaria
  const [codigo, setCodigo] = useState('');
  const [serial, setSerial] = useState('');
  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState('Maquinaria Pesada');
  const [ubicacion, setUbicacion] = useState('');
  const [horometroActual, setHorometroActual] = useState('');
  const [proximoMantenimiento, setProximoMantenimiento] = useState('');
  const [intervaloDias, setIntervaloDias] = useState(30);
  const [fechaProximoMantenimiento, setFechaProximoMantenimiento] = useState(() =>
    sumarDiasAFechaISO('', 30)
  );
  const [estadoInicial, setEstadoInicial] = useState('OPERATIVO');
  const [seleccionadosIniciales, setSeleccionadosIniciales] = useState([]);

  const toggleSeleccionInicial = (userId) => {
    setSeleccionadosIniciales((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const abrirFormularioActualizacion = (maq) => {
    setTipoEvento(maq.estado === 'CRITICO' ? 'CORRECTIVO' : 'INSPECCION');
    setEstadoResultante(maq.estado === 'CRITICO' ? 'OPERATIVO' : maq.estado);
    setHorometroActualizacion(String(maq.horometroActual ?? ''));
    setRepuestosActualizacion('');
    setCostoActualizacion('');
    setObservacionActualizacion('');
    setValoresExtra({});

    // Preparar valores sugeridos por si marca el check
    const diasCiclo = Number(maq.intervaloDias) || 30;
    setActualizarProxMant(false);
    setNuevaFechaProxMant(sumarDiasAFechaISO('', diasCiclo));
    setNuevoHoroProxMant(String((Number(maq.proximoMantenimiento) || 0) + 500));

    setMostrarFormActualizacion(true);
  };

  const manejarGuardarActualizacion = (e, maq) => {
    e.preventDefault();
    if (!observacionActualizacion.trim() || !onGuardarActualizacionMaquina) return;

    const horoNum =
      horometroActualizacion !== ''
        ? Number(horometroActualizacion)
        : Number(maq.horometroActual) || 0;

    const costoNum = Number(costoActualizacion) || 0;

    const datosExtraFiltrados = {};
    camposAdaptables
      .filter((c) => c.activo && c.id !== 'repuestos' && c.id !== 'costo')
      .forEach((campo) => {
        if (valoresExtra[campo.id]) {
          datosExtraFiltrados[campo.id] = valoresExtra[campo.id];
        }
      });

    const puedeReprogramar =
      permisos.puedeProgramarMantenimiento && actualizarProxMant;

    const nuevoRegistro = {
      id: `REG-${Math.floor(100 + Math.random() * 900)}`,
      maquinaId: maq.id,
      maquinaNombre: maq.nombre,
      tipo: tipoEvento,
      estadoResultante,
      horometro: horoNum,
      nuevoProximoMant:
        puedeReprogramar && nuevoHoroProxMant !== ''
          ? Number(nuevoHoroProxMant)
          : null,
      nuevaFechaProximoMant:
        puedeReprogramar && nuevaFechaProxMant ? nuevaFechaProxMant : null,
      repuestos: repuestosActualizacion.trim() || 'Ninguno registrado',
      costo: costoNum,
      observacion: observacionActualizacion.trim(),
      reportadoPor: usuarioActual?.nombre || 'Usuario activo',
      rolReportador: usuarioActual?.rol || 'INSPECTOR_CAMPO',
      fecha: 'Ahora mismo',
      datosExtra: datosExtraFiltrados
    };

    onGuardarActualizacionMaquina(nuevoRegistro, maq.id);
    setMostrarFormActualizacion(false);
    setActualizarProxMant(false);
    setObservacionActualizacion('');
    setRepuestosActualizacion('');
    setCostoActualizacion('');
    setValoresExtra({});
  };

  const manejarCrearMaquina = (e) => {
    e.preventDefault();
    if (!permisos.puedeAgregarMaquina) return;
    if (!nombre.trim()) return;

    const horoNum = Number(horometroActual) || 0;
    const proxNum = Number(proximoMantenimiento) || horoNum + 500;
    const idFinal = codigo.trim().toUpperCase() || `EQ-0${flota.length + 1}`;
    const serialFinal =
      serial.trim().toUpperCase() || `SN-${Date.now().toString().slice(-6)}`;

    const nuevaMaquina = {
      id: idFinal,
      serial: serialFinal,
      nombre: nombre.trim(),
      categoria,
      ubicacion: ubicacion.trim() || 'Puerto Ordaz - Sin ubicación asignada',
      horometroActual: horoNum,
      proximoMantenimiento: proxNum,
      fechaProximoMantenimiento: fechaProximoMantenimiento || '',
      intervaloDias: Number(intervaloDias) || 30,
      estado: estadoInicial,
      fallaReportada:
        estadoInicial === 'CRITICO'
          ? 'Registrada en estado crítico inicial — Requiere revisión'
          : estadoInicial === 'PREVENTIVO'
          ? 'Programada para mantenimiento preventivo próximo'
          : 'Sin novedades — Unidad registrada y operativa',
      ultimaLectura: 'Registrada ahora',
      fechaCreacion: 'Registrada en sistema hoy',
      creadoPor: usuarioActual?.nombre || 'Usuario activo',
      usuariosAsignados: seleccionadosIniciales
    };

    onAgregarMaquina(nuevaMaquina);

    setCodigo('');
    setSerial('');
    setNombre('');
    setCategoria('Maquinaria Pesada');
    setUbicacion('');
    setHorometroActual('');
    setProximoMantenimiento('');
    setIntervaloDias(30);
    setFechaProximoMantenimiento(sumarDiasAFechaISO('', 30));
    setEstadoInicial('OPERATIVO');
    setSeleccionadosIniciales([]);
    setMostrarFormulario(false);
  };

  // Si hay una máquina seleccionada para ver detalle completo e historial
  const maquinaDetalle = maquinaDetalleId
    ? flota.find((m) => m.id === maquinaDetalleId)
    : null;

  if (maquinaDetalle) {
    const historialMaquina = historial.filter(
      (reg) => reg.maquinaId === maquinaDetalle.id
    );
    const esCritico = maquinaDetalle.estado === 'CRITICO';
    const esPreventivo = maquinaDetalle.estado === 'PREVENTIVO';
    const porcentajeVida = Math.min(
      100,
      Math.round(
        (Number(maquinaDetalle.horometroActual) /
          Number(maquinaDetalle.proximoMantenimiento || 1)) *
          100
      ) || 0
    );
    const costoAcumulado = historialMaquina.reduce(
      (acc, item) => acc + (Number(item.costo) || 0),
      0
    );
    const infoFecha = calcularEstadoFecha(maquinaDetalle.fechaProximoMantenimiento);

    const camposActivosExtra = camposAdaptables.filter(
      (c) => c.activo && c.id !== 'repuestos' && c.id !== 'costo'
    );

    return (
      <section className="space-y-6">
        {/* Barra superior de retorno */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setMostrarFormActualizacion(false);
              setMaquinaDetalleId(null);
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#131A2A] hover:bg-slate-800 border border-slate-700 text-xs font-mono text-white cursor-pointer transition"
          >
            <ArrowLeft className="w-4 h-4 text-[#F4B5BD]" />
            Volver a la Lista de Maquinaria
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                mostrarFormActualizacion
                  ? setMostrarFormActualizacion(false)
                  : abrirFormularioActualizacion(maquinaDetalle)
              }
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F4B5BD] text-slate-950 text-xs font-mono font-bold uppercase tracking-wider hover:opacity-90 cursor-pointer transition"
            >
              {mostrarFormActualizacion ? (
                <>
                  <X className="w-4 h-4" />
                  Cerrar Actualización
                </>
              ) : (
                <>
                  <PlusCircle className="w-4 h-4" />
                  Agregar Revisión / Reparo
                </>
              )}
            </button>

            {onIrARegistroMaquina && (
              <button
                type="button"
                onClick={() => onIrARegistroMaquina(maquinaDetalle.id)}
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#131A2A] hover:bg-slate-800 text-[#F4B5BD] border border-[#F4B5BD]/40 text-xs font-mono cursor-pointer transition"
              >
                <ClipboardCheck className="w-4 h-4" />
                Módulo Completo
              </button>
            )}
          </div>
        </div>

        {/* FORMULARIO RÁPIDO PARA AGREGAR REVISIÓN / REPARO / ACTUALIZACIÓN */}
        {mostrarFormActualizacion && (
          <form
            onSubmit={(e) => manejarGuardarActualizacion(e, maquinaDetalle)}
            className="rounded-xl bg-[#131A2A] border border-[#F4B5BD]/60 p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Wrench className="w-5 h-5 text-[#F4B5BD]" />
                <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-white">
                  Nueva Actualización — {maquinaDetalle.nombre} ({maquinaDetalle.id})
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-400">
                Se guardará en el historial de la máquina
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Tipo de Registro
                </label>
                <select
                  value={tipoEvento}
                  onChange={(e) => setTipoEvento(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
                >
                  <option value="INSPECCION">Inspección / Revisión</option>
                  <option value="CORRECTIVO">Reparación / Correctivo</option>
                  <option value="PREVENTIVO">Mantenimiento Preventivo</option>
                  <option value="FALLA_CRITICA">Reporte de Falla Crítica</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Estado Resultante del Equipo
                </label>
                <select
                  value={estadoResultante}
                  onChange={(e) => setEstadoResultante(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
                >
                  <option value="OPERATIVO">OPERATIVO (Verde)</option>
                  <option value="PREVENTIVO">PREVENTIVO (Ámbar)</option>
                  <option value="CRITICO">CRITICO (Rojo)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Horómetro / Km Actual
                </label>
                <input
                  type="number"
                  value={horometroActualizacion}
                  onChange={(e) => setHorometroActualizacion(e.target.value)}
                  placeholder="Ej. 5010"
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Costo Reparo / Insumos ($)
                </label>
                <input
                  type="number"
                  value={costoActualizacion}
                  onChange={(e) => setCostoActualizacion(e.target.value)}
                  placeholder="Ej. 120"
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Repuestos / Piezas / Materiales Utilizados
                </label>
                <input
                  type="text"
                  value={repuestosActualizacion}
                  onChange={(e) => setRepuestosActualizacion(e.target.value)}
                  placeholder="Ej. Cambio de manguera hidráulica, sellos, filtro..."
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
                />
              </div>

              {camposActivosExtra.map((campo) => (
                <div key={campo.id}>
                  <label className="block text-xs font-mono text-slate-400 mb-1">
                    {campo.etiqueta}
                  </label>
                  <input
                    type={campo.tipo === 'numero' ? 'number' : 'text'}
                    value={valoresExtra[campo.id] || ''}
                    onChange={(e) =>
                      setValoresExtra((prev) => ({
                        ...prev,
                        [campo.id]: e.target.value
                      }))
                    }
                    placeholder={campo.placeholder || ''}
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
                  />
                </div>
              ))}
            </div>

            {/* CHECK DE REPROGRAMACIÓN DE PRÓXIMO MANTENIMIENTO (SOLO ADMIN Y SUPERVISOR) */}
            {permisos.puedeProgramarMantenimiento && (
              <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-4 space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={actualizarProxMant}
                    onChange={(e) => setActualizarProxMant(e.target.checked)}
                    className="w-4 h-4 accent-[#F4B5BD] cursor-pointer"
                  />
                  <span className="text-xs font-mono font-bold text-[#F4B5BD]">
                    Actualizar fecha o contador del próximo mantenimiento preventivo
                  </span>
                </label>

                {actualizarProxMant && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800/80">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-mono text-slate-400">
                          Nueva Fecha Próxima Revisión
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setNuevaFechaProxMant(
                              sumarDiasAFechaISO(
                                '',
                                Number(maquinaDetalle.intervaloDias) || 30
                              )
                            )
                          }
                          className="text-[10px] font-mono text-[#F4B5BD] hover:underline cursor-pointer"
                        >
                          +{Number(maquinaDetalle.intervaloDias) || 30} días desde hoy
                        </button>
                      </div>
                      <input
                        type="date"
                        value={nuevaFechaProxMant}
                        onChange={(e) => setNuevaFechaProxMant(e.target.value)}
                        className="w-full rounded-lg bg-[#131A2A] border border-slate-700 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-mono text-slate-400 mb-1">
                        Nuevo Próximo Servicio (hrs/km)
                      </label>
                      <input
                        type="number"
                        value={nuevoHoroProxMant}
                        onChange={(e) => setNuevoHoroProxMant(e.target.value)}
                        placeholder="Ej. 5500"
                        className="w-full rounded-lg bg-[#131A2A] border border-slate-700 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-mono text-[#F4B5BD] mb-1">
                Detalle de la Revisión / Reparo / Observación *
              </label>
              <textarea
                rows={3}
                value={observacionActualizacion}
                onChange={(e) => setObservacionActualizacion(e.target.value)}
                placeholder="Describe qué se revisó, qué se reparó o qué novedad presenta la máquina..."
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setMostrarFormActualizacion(false)}
                className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-mono text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#F4B5BD] text-slate-950 text-xs font-mono font-bold uppercase tracking-wider hover:opacity-90 cursor-pointer"
              >
                Guardar en Historial
              </button>
            </div>
          </form>
        )}

        {/* Ficha Técnica Completa de la Máquina */}
        <div
          className={`rounded-xl bg-[#131A2A] border p-6 space-y-5 ${
            esCritico
              ? 'border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.18)]'
              : esPreventivo
              ? 'border-amber-500/60'
              : 'border-slate-800'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-slate-950 text-[#F4B5BD] border border-slate-800 font-bold">
                  {maquinaDetalle.id}
                </span>
                {maquinaDetalle.serial && (
                  <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-slate-900 text-slate-200 border border-slate-700">
                    S/N: <strong>{maquinaDetalle.serial}</strong>
                  </span>
                )}
                <span className="text-xs font-mono text-slate-400">
                  {maquinaDetalle.categoria}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white mt-2">
                {maquinaDetalle.nombre}
              </h2>
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#F4B5BD]" />
                {maquinaDetalle.ubicacion}
              </p>
            </div>

            <div className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-slate-950 border border-slate-800">
              <span
                className={`w-3.5 h-3.5 rounded-full ${
                  esCritico
                    ? 'bg-red-500 animate-alerta-roja'
                    : esPreventivo
                    ? 'bg-amber-400 animate-alerta-ambar'
                    : 'bg-emerald-400 shadow-[0_0_10px_#10b981]'
                }`}
              />
              <span
                className={`text-xs font-mono font-bold ${
                  esCritico
                    ? 'text-red-400'
                    : esPreventivo
                    ? 'text-amber-400'
                    : 'text-emerald-400'
                }`}
              >
                {maquinaDetalle.estado}
              </span>
            </div>
          </div>

          {/* Métricas clave */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
            <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-3.5">
              <span className="text-slate-400 block">Contador Actual</span>
              <strong className="text-base text-white mt-1 block">
                {Number(maquinaDetalle.horometroActual).toLocaleString()} hrs/km
              </strong>
            </div>

            <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-3.5">
              <span className="text-slate-400 block">Próx. Servicio (Contador)</span>
              <strong className="text-base text-[#F4B5BD] mt-1 block">
                {Number(maquinaDetalle.proximoMantenimiento).toLocaleString()} hrs/km
              </strong>
            </div>

            <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-3.5">
              <span className="text-slate-400 block">Próxima Revisión (Fecha)</span>
              <strong className="text-sm text-white mt-1 block">
                {maquinaDetalle.fechaProximoMantenimiento || 'No programada'}
              </strong>
              {infoFecha && (
                <span
                  className={`text-[11px] block mt-0.5 ${
                    infoFecha.vencida
                      ? 'text-red-400 font-bold'
                      : infoFecha.proxima
                      ? 'text-amber-400 font-bold'
                      : 'text-emerald-400'
                  }`}
                >
                  {infoFecha.texto} (cada {maquinaDetalle.intervaloDias || 30}d)
                </span>
              )}
            </div>

            <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-3.5">
              <span className="text-slate-400 block">Costo Acumulado</span>
              <strong className="text-base text-emerald-400 mt-1 block">
                ${costoAcumulado.toLocaleString()}
              </strong>
            </div>
          </div>

          {/* Barra de ciclo de mantenimiento */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono text-slate-400">
              <span>Avance hacia próximo mantenimiento por uso</span>
              <strong className="text-white">{porcentajeVida}%</strong>
            </div>
            <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
              <div
                className={`h-full transition-all duration-500 ${
                  esCritico
                    ? 'bg-red-500'
                    : esPreventivo
                    ? 'bg-amber-400'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${porcentajeVida}%` }}
              />
            </div>
          </div>

          {/* Estado / Observación actual y Personal asignado */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
            <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-4 space-y-1">
              <span className="text-[11px] font-mono uppercase text-slate-400">
                Estado / Último Reporte ({maquinaDetalle.ultimaLectura})
              </span>
              <p className="text-xs text-slate-200">
                {maquinaDetalle.fallaReportada}
              </p>
            </div>

            <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-4 space-y-2">
              <span className="text-[11px] font-mono uppercase text-slate-400 block">
                Personal Asignado a esta Unidad
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(maquinaDetalle.usuariosAsignados || []).length === 0 ? (
                  <span className="text-xs font-mono text-slate-500">
                    Sin personal asignado
                  </span>
                ) : (
                  (maquinaDetalle.usuariosAsignados || []).map((uid) => {
                    const u = usuarios.find((usr) => usr.id === uid);
                    if (!u) return null;
                    return (
                      <span
                        key={uid}
                        className="text-xs font-mono px-2.5 py-1 rounded bg-[#131A2A] border border-slate-700 text-emerald-300"
                      >
                        {u.nombre} ({ETIQUETA_ROL[u.rol]})
                      </span>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>

        {/* HISTORIAL COMPLETO DESDE SU CREACIÓN */}
        <div className="rounded-xl bg-[#131A2A] border border-slate-800 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-[#F4B5BD]" />
              <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-white">
                Historial Completo desde su Creación ({historialMaquina.length})
              </h3>
            </div>

            <button
              type="button"
              onClick={() =>
                mostrarFormActualizacion
                  ? setMostrarFormActualizacion(false)
                  : abrirFormularioActualizacion(maquinaDetalle)
              }
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4B5BD]/15 hover:bg-[#F4B5BD]/25 text-[#F4B5BD] border border-[#F4B5BD]/50 text-xs font-mono font-bold cursor-pointer transition"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              {mostrarFormActualizacion ? 'Ocultar Formulario' : 'Agregar Actualización'}
            </button>
          </div>

          {historialMaquina.length === 0 ? (
            <p className="text-xs font-mono text-slate-500 py-4 text-center">
              Aún no hay eventos registrados para este equipo.
            </p>
          ) : (
            <div className="space-y-3">
              {historialMaquina.map((reg) => {
                const esCrit = reg.estadoResultante === 'CRITICO';
                const esPrev = reg.estadoResultante === 'PREVENTIVO';
                const esCreacion = reg.tipo === 'CREACION';

                return (
                  <div
                    key={reg.id}
                    className={`rounded-lg bg-slate-950/80 border p-4 space-y-2 ${
                      esCreacion
                        ? 'border-[#F4B5BD]/40'
                        : esCrit
                        ? 'border-red-500/60'
                        : 'border-slate-800'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-[#131A2A] text-[#F4B5BD] border border-slate-700">
                          {reg.tipo}
                        </span>
                        <span className="text-xs font-mono text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {reg.fecha}
                        </span>
                      </div>

                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                          esCrit
                            ? 'bg-red-950 text-red-400'
                            : esPrev
                            ? 'bg-amber-950 text-amber-400'
                            : 'bg-emerald-950 text-emerald-400'
                        }`}
                      >
                        ESTADO: {reg.estadoResultante}
                      </span>
                    </div>

                    <p className="text-xs text-slate-200">{reg.observacion}</p>

                    <div className="flex flex-wrap gap-4 text-[11px] font-mono text-slate-400 pt-1">
                      <span>
                        Contador:{' '}
                        <strong className="text-white">
                          {Number(reg.horometro || 0).toLocaleString()}
                        </strong>
                      </span>
                      {reg.repuestos && (
                        <span>
                          Repuestos:{' '}
                          <strong className="text-slate-200">
                            {reg.repuestos}
                          </strong>
                        </span>
                      )}
                      <span>
                        Costo:{' '}
                        <strong className="text-emerald-400">
                          ${Number(reg.costo || 0).toLocaleString()}
                        </strong>
                      </span>
                      {reg.nuevaFechaProximoMant && (
                        <span>
                          Próx. revisión reprogramada:{' '}
                          <strong className="text-[#F4B5BD]">
                            {reg.nuevaFechaProximoMant}
                          </strong>
                        </span>
                      )}
                    </div>

                    {reg.datosExtra && Object.keys(reg.datosExtra).length > 0 && (
                      <div className="flex flex-wrap gap-3 text-[11px] font-mono text-slate-300 pt-1">
                        {Object.entries(reg.datosExtra).map(([clave, valor]) => (
                          <span
                            key={clave}
                            className="px-2 py-0.5 rounded bg-[#131A2A] border border-slate-800"
                          >
                            {clave}: <strong className="text-[#F4B5BD]">{valor}</strong>
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="text-[11px] font-mono text-slate-500 pt-1 flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      <span>
                        Registrado por: {reg.reportadoPor} (
                        {ETIQUETA_ROL[reg.rolReportador] || reg.rolReportador})
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  }

  // Filtrado y búsqueda del listado principal
  const maquinasFiltradas = flota.filter((maq) => {
    const texto = busqueda.trim().toLowerCase();
    const coincideTexto =
      !texto ||
      maq.id.toLowerCase().includes(texto) ||
      (maq.serial && maq.serial.toLowerCase().includes(texto)) ||
      maq.nombre.toLowerCase().includes(texto) ||
      maq.ubicacion.toLowerCase().includes(texto);

    const coincideCategoria =
      filtroCategoria === 'TODAS' || maq.categoria === filtroCategoria;

    const coincideEstado =
      filtroEstado === 'TODOS' || maq.estado === filtroEstado;

    return coincideTexto && coincideCategoria && coincideEstado;
  });

  const usuarioInspeccionado =
    personalOperativo.find((u) => u.id === usuarioSeleccionadoId) ||
    personalOperativo[0] ||
    null;

  const maquinasDeUsuario = usuarioInspeccionado
    ? flota.filter((maq) =>
        (maq.usuariosAsignados || []).includes(usuarioInspeccionado.id)
      )
    : [];

  return (
    <section className="space-y-6">
      {/* ENCABEZADO */}
      <div className="rounded-xl bg-[#131A2A] border border-slate-800 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-slate-950 border border-[#F4B5BD]/50 flex items-center justify-center">
            <Truck className="w-5 h-5 text-[#F4B5BD]" />
          </div>
          <div>
            <h2 className="text-base font-mono font-bold uppercase tracking-wider text-white">
              Módulo de Maquinaria y Asignación ({maquinasFiltradas.length})
            </h2>
            <p className="text-xs text-slate-400">
              Haz clic en cualquier equipo para ver su ficha completa, agregar revisiones e historial.
            </p>
          </div>
        </div>

        {permisos.puedeAgregarMaquina && (
          <button
            onClick={() => setMostrarFormulario(!mostrarFormulario)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F4B5BD] text-slate-950 font-mono text-xs font-bold uppercase tracking-wider hover:opacity-90 transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            {mostrarFormulario ? 'Cerrar Formulario' : 'Agregar Maquinaria'}
          </button>
        )}
      </div>

      {/* PANEL PARA ADMIN Y SUPERVISOR: VER EQUIPOS ASIGNADOS POR PERSONA */}
      {permisos.puedeAsignarUsuarios && personalOperativo.length > 0 && (
        <div className="rounded-xl bg-[#131A2A] border border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#F4B5BD]" />
              <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-white">
                Equipos Asignados por Usuario
              </h3>
            </div>
            <span className="text-xs font-mono text-slate-400">
              Selecciona una persona para ver o ajustar su carga
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {personalOperativo.map((usr) => {
              const cantidadAsignada = flota.filter((m) =>
                (m.usuariosAsignados || []).includes(usr.id)
              ).length;
              const activo = usuarioInspeccionado?.id === usr.id;

              return (
                <button
                  key={usr.id}
                  type="button"
                  onClick={() => setUsuarioSeleccionadoId(usr.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-mono border transition cursor-pointer flex items-center gap-2 ${
                    activo
                      ? 'bg-[#F4B5BD] text-slate-950 border-[#F4B5BD] font-bold'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <span>{usr.nombre}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded ${
                      activo
                        ? 'bg-slate-950/20 text-slate-950'
                        : 'bg-slate-900 text-slate-400'
                    }`}
                  >
                    {ETIQUETA_ROL[usr.rol]}
                  </span>
                  <span
                    className={`font-bold ${
                      activo ? 'text-slate-950' : 'text-[#F4B5BD]'
                    }`}
                  >
                    ({cantidadAsignada})
                  </span>
                </button>
              );
            })}
          </div>

          {usuarioInspeccionado && (
            <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-mono text-slate-300">
                  Maquinaria asignada a{' '}
                  <strong className="text-white">{usuarioInspeccionado.nombre}</strong>{' '}
                  ({ETIQUETA_ROL[usuarioInspeccionado.rol]}):
                </p>
                <span className="text-xs font-mono text-[#F4B5BD]">
                  {maquinasDeUsuario.length}{' '}
                  {maquinasDeUsuario.length === 1 ? 'equipo' : 'equipos'}
                </span>
              </div>

              {maquinasDeUsuario.length === 0 ? (
                <p className="text-xs font-mono text-slate-500 py-2">
                  Este usuario no tiene maquinarias asignadas actualmente.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {maquinasDeUsuario.map((maq) => {
                    const esCritico = maq.estado === 'CRITICO';
                    const esPreventivo = maq.estado === 'PREVENTIVO';

                    return (
                      <div
                        key={maq.id}
                        className="rounded-lg bg-[#131A2A] border border-slate-800 p-3 flex items-center justify-between gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => setMaquinaDetalleId(maq.id)}
                          className="min-w-0 text-left cursor-pointer group"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-mono font-bold text-[#F4B5BD] group-hover:underline">
                              {maq.id}
                            </span>
                            {maq.serial && (
                              <span className="text-[10px] font-mono text-slate-300">
                                · S/N: {maq.serial}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-white truncate mt-0.5">
                            {maq.nombre}
                          </p>
                        </button>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`w-2.5 h-2.5 rounded-full ${
                              esCritico
                                ? 'bg-red-500 animate-alerta-roja'
                                : esPreventivo
                                ? 'bg-amber-400 animate-alerta-ambar'
                                : 'bg-emerald-400 shadow-[0_0_6px_#10b981]'
                            }`}
                            title={maq.estado}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onToggleAsignacionUsuario(
                                maq.id,
                                usuarioInspeccionado.id
                              )
                            }
                            className="text-[10px] font-mono px-2 py-1 rounded border border-slate-700 hover:border-red-500/60 text-slate-400 hover:text-red-300 cursor-pointer transition"
                            title="Quitar asignación de este usuario"
                          >
                            Quitar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* FORMULARIO PARA AGREGAR NUEVA MAQUINARIA */}
      {mostrarFormulario && permisos.puedeAgregarMaquina && (
        <form
          onSubmit={manejarCrearMaquina}
          className="rounded-xl bg-[#131A2A] border border-[#F4B5BD]/50 p-5 space-y-4"
        >
          <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-[#F4B5BD] border-b border-slate-800 pb-2">
            Registrar Nueva Unidad / Equipo
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Código / ID Interno
              </label>
              <input
                type="text"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                placeholder="Ej. EQ-06 (opcional)"
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-[#F4B5BD] mb-1">
                Serial de la Máquina / Chasis *
              </label>
              <input
                type="text"
                value={serial}
                onChange={(e) => setSerial(e.target.value)}
                placeholder="Ej. CAT420F-99281"
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white uppercase focus:border-[#F4B5BD] focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Nombre o Descripción del Equipo *
              </label>
              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Retroexcavadora Caterpillar 420F"
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Categoría
              </label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
              >
                {CATEGORIAS.map((cat) => (
                  <option key={cat} value={cat} className="bg-slate-900">
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Ubicación / Frente / Patio
              </label>
              <input
                type="text"
                value={ubicacion}
                onChange={(e) => setUbicacion(e.target.value)}
                placeholder="Ej. Zona Industrial Matanzas"
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Estado Inicial
              </label>
              <select
                value={estadoInicial}
                onChange={(e) => setEstadoInicial(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
              >
                <option value="OPERATIVO" className="bg-slate-900">
                  OPERATIVO (Luz Verde)
                </option>
                <option value="PREVENTIVO" className="bg-slate-900">
                  PREVENTIVO (Luz Ámbar)
                </option>
                <option value="CRITICO" className="bg-slate-900">
                  CRITICO (Luz Roja Parpadeante)
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Horómetro / Km Actual
              </label>
              <input
                type="number"
                value={horometroActual}
                onChange={(e) => setHorometroActual(e.target.value)}
                placeholder="Ej. 1200"
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Próximo Mantenimiento (hrs/km)
              </label>
              <input
                type="number"
                value={proximoMantenimiento}
                onChange={(e) => setProximoMantenimiento(e.target.value)}
                placeholder="Ej. 1500"
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Frecuencia de Revisión (Días)
              </label>
              <select
                value={intervaloDias}
                onChange={(e) => {
                  const dias = Number(e.target.value);
                  setIntervaloDias(dias);
                  setFechaProximoMantenimiento(sumarDiasAFechaISO('', dias));
                }}
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
              >
                <option value={7} className="bg-slate-900">
                  Semanal (cada 7 días)
                </option>
                <option value={15} className="bg-slate-900">
                  Quincenal (cada 15 días)
                </option>
                <option value={30} className="bg-slate-900">
                  Mensual (cada 30 días)
                </option>
                <option value={60} className="bg-slate-900">
                  Bimensual (cada 60 días)
                </option>
                <option value={90} className="bg-slate-900">
                  Trimestral (cada 90 días)
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono text-[#F4B5BD] mb-1">
                Fecha Próxima Revisión Preventiva
              </label>
              <input
                type="date"
                value={fechaProximoMantenimiento}
                onChange={(e) => setFechaProximoMantenimiento(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2">
            <label className="block text-xs font-mono text-slate-400 mb-2">
              Asignar Supervisores / Inspectores de Campo (podrán ver y operar esta máquina)
            </label>
            <div className="flex flex-wrap gap-2">
              {personalOperativo.map((usr) => {
                const marcada = seleccionadosIniciales.includes(usr.id);
                return (
                  <button
                    type="button"
                    key={usr.id}
                    onClick={() => toggleSeleccionInicial(usr.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition cursor-pointer ${
                      marcada
                        ? 'bg-[#F4B5BD]/20 border-[#F4B5BD] text-white font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {marcada ? '✓ ' : '+ '}
                    {usr.nombre} ({ETIQUETA_ROL[usr.rol]})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMostrarFormulario(false)}
              className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-mono text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#F4B5BD] text-slate-950 text-xs font-mono font-bold uppercase tracking-wider hover:opacity-90 cursor-pointer"
            >
              Guardar Unidad
            </button>
          </div>
        </form>
      )}

      {/* BUSCADOR POR SERIAL / ID / NOMBRE / UBICACIÓN + FILTRADORES */}
      <div className="rounded-xl bg-[#131A2A] border border-slate-800 p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative md:col-span-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por serial, ID, nombre o ubicación..."
            className="w-full rounded-lg bg-slate-950 border border-slate-800 pl-9 pr-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#F4B5BD] shrink-0" />
          <select
            value={filtroCategoria}
            onChange={(e) => setFiltroCategoria(e.target.value)}
            className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs font-mono text-white focus:border-[#F4B5BD] focus:outline-none cursor-pointer"
          >
            <option value="TODAS" className="bg-slate-900">
              Todas las categorías
            </option>
            {CATEGORIAS.map((cat) => (
              <option key={cat} value={cat} className="bg-slate-900">
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Gauge className="w-4 h-4 text-[#F4B5BD] shrink-0" />
          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs font-mono text-white focus:border-[#F4B5BD] focus:outline-none cursor-pointer"
          >
            <option value="TODOS" className="bg-slate-900">
              Todos los estados
            </option>
            <option value="OPERATIVO" className="bg-slate-900">
              Operativo
            </option>
            <option value="PREVENTIVO" className="bg-slate-900">
              Preventivo
            </option>
            <option value="CRITICO" className="bg-slate-900">
              Crítico
            </option>
          </select>
        </div>
      </div>

      {/* LISTA DE MAQUINARIAS */}
      <div className="space-y-4">
        {maquinasFiltradas.length === 0 ? (
          <div className="rounded-xl bg-[#131A2A] border border-slate-800 p-8 text-center text-sm font-mono text-slate-400">
            No se encontraron maquinarias con ese serial o criterio de búsqueda.
          </div>
        ) : (
          maquinasFiltradas.map((maq) => {
            const esCritico = maq.estado === 'CRITICO';
            const esPreventivo = maq.estado === 'PREVENTIVO';
            const totalEventos = historial.filter(
              (r) => r.maquinaId === maq.id
            ).length;
            const infoFecha = calcularEstadoFecha(maq.fechaProximoMantenimiento);

            return (
              <div
                key={maq.id}
                onClick={() => setMaquinaDetalleId(maq.id)}
                className={`rounded-xl bg-[#131A2A] border p-5 space-y-4 transition cursor-pointer hover:border-[#F4B5BD]/70 ${
                  esCritico
                    ? 'border-red-500/80'
                    : esPreventivo
                    ? 'border-amber-500/50'
                    : 'border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-950 text-[#F4B5BD] border border-slate-800 font-bold">
                        {maq.id}
                      </span>
                      {maq.serial && (
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-200 border border-slate-700">
                          S/N: <strong>{maq.serial}</strong>
                        </span>
                      )}
                      <span className="text-xs font-mono text-slate-400">
                        {maq.categoria}
                      </span>
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {maq.ubicacion}
                      </span>
                    </div>
                    <h4 className="text-base font-bold text-white mt-1">
                      {maq.nombre}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-slate-300">
                      {totalEventos} {totalEventos === 1 ? 'evento' : 'eventos'}
                    </span>
                    <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950 border border-slate-800">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          esCritico
                            ? 'bg-red-500 animate-alerta-roja'
                            : esPreventivo
                            ? 'bg-amber-400 animate-alerta-ambar'
                            : 'bg-emerald-400 shadow-[0_0_8px_#10b981]'
                        }`}
                      />
                      <span
                        className={`text-[11px] font-mono font-bold ${
                          esCritico
                            ? 'text-red-400'
                            : esPreventivo
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {maq.estado}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 text-xs font-mono text-slate-300 bg-slate-950/60 border border-slate-800/80 rounded-lg px-3.5 py-2.5">
                  <span>
                    Contador actual:{' '}
                    <strong className="text-white">
                      {Number(maq.horometroActual).toLocaleString()}
                    </strong>
                  </span>
                  <span>
                    Próx. servicio:{' '}
                    <strong className="text-[#F4B5BD]">
                      {Number(maq.proximoMantenimiento).toLocaleString()}
                    </strong>
                  </span>
                  {maq.fechaProximoMantenimiento && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#F4B5BD]" />
                      Próx. fecha:{' '}
                      <strong
                        className={
                          infoFecha?.vencida
                            ? 'text-red-400'
                            : infoFecha?.proxima
                            ? 'text-amber-400'
                            : 'text-white'
                        }
                      >
                        {maq.fechaProximoMantenimiento}
                      </strong>
                    </span>
                  )}
                  <span className="text-[#F4B5BD] ml-auto">
                    Clic para ver detalle e historial →
                  </span>
                </div>

                <div
                  className="pt-2 border-t border-slate-800/80"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-mono text-slate-400 flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-[#F4B5BD]" />
                      PERSONAL ASIGNADO (Supervisores e Inspectores de Campo):
                    </span>
                    {!permisos.puedeAsignarUsuarios && (
                      <span className="text-[11px] font-mono text-slate-500">
                        Solo lectura
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {personalOperativo.map((usr) => {
                      const asignado = (maq.usuariosAsignados || []).includes(
                        usr.id
                      );
                      return (
                        <button
                          key={usr.id}
                          type="button"
                          disabled={!permisos.puedeAsignarUsuarios}
                          onClick={() =>
                            onToggleAsignacionUsuario(maq.id, usr.id)
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition ${
                            asignado
                              ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-300 font-semibold'
                              : 'bg-slate-950 border-slate-800 text-slate-500'
                          } ${
                            permisos.puedeAsignarUsuarios
                              ? 'cursor-pointer hover:border-slate-500'
                              : 'cursor-default opacity-80'
                          }`}
                        >
                          {asignado ? '● ' : '○ '}
                          {usr.nombre}{' '}
                          <span className="opacity-75">
                            ({ETIQUETA_ROL[usr.rol]})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}