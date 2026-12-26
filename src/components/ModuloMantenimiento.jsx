import React, { useState, useEffect } from 'react';
import {
  Wrench,
  PlusCircle,
  Sliders,
  History,
  DollarSign,
  WifiOff,
  Lock
} from 'lucide-react';
import { ETIQUETA_ROL } from '../data/omenData';

export default function ModuloMantenimiento({
  flota,
  historial,
  camposAdaptables,
  usuarioActual,
  permisos,
  enLinea,
  maquinaPreseleccionadaId,
  onGuardarRegistro,
  onToggleCampo,
  onAgregarCampoPersonalizado
}) {
  const [maquinaId, setMaquinaId] = useState(
    maquinaPreseleccionadaId || flota[0]?.id || ''
  );
  const [tipo, setTipo] = useState('INSPECCION'); // INSPECCION | PREVENTIVO | CORRECTIVO | FALLA_CRITICA
  const [estadoResultante, setEstadoResultante] = useState('OPERATIVO'); // OPERATIVO | PREVENTIVO | CRITICO
  const [horometro, setHorometro] = useState('');
  const [nuevoProximoMant, setNuevoProximoMant] = useState('');
  const [repuestos, setRepuestos] = useState('');
  const [costo, setCosto] = useState('');
  const [observacion, setObservacion] = useState('');
  const [valoresExtra, setValoresExtra] = useState({});

  // Panel adaptable (Admin) para activar/desactivar o crear campos extra
  const [mostrarAdaptador, setMostrarAdaptador] = useState(false);
  const [nombreNuevoCampo, setNombreNuevoCampo] = useState('');
  const [tipoNuevoCampo, setTipoNuevoCampo] = useState('texto');

  // Filtro de historial
  const [filtroMaquina, setFiltroMaquina] = useState('TODAS');
  const [avisoLocal, setAvisoLocal] = useState('');

  useEffect(() => {
    if (maquinaPreseleccionadaId) {
      setMaquinaId(maquinaPreseleccionadaId);
    }
  }, [maquinaPreseleccionadaId]);

  // Autocompletar horómetro sugerido cuando cambia la máquina elegida
  useEffect(() => {
    const eq = flota.find((m) => m.id === maquinaId);
    if (eq) {
      setHorometro(String(eq.horometroActual || ''));
    }
  }, [maquinaId, flota]);

  const camposActivos = camposAdaptables.filter((c) => c.activo);

  const cambiarValorExtra = (campoId, valor) => {
    setValoresExtra((prev) => ({
      ...prev,
      [campoId]: valor
    }));
  };

  const manejarCrearCampo = (e) => {
    e.preventDefault();
    if (!permisos.puedeConfigurarCampos || !nombreNuevoCampo.trim()) return;
    onAgregarCampoPersonalizado(nombreNuevoCampo.trim(), tipoNuevoCampo);
    setNombreNuevoCampo('');
    setTipoNuevoCampo('texto');
  };

  const manejarSubmit = (e) => {
    e.preventDefault();
    const unidad = flota.find((m) => m.id === maquinaId);
    if (!unidad) return;

    // Si es Inspector de Campo y quiere marcar OPERATIVO tras una falla crítica, avisamos restricción
    if (unidad.estado === 'CRITICO' && estadoResultante === 'OPERATIVO' && !permisos.puedeLiberarUnidad) {
      setAvisoLocal(
        'Un Inspector de Campo puede reportar fallas o preventivos, pero solo un Supervisor o Admin puede liberar una unidad crítica a OPERATIVO.'
      );
      setTimeout(() => setAvisoLocal(''), 3500);
      return;
    }

    const horoNum =
      horometro !== '' ? Number(horometro) : Number(unidad.horometroActual) || 0;
    const costoNum = costo !== '' ? Number(costo) : 0;
    const proxMantNum =
      nuevoProximoMant !== '' ? Number(nuevoProximoMant) : null;

    // Armar objeto solo con los valores de campos activos que tengan contenido
    const extraGuardado = {};
    camposActivos.forEach((campo) => {
      if (campo.id === 'repuestos' || campo.id === 'costo') return;
      const val = valoresExtra[campo.id];
      if (val !== undefined && String(val).trim() !== '') {
        extraGuardado[campo.id] = val;
      }
    });

    const nuevoRegistro = {
      id: `REG-${Math.floor(100 + Math.random() * 900)}`,
      maquinaId: unidad.id,
      maquinaNombre: unidad.nombre,
      tipo,
      estadoResultante,
      horometro: horoNum,
      nuevoProximoMant: proxMantNum,
      repuestos: repuestos.trim() || 'Ninguno registrado',
      costo: costoNum,
      observacion:
        observacion.trim() ||
        `Registro de ${tipo.toLowerCase()} en ${unidad.nombre}.`,
      reportadoPor: usuarioActual.nombre,
      rolReportador: usuarioActual.rol,
      fecha: 'Ahora mismo',
      offlineGuardado: !enLinea,
      datosExtra: extraGuardado
    };

    onGuardarRegistro(nuevoRegistro, unidad.id);

    // Limpiar campos del formulario manteniendo máquina y su nuevo horómetro
    setRepuestos('');
    setCosto('');
    setNuevoProximoMant('');
    setObservacion('');
    setValoresExtra({});
  };

  const historialFiltrado =
    filtroMaquina === 'TODAS'
      ? historial
      : historial.filter((r) => r.maquinaId === filtroMaquina);

  const costoTotalVisible = historialFiltrado.reduce(
    (acc, item) => acc + (Number(item.costo) || 0),
    0
  );

  return (
    <section className="space-y-6">
      {/* ENCABEZADO + BOTÓN ADAPTAR CAMPOS */}
      <div className="rounded-xl bg-[#131A2A] border border-slate-800 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-slate-950 border border-[#F4B5BD]/50 flex items-center justify-center">
            <Wrench className="w-5 h-5 text-[#F4B5BD]" />
          </div>
          <div>
            <h2 className="text-base font-mono font-bold uppercase tracking-wider text-white">
              Registro de Inspección y Mantenimiento
            </h2>
            <p className="text-xs text-slate-400">
              Captura horómetro, repuestos, costos y estado con estructura adaptable por cliente.
            </p>
          </div>
        </div>

        {permisos.puedeConfigurarCampos && (
          <button
            type="button"
            onClick={() => setMostrarAdaptador(!mostrarAdaptador)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-950 hover:bg-slate-900 border border-[#F4B5BD]/50 text-[#F4B5BD] font-mono text-xs font-bold uppercase tracking-wider cursor-pointer transition"
          >
            <Sliders className="w-4 h-4" />
            {mostrarAdaptador ? 'Ocultar Adaptador' : 'Adaptar Campos'}
          </button>
        )}
      </div>

      {/* PANEL ADAPTABLE DE CAMPOS (PARA ADMIN) */}
      {mostrarAdaptador && permisos.puedeConfigurarCampos && (
        <div className="rounded-xl bg-[#131A2A] border border-[#F4B5BD]/50 p-5 space-y-4">
          <div className="border-b border-slate-800 pb-2">
            <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-[#F4B5BD]">
              Configuración Adaptable de Campos del Registro
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Activa o desactiva campos según lo que necesite cada empresa, o agrega un campo nuevo.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {camposAdaptables.map((campo) => (
              <button
                key={campo.id}
                type="button"
                onClick={() => onToggleCampo(campo.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition cursor-pointer ${
                  campo.activo
                    ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-300 font-bold'
                    : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'
                }`}
              >
                {campo.activo ? '✓ ' : '+ '}
                {campo.etiqueta}
              </button>
            ))}
          </div>

          {/* Crear campo extra personalizado */}
          <form
            onSubmit={manejarCrearCampo}
            className="pt-3 border-t border-slate-800 flex flex-wrap items-end gap-3"
          >
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Nuevo Campo Personalizado
              </label>
              <input
                type="text"
                value={nombreNuevoCampo}
                onChange={(e) => setNombreNuevoCampo(e.target.value)}
                placeholder="Ej. Orden de Trabajo (OT) o Presión Aceite"
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Tipo de Dato
              </label>
              <select
                value={tipoNuevoCampo}
                onChange={(e) => setTipoNuevoCampo(e.target.value)}
                className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
              >
                <option value="texto" className="bg-slate-900">
                  Texto
                </option>
                <option value="numero" className="bg-slate-900">
                  Numérico
                </option>
              </select>
            </div>

            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#F4B5BD] text-slate-950 font-mono text-xs font-bold uppercase tracking-wider hover:opacity-90 cursor-pointer"
            >
              Añadir Campo
            </button>
          </form>
        </div>
      )}

      {avisoLocal && (
        <div className="rounded-lg border border-amber-500/60 bg-amber-950/50 px-4 py-3 text-xs font-mono text-amber-200 flex items-center gap-2">
          <Lock className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{avisoLocal}</span>
        </div>
      )}

      {/* FORMULARIO DE REGISTRO + HISTORIAL */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* FORMULARIO (2 columnas en desktop) */}
        <form
          onSubmit={manejarSubmit}
          className="lg:col-span-2 rounded-xl bg-[#131A2A] border border-slate-800 p-5 space-y-4 h-fit"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-[#F4B5BD]" />
              Nuevo Registro
            </h3>
            {!enLinea && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-500/50">
                MODO OFFLINE
              </span>
            )}
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1">
              Unidad / Maquinaria *
            </label>
            <select
              value={maquinaId}
              onChange={(e) => setMaquinaId(e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
              required
            >
              {flota.map((m) => (
                <option key={m.id} value={m.id} className="bg-slate-900">
                  {m.id} — {m.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Tipo de Evento
              </label>
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs font-mono text-white focus:border-[#F4B5BD] focus:outline-none"
              >
                <option value="INSPECCION" className="bg-slate-900">
                  Inspección
                </option>
                <option value="PREVENTIVO" className="bg-slate-900">
                  Mant. Preventivo
                </option>
                <option value="CORRECTIVO" className="bg-slate-900">
                  Mant. Correctivo
                </option>
                <option value="FALLA_CRITICA" className="bg-slate-900">
                  Falla Crítica
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Estado del Equipo
              </label>
              <select
                value={estadoResultante}
                onChange={(e) => setEstadoResultante(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs font-mono text-white focus:border-[#F4B5BD] focus:outline-none"
              >
                <option value="OPERATIVO" className="bg-slate-900">
                  OPERATIVO (Verde)
                </option>
                <option value="PREVENTIVO" className="bg-slate-900">
                  PREVENTIVO (Ámbar)
                </option>
                <option value="CRITICO" className="bg-slate-900">
                  CRITICO (Rojo Parpadeante)
                </option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Horómetro / Km Actual *
              </label>
              <input
                type="number"
                value={horometro}
                onChange={(e) => setHorometro(e.target.value)}
                placeholder="Ej. 5010"
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Nuevo Próx. Mant. (Opcional)
              </label>
              <input
                type="number"
                value={nuevoProximoMant}
                onChange={(e) => setNuevoProximoMant(e.target.value)}
                placeholder="Ej. 5500"
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
              />
            </div>
          </div>

          {/* Repuestos si está activo */}
          {camposAdaptables.find((c) => c.id === 'repuestos')?.activo && (
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Repuestos / Insumos Utilizados
              </label>
              <input
                type="text"
                value={repuestos}
                onChange={(e) => setRepuestos(e.target.value)}
                placeholder="Ej. Filtro de aceite, manguera hidráulica..."
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
              />
            </div>
          )}

          {/* Costo si está activo */}
          {camposAdaptables.find((c) => c.id === 'costo')?.activo && (
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Costo Estimado / Real ($ USD)
              </label>
              <input
                type="number"
                step="0.01"
                value={costo}
                onChange={(e) => setCosto(e.target.value)}
                placeholder="Ej. 250"
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
              />
            </div>
          )}

          {/* Campos extra dinámicos activados */}
          {camposActivos
            .filter((c) => c.id !== 'repuestos' && c.id !== 'costo')
            .map((campo) => (
              <div key={campo.id}>
                <label className="block text-xs font-mono text-[#F4B5BD] mb-1">
                  {campo.etiqueta}
                </label>
                <input
                  type={campo.tipo === 'numero' ? 'number' : 'text'}
                  value={valoresExtra[campo.id] || ''}
                  onChange={(e) => cambiarValorExtra(campo.id, e.target.value)}
                  placeholder={campo.placeholder || 'Completar dato...'}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
                />
              </div>
            ))}

          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1">
              Observaciones / Diagnóstico
            </label>
            <textarea
              rows={3}
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
              placeholder="Detalle técnico de la inspección o trabajo realizado..."
              className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#F4B5BD] text-slate-950 font-mono text-xs font-bold uppercase tracking-wider hover:opacity-90 transition cursor-pointer"
          >
            Guardar Registro
          </button>
        </form>

        {/* HISTORIAL DE REGISTROS (3 columnas en desktop) */}
        <div className="lg:col-span-3 rounded-xl bg-[#131A2A] border border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#F4B5BD]" />
              <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-white">
                Historial de Intervenciones ({historialFiltrado.length})
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {camposAdaptables.find((c) => c.id === 'costo')?.activo && (
                <span className="text-xs font-mono px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-emerald-400 flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5" />
                  Total: ${costoTotalVisible.toLocaleString()}
                </span>
              )}

              <select
                value={filtroMaquina}
                onChange={(e) => setFiltroMaquina(e.target.value)}
                className="rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1 text-xs font-mono text-white focus:border-[#F4B5BD] focus:outline-none cursor-pointer"
              >
                <option value="TODAS" className="bg-slate-900">
                  Todas las máquinas
                </option>
                {flota.map((m) => (
                  <option key={m.id} value={m.id} className="bg-slate-900">
                    {m.id} — {m.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            {historialFiltrado.length === 0 ? (
              <p className="text-xs font-mono text-slate-500 py-6 text-center">
                No hay registros de inspección o mantenimiento para este filtro.
              </p>
            ) : (
              historialFiltrado.map((reg) => {
                const esCritico = reg.estadoResultante === 'CRITICO';
                const esPreventivo = reg.estadoResultante === 'PREVENTIVO';

                return (
                  <div
                    key={reg.id}
                    className={`rounded-lg bg-slate-950/80 border p-4 space-y-2 ${
                      esCritico ? 'border-red-500/60' : 'border-slate-800'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-[#F4B5BD]">
                          {reg.maquinaId}
                        </span>
                        <span className="text-sm font-bold text-white">
                          {reg.maquinaNombre}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700">
                          {reg.tipo}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {reg.offlineGuardado && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-500/40 flex items-center gap-1">
                            <WifiOff className="w-3 h-3" />
                            OFFLINE
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                            esCritico
                              ? 'bg-red-950 text-red-400'
                              : esPreventivo
                              ? 'bg-amber-950 text-amber-400'
                              : 'bg-emerald-950 text-emerald-400'
                          }`}
                        >
                          {reg.estadoResultante}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300">{reg.observacion}</p>

                    <div className="flex flex-wrap gap-4 text-[11px] font-mono text-slate-400 pt-1">
                      <span>
                        Contador: <strong className="text-white">{Number(reg.horometro).toLocaleString()}</strong>
                      </span>
                      {camposAdaptables.find((c) => c.id === 'repuestos')?.activo && (
                        <span>
                          Repuestos: <strong className="text-slate-200">{reg.repuestos}</strong>
                        </span>
                      )}
                      {camposAdaptables.find((c) => c.id === 'costo')?.activo && (
                        <span>
                          Costo: <strong className="text-emerald-400">${Number(reg.costo || 0).toLocaleString()}</strong>
                        </span>
                      )}
                    </div>

                    {/* Valores de otros campos adaptables guardados */}
                    {reg.datosExtra && Object.keys(reg.datosExtra).length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {Object.entries(reg.datosExtra).map(([clave, valor]) => {
                          const defCampo = camposAdaptables.find((c) => c.id === clave);
                          if (defCampo && !defCampo.activo) return null;
                          return (
                            <span
                              key={clave}
                              className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#131A2A] border border-slate-800 text-slate-300"
                            >
                              {defCampo?.etiqueta || clave}: <strong>{String(valor)}</strong>
                            </span>
                          );
                        })}
                      </div>
                    )}

                    <div className="text-[11px] font-mono text-slate-500 pt-1 flex items-center justify-between">
                      <span>
                        Por: {reg.reportadoPor} ({ETIQUETA_ROL[reg.rolReportador] || reg.rolReportador})
                      </span>
                      <span>{reg.fecha}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}