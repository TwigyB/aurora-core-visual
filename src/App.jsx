import React, { useState, useEffect } from 'react';

import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Wifi,
  WifiOff,
  RefreshCw,
  Wrench,
  Gauge,
  ShieldAlert,
  Cpu,
  Users,
  UserPlus,
  LayoutDashboard,
  Lock,
  Truck,
  ClipboardCheck
} from 'lucide-react';
import {
  FLOTA_INICIAL,
  HISTORIAL_INICIAL,
  CAMPOS_ADAPTABLES_INICIALES,
  USUARIOS_INICIALES,
  ETIQUETA_ROL,
  PERMISOS_POR_ROL
} from './data/omenData';
import ModuloMaquinaria from './components/ModuloMaquinaria';
import ModuloMantenimiento from './components/ModuloMantenimiento';

function evaluarAlertasAutomaticas(listaFlota) {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  return listaFlota.map((unidad) => {
    if (unidad.estado === 'CRITICO') return unidad;

    let motivoPreventivo = null;

    if (unidad.fechaProximoMantenimiento) {
      const fechaObj = new Date(`${unidad.fechaProximoMantenimiento}T00:00:00`);
      if (!Number.isNaN(fechaObj.getTime())) {
        const diffDias = Math.round((fechaObj - hoy) / (1000 * 60 * 60 * 24));
        if (diffDias < 0) {
          motivoPreventivo = `ALERTA AUTOMÁTICA: Revisión preventiva vencida hace ${Math.abs(
            diffDias
          )} ${Math.abs(diffDias) === 1 ? 'día' : 'días'} (${unidad.fechaProximoMantenimiento})`;
        } else if (diffDias <= 5) {
          motivoPreventivo =
            diffDias === 0
              ? `ALERTA AUTOMÁTICA: Revisión preventiva programada para HOY (${unidad.fechaProximoMantenimiento})`
              : `ALERTA AUTOMÁTICA: Revisión preventiva próxima en ${diffDias} ${
                  diffDias === 1 ? 'día' : 'días'
                } (${unidad.fechaProximoMantenimiento})`;
        }
      }
    }

    const horo = Number(unidad.horometroActual) || 0;
    const prox = Number(unidad.proximoMantenimiento) || 0;
    if (!motivoPreventivo && prox > 0 && horo >= prox * 0.95) {
      const restante = Math.max(0, prox - horo);
      motivoPreventivo =
        restante === 0
          ? `ALERTA AUTOMÁTICA: Contador alcanzó el límite de mantenimiento (${prox.toLocaleString()} hrs/km)`
          : `ALERTA AUTOMÁTICA: A ${restante.toLocaleString()} hrs/km del mantenimiento programado (${prox.toLocaleString()})`;
    }

    if (motivoPreventivo && unidad.estado === 'OPERATIVO') {
      return {
        ...unidad,
        estado: 'PREVENTIVO',
        fallaReportada: motivoPreventivo
      };
    }

    return unidad;
  });
}

export default function App() {
  const [flota, setFlota] = useState(() => {
    const guardado = localStorage.getItem('omen_core_flota');
    const base = guardado ? JSON.parse(guardado) : FLOTA_INICIAL;
    return evaluarAlertasAutomaticas(base);
  });

  const [historial, setHistorial] = useState(() => {
    const guardado = localStorage.getItem('omen_core_historial');
    return guardado ? JSON.parse(guardado) : HISTORIAL_INICIAL;
  });

  const [camposAdaptables, setCamposAdaptables] = useState(() => {
    const guardado = localStorage.getItem('omen_core_campos_adaptables');
    return guardado ? JSON.parse(guardado) : CAMPOS_ADAPTABLES_INICIALES;
  });

  const [usuarios, setUsuarios] = useState(() => {
    const guardado = localStorage.getItem('omen_core_usuarios');
    return guardado ? JSON.parse(guardado) : USUARIOS_INICIALES;
  });

  const [usuarioActualId, setUsuarioActualId] = useState('USR-01');
  const usuarioActual =
    usuarios.find((u) => u.id === usuarioActualId) || usuarios[0];

  const permisos =
    PERMISOS_POR_ROL[usuarioActual?.rol] || PERMISOS_POR_ROL.INSPECTOR_CAMPO;

  const [vistaActiva, setVistaActiva] = useState('CONSOLA');
  const [maquinaSeleccionadaMantId, setMaquinaSeleccionadaMantId] = useState('');
  const [enLinea, setEnLinea] = useState(true);
  const [pendientesSync, setPendientesSync] = useState(0);
  const [sincronizando, setSincronizando] = useState(false);
  const [filtroEstado, setFiltroEstado] = useState('TODOS');
  const [avisoPermiso, setAvisoPermiso] = useState('');

  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoUsuario, setNuevoUsuario] = useState('');
  const [nuevoRol, setNuevoRol] = useState('INSPECTOR_CAMPO');
  const [nuevaArea, setNuevaArea] = useState('');

  useEffect(() => {
    localStorage.setItem('omen_core_flota', JSON.stringify(flota));
  }, [flota]);

  useEffect(() => {
    localStorage.setItem('omen_core_historial', JSON.stringify(historial));
  }, [historial]);

  useEffect(() => {
    localStorage.setItem(
      'omen_core_campos_adaptables',
      JSON.stringify(camposAdaptables)
    );
  }, [camposAdaptables]);

  useEffect(() => {
    localStorage.setItem('omen_core_usuarios', JSON.stringify(usuarios));
  }, [usuarios]);

  useEffect(() => {
    if (!permisos.puedeGestionarUsuarios && vistaActiva === 'USUARIOS') {
      setVistaActiva('CONSOLA');
    }
  }, [permisos.puedeGestionarUsuarios, vistaActiva]);

  const mostrarAviso = (mensaje) => {
    setAvisoPermiso(mensaje);
    setTimeout(() => setAvisoPermiso(''), 3400);
  };

  const flotaVisibleUsuario = permisos.puedeVerTodasLasMaquinas
    ? flota
    : flota.filter((u) => (u.usuariosAsignados || []).includes(usuarioActual.id));

  const totalCriticos = flotaVisibleUsuario.filter((u) => u.estado === 'CRITICO').length;
  const totalPreventivos = flotaVisibleUsuario.filter((u) => u.estado === 'PREVENTIVO').length;
  const totalOperativos = flotaVisibleUsuario.filter((u) => u.estado === 'OPERATIVO').length;

  const agregarMaquina = (nuevaMaquina) => {
    if (!permisos.puedeAgregarMaquina) {
      mostrarAviso('No tienes permiso para agregar maquinaria.');
      return;
    }
    setFlota((prev) => evaluarAlertasAutomaticas([nuevaMaquina, ...prev]));
    if (!enLinea) {
      setPendientesSync((c) => c + 1);
    }
  };

  const toggleAsignacionUsuario = (maquinaId, userId) => {
    if (!permisos.puedeAsignarUsuarios) {
      mostrarAviso('Solo un Admin o Supervisor puede asignar usuarios a una máquina.');
      return;
    }

    setFlota((prev) =>
      prev.map((maq) => {
        if (maq.id !== maquinaId) return maq;
        const actuales = maq.usuariosAsignados || [];
        const yaAsignado = actuales.includes(userId);
        return {
          ...maq,
          usuariosAsignados: yaAsignado
            ? actuales.filter((id) => id !== userId)
            : [...actuales, userId]
        };
      })
    );
  };

  const guardarRegistroMantenimiento = (nuevoRegistro, maquinaId) => {
    setHistorial((prev) => [nuevoRegistro, ...prev]);

    setFlota((prev) =>
      evaluarAlertasAutomaticas(
        prev.map((unidad) => {
          if (unidad.id !== maquinaId) return unidad;
          const horoActualizado = Math.max(
            Number(unidad.horometroActual) || 0,
            Number(nuevoRegistro.horometro) || 0
          );
          return {
            ...unidad,
            horometroActual: horoActualizado,
            proximoMantenimiento:
              nuevoRegistro.nuevoProximoMant !== null &&
              nuevoRegistro.nuevoProximoMant !== undefined
                ? nuevoRegistro.nuevoProximoMant
                : unidad.proximoMantenimiento,
            fechaProximoMantenimiento:
              nuevoRegistro.nuevaFechaProximoMant ||
              unidad.fechaProximoMantenimiento,
            estado: nuevoRegistro.estadoResultante,
            fallaReportada: nuevoRegistro.observacion,
            ultimaLectura: 'Ahora mismo'
          };
        })
      )
    );

    if (!enLinea) {
      setPendientesSync((c) => c + 1);
    }
  };

  const toggleCampoAdaptable = (campoId) => {
    if (!permisos.puedeConfigurarCampos) return;
    setCamposAdaptables((prev) =>
      prev.map((c) => (c.id === campoId ? { ...c, activo: !c.activo } : c))
    );
  };

  const agregarCampoPersonalizado = (etiqueta, tipo) => {
    if (!permisos.puedeConfigurarCampos) return;
    const slug = etiqueta
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    const idUnico = `${slug || 'campo'}_${Date.now().toString().slice(-4)}`;

    setCamposAdaptables((prev) => [
      ...prev,
      {
        id: idUnico,
        etiqueta,
        activo: true,
        tipo,
        placeholder: `Ingresar ${etiqueta.toLowerCase()}...`
      }
    ]);
  };

  const abrirRegistroDeUnidad = (idUnidad) => {
    setMaquinaSeleccionadaMantId(idUnidad);
    setVistaActiva('MANTENIMIENTO');
  };

  const reportarFalla = (id) => {
    if (!permisos.puedeReportarFalla) {
      mostrarAviso('No tienes permiso para reportar fallas.');
      return;
    }

    const unidad = flota.find((u) => u.id === id);
    const observacion = `ALERTA DE INSPECCIÓN (${usuarioActual.nombre} - ${ETIQUETA_ROL[usuarioActual.rol]}): Falla crítica reportada`;

    setFlota((prev) =>
      prev.map((u) =>
        u.id === id
          ? {
              ...u,
              estado: 'CRITICO',
              fallaReportada: observacion,
              ultimaLectura: 'Ahora mismo'
            }
          : u
      )
    );

    if (unidad) {
      setHistorial((prev) => [
        {
          id: `REG-${Math.floor(100 + Math.random() * 900)}`,
          maquinaId: unidad.id,
          maquinaNombre: unidad.nombre,
          tipo: 'FALLA_CRITICA',
          estadoResultante: 'CRITICO',
          horometro: unidad.horometroActual,
          repuestos: 'Pendiente por diagnóstico',
          costo: 0,
          observacion,
          reportadoPor: usuarioActual.nombre,
          rolReportador: usuarioActual.rol,
          fecha: 'Ahora mismo',
          offlineGuardado: !enLinea,
          datosExtra: {}
        },
        ...prev
      ]);
    }

    if (!enLinea) {
      setPendientesSync((c) => c + 1);
    }
  };

  const liberarUnidad = (id) => {
    if (!permisos.puedeLiberarUnidad) {
      mostrarAviso(
        'Acceso restringido: Solo un Supervisor o Admin puede liberar/normalizar una unidad.'
      );
      return;
    }

    const unidad = flota.find((u) => u.id === id);
    const observacion = `Liberada por ${usuarioActual.nombre} (${ETIQUETA_ROL[usuarioActual.rol]}) — Operativa`;

    setFlota((prev) =>
      prev.map((u) =>
        u.id === id
          ? {
              ...u,
              estado: 'OPERATIVO',
              fallaReportada: observacion,
              ultimaLectura: 'Ahora mismo'
            }
          : u
      )
    );

    if (unidad) {
      setHistorial((prev) => [
        {
          id: `REG-${Math.floor(100 + Math.random() * 900)}`,
          maquinaId: unidad.id,
          maquinaNombre: unidad.nombre,
          tipo: 'INSPECCION',
          estadoResultante: 'OPERATIVO',
          horometro: unidad.horometroActual,
          repuestos: 'Ninguno registrado',
          costo: 0,
          observacion,
          reportadoPor: usuarioActual.nombre,
          rolReportador: usuarioActual.rol,
          fecha: 'Ahora mismo',
          offlineGuardado: !enLinea,
          datosExtra: {}
        },
        ...prev
      ]);
    }

    if (!enLinea) {
      setPendientesSync((c) => c + 1);
    }
  };

  const ejecutarSincronizacion = () => {
    if (!enLinea || pendientesSync === 0) return;
    setSincronizando(true);
    setTimeout(() => {
      setPendientesSync(0);
      setSincronizando(false);
    }, 1200);
  };

  const crearUsuario = (e) => {
    e.preventDefault();
    if (!permisos.puedeGestionarUsuarios) {
      mostrarAviso('Solo un Admin puede crear usuarios.');
      return;
    }
    if (!nuevoNombre.trim() || !nuevoUsuario.trim()) return;

    const cleanUser = nuevoUsuario.trim().toLowerCase().replace(/\s+/g, '.');
    const nuevoRegistro = {
      id: `USR-0${usuarios.length + 1}`,
      nombre: nuevoNombre.trim(),
      usuario: cleanUser,
      rol: nuevoRol,
      area: nuevaArea.trim() || 'Operaciones Generales',
      activo: true
    };

    setUsuarios((prev) => [...prev, nuevoRegistro]);
    setNuevoNombre('');
    setNuevoUsuario('');
    setNuevaArea('');
    setNuevoRol('INSPECTOR_CAMPO');
  };

  const alternarEstadoUsuario = (id) => {
    if (!permisos.puedeGestionarUsuarios) return;
    if (id === usuarioActual.id) {
      mostrarAviso('No puedes desactivar tu propio usuario activo.');
      return;
    }
    setUsuarios((prev) =>
      prev.map((u) => (u.id === id ? { ...u, activo: !u.activo } : u))
    );
  };

  const flotaFiltrada =
    filtroEstado === 'TODOS'
      ? flotaVisibleUsuario
      : flotaVisibleUsuario.filter((u) => u.estado === filtroEstado);

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 pb-12">
      {/* BARRA SUPERIOR */}
      <header className="border-b border-slate-800 bg-[#131A2A]/95 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-950 border border-[#F4B5BD]/60 flex items-center justify-center shadow-[0_0_15px_rgba(244,181,189,0.2)]">
              <Cpu className="w-6 h-6 text-[#F4B5BD]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-widest uppercase text-white">
                  AURORA <span className="text-[#F4B5BD]">CORE</span>
                </h1>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700">
                  PZO INDUSTRIAL
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono">
                CONTROL DE FLOTA, MAQUINARIA Y MANTENIMIENTO PREVENTIVO
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5">
              <span className="text-[11px] font-mono text-slate-400">ROL ACTIVO:</span>
              <select
                value={usuarioActualId}
                onChange={(e) => setUsuarioActualId(e.target.value)}
                className="bg-transparent text-xs font-mono font-bold text-[#F4B5BD] focus:outline-none cursor-pointer"
              >
                {usuarios
                  .filter((u) => u.activo)
                  .map((u) => (
                    <option key={u.id} value={u.id} className="bg-slate-900 text-white">
                      {u.nombre} ({ETIQUETA_ROL[u.rol]})
                    </option>
                  ))}
              </select>
            </div>

            <button
              onClick={() => setEnLinea(!enLinea)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-mono font-semibold transition cursor-pointer ${
                enLinea
                  ? 'bg-emerald-950/50 border-emerald-500/50 text-emerald-400 hover:bg-emerald-900/40'
                  : 'bg-amber-950/70 border-amber-500 text-amber-300 animate-alerta-ambar'
              }`}
            >
              {enLinea ? (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                  <Wifi className="w-4 h-4" />
                  EN LÍNEA
                </>
              ) : (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <WifiOff className="w-4 h-4" />
                  SIN SEÑAL (OFFLINE)
                </>
              )}
            </button>

            {pendientesSync > 0 && (
              <button
                onClick={ejecutarSincronizacion}
                disabled={!enLinea || sincronizando}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-mono font-bold transition ${
                  enLinea
                    ? 'bg-[#F4B5BD] text-slate-950 border-[#F4B5BD] hover:opacity-90 cursor-pointer'
                    : 'bg-slate-800 text-slate-400 border-slate-700 cursor-not-allowed'
                }`}
              >
                <RefreshCw className={`w-4 h-4 ${sincronizando ? 'animate-spin' : ''}`} />
                {sincronizando ? 'SINCRONIZANDO...' : `SYNC (${pendientesSync})`}
              </button>
            )}
          </div>
        </div>

        {/* NAVEGACIÓN PRINCIPAL */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-2.5 flex flex-wrap items-center gap-2">
          <button
            onClick={() => setVistaActiva('CONSOLA')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold border transition cursor-pointer ${
              vistaActiva === 'CONSOLA'
                ? 'bg-slate-900 text-white border-[#F4B5BD]/60'
                : 'bg-transparent text-slate-400 border-transparent hover:text-slate-200'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-[#F4B5BD]" />
            CONSOLA DE REACTOR
          </button>

          <button
            onClick={() => setVistaActiva('MAQUINARIA')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold border transition cursor-pointer ${
              vistaActiva === 'MAQUINARIA'
                ? 'bg-slate-900 text-white border-[#F4B5BD]/60'
                : 'bg-transparent text-slate-400 border-transparent hover:text-slate-200'
            }`}
          >
            <Truck className="w-3.5 h-3.5 text-[#F4B5BD]" />
            MAQUINARIA ({flotaVisibleUsuario.length})
          </button>

          <button
            onClick={() => setVistaActiva('MANTENIMIENTO')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold border transition cursor-pointer ${
              vistaActiva === 'MANTENIMIENTO'
                ? 'bg-slate-900 text-white border-[#F4B5BD]/60'
                : 'bg-transparent text-slate-400 border-transparent hover:text-slate-200'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-[#F4B5BD]" />
            MANTENIMIENTO ({historial.length})
          </button>

          {permisos.puedeGestionarUsuarios && (
            <button
              onClick={() => setVistaActiva('USUARIOS')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold border transition cursor-pointer ${
                vistaActiva === 'USUARIOS'
                  ? 'bg-slate-900 text-white border-[#F4B5BD]/60'
                  : 'bg-transparent text-slate-400 border-transparent hover:text-slate-200'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-[#F4B5BD]" />
              USUARIOS Y ROLES ({usuarios.length})
            </button>
          )}
        </div>
      </header>

      {avisoPermiso && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
          <div className="rounded-lg border border-amber-500/60 bg-amber-950/50 px-4 py-3 text-xs font-mono text-amber-200 flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{avisoPermiso}</span>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {vistaActiva === 'CONSOLA' && (
          <>
            {!permisos.puedeVerTodasLasMaquinas && (
              <div className="rounded-lg border border-slate-800 bg-[#131A2A] px-4 py-2.5 text-xs font-mono text-slate-300 flex items-center justify-between">
                <span>
                  Vista restringida a unidades asignadas a{' '}
                  <strong className="text-[#F4B5BD]">{usuarioActual.nombre}</strong> (
                  {ETIQUETA_ROL[usuarioActual.rol]}).
                </span>
                <span className="text-slate-400">
                  {flotaVisibleUsuario.length} de {flota.length} equipos visibles
                </span>
              </div>
            )}

            {totalCriticos > 0 && (
              <div className="rounded-xl border-2 border-red-500 bg-red-950/40 p-4 flex flex-wrap items-center justify-between gap-4 animate-alerta-roja">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg bg-red-500/20 border border-red-500">
                    <ShieldAlert className="w-7 h-7 text-red-400" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-bold uppercase tracking-wider text-red-300">
                      ALERTA CRÍTICA: {totalCriticos}{' '}
                      {totalCriticos === 1 ? 'UNIDAD EN ESTADO CRÍTICO' : 'UNIDADES EN ESTADO CRÍTICO'}
                    </h2>
                    <p className="text-xs text-red-200/80">
                      Parámetros fuera de rango o falla activa. Requiere acción inmediata.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setFiltroEstado(filtroEstado === 'CRITICO' ? 'TODOS' : 'CRITICO')}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  {filtroEstado === 'CRITICO' ? 'Ver Flota Asignada' : 'Filtrar Críticos'}
                </button>
              </div>
            )}

            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div
                onClick={() => setFiltroEstado('TODOS')}
                className={`p-5 rounded-xl bg-[#131A2A] border transition cursor-pointer ${
                  filtroEstado === 'TODOS' ? 'border-[#F4B5BD]' : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase text-slate-400">Flota Visible</span>
                  <Activity className="w-5 h-5 text-[#F4B5BD]" />
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-3xl font-bold font-mono text-white">
                    {flotaVisibleUsuario.length}
                  </span>
                  <span className="text-xs text-slate-400">equipos</span>
                </div>
              </div>

              <div
                onClick={() => setFiltroEstado('OPERATIVO')}
                className={`p-5 rounded-xl bg-[#131A2A] border transition cursor-pointer ${
                  filtroEstado === 'OPERATIVO' ? 'border-emerald-400' : 'border-slate-800 hover:border-emerald-500/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase text-emerald-400">Operativas</span>
                  <span className="w-3.5 h-3.5 rounded-full bg-emerald-400 shadow-[0_0_12px_#10b981]" />
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-3xl font-bold font-mono text-emerald-400">{totalOperativos}</span>
                  <span className="text-xs text-slate-400">estado nominal</span>
                </div>
              </div>

              <div
                onClick={() => setFiltroEstado('PREVENTIVO')}
                className={`p-5 rounded-xl bg-[#131A2A] border transition cursor-pointer ${
                  filtroEstado === 'PREVENTIVO' ? 'border-amber-400' : 'border-slate-800 hover:border-amber-500/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase text-amber-400">Preventivo Próximo</span>
                  <span className="w-3.5 h-3.5 rounded-full bg-amber-400 animate-alerta-ambar" />
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-3xl font-bold font-mono text-amber-400">{totalPreventivos}</span>
                  <span className="text-xs text-slate-400">por vencer</span>
                </div>
              </div>

              <div
                onClick={() => setFiltroEstado('CRITICO')}
                className={`p-5 rounded-xl bg-[#131A2A] border transition cursor-pointer ${
                  totalCriticos > 0
                    ? 'border-red-500/80 shadow-[0_0_20px_rgba(239,68,68,0.15)]'
                    : 'border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase text-red-400">Alerta Crítica</span>
                  <span
                    className={`w-4 h-4 rounded-full bg-red-500 ${
                      totalCriticos > 0 ? 'animate-alerta-roja' : 'opacity-30'
                    }`}
                  />
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-3xl font-bold font-mono text-red-400">{totalCriticos}</span>
                  <span className="text-xs text-slate-400">parada / riesgo</span>
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-mono uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-[#F4B5BD]" />
                  UNIDADES EN MONITOREO ({flotaFiltrada.length})
                </h3>
                <div className="flex gap-2 text-xs font-mono">
                  {['TODOS', 'CRITICO', 'PREVENTIVO', 'OPERATIVO'].map((estado) => (
                    <button
                      key={estado}
                      onClick={() => setFiltroEstado(estado)}
                      className={`px-3 py-1 rounded border cursor-pointer transition ${
                        filtroEstado === estado
                          ? 'bg-[#F4B5BD] text-slate-950 border-[#F4B5BD] font-bold'
                          : 'bg-[#131A2A] text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      {estado}
                    </button>
                  ))}
                </div>
              </div>

              {flotaFiltrada.length === 0 ? (
                <div className="rounded-xl bg-[#131A2A] border border-slate-800 p-8 text-center text-sm font-mono text-slate-400">
                  No hay unidades asignadas o que coincidan con este filtro.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {flotaFiltrada.map((unidad) => {
                    const esCritico = unidad.estado === 'CRITICO';
                    const esPreventivo = unidad.estado === 'PREVENTIVO';
                    const porcentajeVida = Math.min(
                      100,
                      Math.round((unidad.horometroActual / unidad.proximoMantenimiento) * 100) || 0
                    );

                    return (
                      <div
                        key={unidad.id}
                        className={`rounded-xl bg-[#131A2A] p-5 border transition relative overflow-hidden ${
                          esCritico
                            ? 'border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.2)]'
                            : esPreventivo
                            ? 'border-amber-500/60'
                            : 'border-slate-800'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700">
                                {unidad.id}
                              </span>
                              {unidad.serial && (
                                <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-950 text-[#F4B5BD] border border-slate-800">
                                  S/N: {unidad.serial}
                                </span>
                              )}
                              <span className="text-xs text-slate-400">{unidad.categoria}</span>
                            </div>
                            <h4 className="text-base font-bold text-white mt-1">{unidad.nombre}</h4>
                            <p className="text-xs text-slate-400 mt-0.5">{unidad.ubicacion}</p>
                          </div>

                          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950 border border-slate-800">
                            <span
                              className={`w-3 h-3 rounded-full ${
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
                              {unidad.estado}
                            </span>
                          </div>
                        </div>

                        <div className="mt-4 space-y-1.5">
                          <div className="flex flex-wrap justify-between gap-2 text-xs font-mono">
                            <span className="text-slate-400">
                              Contador:{' '}
                              <strong className="text-white">
                                {Number(unidad.horometroActual).toLocaleString()}
                              </strong>{' '}
                              hrs/km
                            </span>
                            <span className="text-slate-400">
                              Próx.:{' '}
                              <strong className="text-[#F4B5BD]">
                                {Number(unidad.proximoMantenimiento).toLocaleString()}
                              </strong>
                              {unidad.fechaProximoMantenimiento
                                ? ` · ${unidad.fechaProximoMantenimiento}`
                                : ''}
                            </span>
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

                        <div
                          className={`mt-4 p-3 rounded-lg text-xs flex items-center gap-2 border ${
                            esCritico
                              ? 'bg-red-950/40 border-red-500/40 text-red-200'
                              : esPreventivo
                              ? 'bg-amber-950/30 border-amber-500/30 text-amber-200'
                              : 'bg-slate-900/80 border-slate-800 text-slate-300'
                          }`}
                        >
                          {esCritico ? (
                            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                          ) : esPreventivo ? (
                            <Wrench className="w-4 h-4 text-amber-400 shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          )}
                          <span>{unidad.fallaReportada}</span>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-slate-500 font-mono">Act: {unidad.ultimaLectura}</span>
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => abrirRegistroDeUnidad(unidad.id)}
                              className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-[#F4B5BD] border border-[#F4B5BD]/40 font-mono cursor-pointer transition"
                            >
                              Registrar / Mant.
                            </button>

                            {!esCritico ? (
                              <button
                                onClick={() => reportarFalla(unidad.id)}
                                className="px-2.5 py-1 rounded bg-red-950/60 hover:bg-red-900/60 text-red-300 border border-red-500/40 font-mono cursor-pointer transition"
                              >
                                Reportar Falla
                              </button>
                            ) : (
                              <button
                                onClick={() => liberarUnidad(unidad.id)}
                                className="px-2.5 py-1 rounded bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-500/40 font-mono cursor-pointer transition"
                              >
                                Liberar / Operativo
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {vistaActiva === 'MAQUINARIA' && (
          <ModuloMaquinaria
            flota={permisos.puedeAsignarUsuarios ? flota : flotaVisibleUsuario}
            historial={historial}
            usuarios={usuarios}
            usuarioActual={usuarioActual}
            camposAdaptables={camposAdaptables}
            permisos={permisos}
            onAgregarMaquina={(nueva) => {
              agregarMaquina({
                ...nueva,
                creadoPor: usuarioActual.nombre
              });
              setHistorial((prev) => [
                {
                  id: `REG-${Math.floor(100 + Math.random() * 900)}`,
                  maquinaId: nueva.id,
                  maquinaNombre: nueva.nombre,
                  tipo: 'CREACION',
                  estadoResultante: nueva.estado,
                  horometro: nueva.horometroActual,
                  repuestos: 'Ninguno',
                  costo: 0,
                  observacion: `Equipo registrado en el sistema (${nueva.ubicacion}). Próx. revisión: ${
                    nueva.fechaProximoMantenimiento || 'N/A'
                  }.`,
                  reportadoPor: usuarioActual.nombre,
                  rolReportador: usuarioActual.rol,
                  fecha: 'Ahora mismo',
                  offlineGuardado: !enLinea,
                  datosExtra: {}
                },
                ...prev
              ]);
            }}
            onToggleAsignacionUsuario={toggleAsignacionUsuario}
            onIrARegistroMaquina={abrirRegistroDeUnidad}
            onGuardarActualizacionMaquina={guardarRegistroMantenimiento}
          />
        )}

        {vistaActiva === 'MANTENIMIENTO' && (
          <ModuloMantenimiento
            flota={flotaVisibleUsuario}
            historial={historial}
            camposAdaptables={camposAdaptables}
            usuarioActual={usuarioActual}
            permisos={permisos}
            enLinea={enLinea}
            maquinaPreseleccionadaId={maquinaSeleccionadaMantId}
            onGuardarRegistro={guardarRegistroMantenimiento}
            onToggleCampo={toggleCampoAdaptable}
            onAgregarCampoPersonalizado={agregarCampoPersonalizado}
          />
        )}

        {vistaActiva === 'USUARIOS' && permisos.puedeGestionarUsuarios && (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={crearUsuario}
              className="rounded-xl bg-[#131A2A] border border-slate-800 p-5 space-y-4 h-fit"
            >
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <UserPlus className="w-5 h-5 text-[#F4B5BD]" />
                <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-white">
                  Nuevo Usuario del Sistema
                </h2>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Nombre y Apellido
                </label>
                <input
                  type="text"
                  value={nuevoNombre}
                  onChange={(e) => setNuevoNombre(e.target.value)}
                  placeholder="Ej. Luis Rodríguez"
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Usuario / Código de Acceso
                </label>
                <input
                  type="text"
                  value={nuevoUsuario}
                  onChange={(e) => setNuevoUsuario(e.target.value)}
                  placeholder="Ej. lrodriguez"
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Rol y Nivel de Poder
                </label>
                <select
                  value={nuevoRol}
                  onChange={(e) => setNuevoRol(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
                >
                  <option value="INSPECTOR_CAMPO">
                    Inspector de Campo (Revisa y reporta fallas / offline)
                  </option>
                  <option value="SUPERVISOR">
                    Supervisor (Todo lo del Inspector + libera/gestiona unidades)
                  </option>
                  <option value="ADMIN">
                    Admin (Todo lo del Supervisor e Inspector + usuarios y control total)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Área / Frente / Turno
                </label>
                <input
                  type="text"
                  value={nuevaArea}
                  onChange={(e) => setNuevaArea(e.target.value)}
                  placeholder="Ej. Patio Matanzas - Turno A"
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white focus:border-[#F4B5BD] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#F4B5BD] text-slate-950 font-mono text-xs font-bold uppercase tracking-wider hover:opacity-90 transition cursor-pointer"
              >
                Registrar Usuario
              </button>
            </form>

            <div className="lg:col-span-2 rounded-xl bg-[#131A2A] border border-slate-800 p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#F4B5BD]" />
                  <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-white">
                    Directorio de Usuarios ({usuarios.length})
                  </h2>
                </div>
                <span className="text-xs font-mono text-slate-400">
                  Persistencia local activa
                </span>
              </div>

              <div className="space-y-3">
                {usuarios.map((usr) => (
                  <div
                    key={usr.id}
                    className="rounded-lg bg-slate-950/80 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-white">{usr.nombre}</span>
                        <span className="text-xs font-mono text-slate-400">@{usr.usuario}</span>
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                            usr.rol === 'ADMIN'
                              ? 'bg-[#F4B5BD]/15 text-[#F4B5BD] border-[#F4B5BD]/40'
                              : usr.rol === 'SUPERVISOR'
                              ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                              : 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                          }`}
                        >
                          {ETIQUETA_ROL[usr.rol]}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{usr.area}</p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`text-xs font-mono ${
                          usr.activo ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {usr.activo ? '● ACTIVO' : '○ INACTIVO'}
                      </span>
                      <button
                        onClick={() => alternarEstadoUsuario(usr.id)}
                        className="px-3 py-1 rounded border border-slate-700 hover:border-slate-500 text-xs font-mono text-slate-300 cursor-pointer transition"
                      >
                        {usr.activo ? 'Desactivar' : 'Activar'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}