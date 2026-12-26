export const FLOTA_INICIAL = [
  {
    id: 'EQ-01',
    serial: 'CAT950H-88412A',
    nombre: 'Payloader Caterpillar 950H',
    categoria: 'Maquinaria Pesada',
    ubicacion: 'Patio Matanzas - Zona Industrial',
    horometroActual: 4985,
    proximoMantenimiento: 5000,
    fechaProximoMantenimiento: '2026-12-14',
    intervaloDias: 30,
    estado: 'CRITICO',
    fallaReportada: 'Presión hidráulica baja + Fuga en sello principal',
    ultimaLectura: 'Hace 12 min',
    fechaCreacion: 'Alta inicial — Patio Matanzas',
    creadoPor: 'Valeria Mendoza',
    usuariosAsignados: ['USR-02', 'USR-03']
  },
  {
    id: 'EQ-02',
    serial: 'MCK-GRN-30944',
    nombre: 'Camión Volteo Mack Granite #04',
    categoria: 'Transporte Pesado',
    ubicacion: 'Ruta PZO - Upata (Km 28)',
    horometroActual: 14780,
    proximoMantenimiento: 15000,
    fechaProximoMantenimiento: '2026-12-17',
    intervaloDias: 30,
    estado: 'PREVENTIVO',
    fallaReportada: 'Próximo a cambio de aceite y filtros (220 km rest.)',
    ultimaLectura: 'Hace 35 min',
    fechaCreacion: 'Alta inicial — Flota Transporte',
    creadoPor: 'Valeria Mendoza',
    usuariosAsignados: ['USR-02']
  },
  {
    id: 'EQ-03',
    serial: 'KMT-PC200-77129',
    nombre: 'Excavadora Komatsu PC200',
    categoria: 'Movimiento de Tierra',
    ubicacion: 'Frente Minero - Sector Sur',
    horometroActual: 3120,
    proximoMantenimiento: 3500,
    fechaProximoMantenimiento: '2027-01-10',
    intervaloDias: 30,
    estado: 'OPERATIVO',
    fallaReportada: 'Sin novedades — Parámetros nominales',
    ultimaLectura: 'Hace 5 min',
    fechaCreacion: 'Alta inicial — Frente Sur',
    creadoPor: 'Valeria Mendoza',
    usuariosAsignados: ['USR-03']
  },
  {
    id: 'EQ-04',
    serial: 'CMN-250KVA-55210',
    nombre: 'Generador Industrial Cummins 250kVA',
    categoria: 'Energía / Planta',
    ubicacion: 'Planta Auxiliar - Unare II',
    horometroActual: 1998,
    proximoMantenimiento: 2000,
    fechaProximoMantenimiento: '2026-12-15',
    intervaloDias: 15,
    estado: 'CRITICO',
    fallaReportada: 'Temperatura de refrigerante excedida (98°C) — Parada preventiva',
    ultimaLectura: 'Hace 3 min',
    fechaCreacion: 'Alta inicial — Planta Auxiliar',
    creadoPor: 'Valeria Mendoza',
    usuariosAsignados: ['USR-02', 'USR-03']
  },
  {
    id: 'EQ-05',
    serial: 'GRV-45T-19083',
    nombre: 'Grúa Telescópica Grove 45T',
    categoria: 'Izaje Industrial',
    ubicacion: 'Muelle / Patio de Carga',
    horometroActual: 6210,
    proximoMantenimiento: 6500,
    fechaProximoMantenimiento: '2027-01-20',
    intervaloDias: 45,
    estado: 'OPERATIVO',
    fallaReportada: 'Sin novedades — Operando al 100%',
    ultimaLectura: 'Hace 18 min',
    fechaCreacion: 'Alta inicial — Patio de Carga',
    creadoPor: 'Valeria Mendoza',
    usuariosAsignados: ['USR-02']
  }
];

export const HISTORIAL_INICIAL = [
  {
    id: 'REG-101',
    maquinaId: 'EQ-01',
    maquinaNombre: 'Payloader Caterpillar 950H',
    tipo: 'FALLA_CRITICA',
    estadoResultante: 'CRITICO',
    horometro: 4985,
    repuestos: 'Kit sellos hidráulicos, Aceite hidráulico AW68 (20L)',
    costo: 480,
    observacion: 'Fuga activa en cilindro principal y caída de presión.',
    reportadoPor: 'José Brito',
    rolReportador: 'INSPECTOR_CAMPO',
    fecha: 'Hoy - 13:45',
    datosExtra: {
      prioridad: 'ALTA / INMEDIATA',
      frente: 'Patio Matanzas - Zona Industrial'
    }
  },
  {
    id: 'REG-102',
    maquinaId: 'EQ-02',
    maquinaNombre: 'Camión Volteo Mack Granite #04',
    tipo: 'PREVENTIVO',
    estadoResultante: 'PREVENTIVO',
    horometro: 14780,
    repuestos: 'Filtro aceite motor, Filtro combustible, Aceite 15W-40',
    costo: 295,
    observacion: 'A 220 km de cumplir rutina programada de 15,000.',
    reportadoPor: 'Carlos Rojas',
    rolReportador: 'SUPERVISOR',
    fecha: 'Hoy - 13:20',
    datosExtra: {
      prioridad: 'MEDIA',
      frente: 'Ruta PZO - Upata (Km 28)'
    }
  },
  {
    id: 'REG-001',
    maquinaId: 'EQ-01',
    maquinaNombre: 'Payloader Caterpillar 950H',
    tipo: 'CREACION',
    estadoResultante: 'OPERATIVO',
    horometro: 4200,
    repuestos: 'Ninguno',
    costo: 0,
    observacion: 'Maquinaria incorporada al sistema de control y monitoreo.',
    reportadoPor: 'Valeria Mendoza',
    rolReportador: 'ADMIN',
    fecha: 'Registro inicial',
    datosExtra: {}
  },
  {
    id: 'REG-002',
    maquinaId: 'EQ-02',
    maquinaNombre: 'Camión Volteo Mack Granite #04',
    tipo: 'CREACION',
    estadoResultante: 'OPERATIVO',
    horometro: 13500,
    repuestos: 'Ninguno',
    costo: 0,
    observacion: 'Maquinaria incorporada al sistema de control y monitoreo.',
    reportadoPor: 'Valeria Mendoza',
    rolReportador: 'ADMIN',
    fecha: 'Registro inicial',
    datosExtra: {}
  },
  {
    id: 'REG-003',
    maquinaId: 'EQ-03',
    maquinaNombre: 'Excavadora Komatsu PC200',
    tipo: 'CREACION',
    estadoResultante: 'OPERATIVO',
    horometro: 2800,
    repuestos: 'Ninguno',
    costo: 0,
    observacion: 'Maquinaria incorporada al sistema de control y monitoreo.',
    reportadoPor: 'Valeria Mendoza',
    rolReportador: 'ADMIN',
    fecha: 'Registro inicial',
    datosExtra: {}
  },
  {
    id: 'REG-004',
    maquinaId: 'EQ-04',
    maquinaNombre: 'Generador Industrial Cummins 250kVA',
    tipo: 'CREACION',
    estadoResultante: 'OPERATIVO',
    horometro: 1650,
    repuestos: 'Ninguno',
    costo: 0,
    observacion: 'Maquinaria incorporada al sistema de control y monitoreo.',
    reportadoPor: 'Valeria Mendoza',
    rolReportador: 'ADMIN',
    fecha: 'Registro inicial',
    datosExtra: {}
  },
  {
    id: 'REG-005',
    maquinaId: 'EQ-05',
    maquinaNombre: 'Grúa Telescópica Grove 45T',
    tipo: 'CREACION',
    estadoResultante: 'OPERATIVO',
    horometro: 5800,
    repuestos: 'Ninguno',
    costo: 0,
    observacion: 'Maquinaria incorporada al sistema de control y monitoreo.',
    reportadoPor: 'Valeria Mendoza',
    rolReportador: 'ADMIN',
    fecha: 'Registro inicial',
    datosExtra: {}
  }
];

export const CAMPOS_ADAPTABLES_INICIALES = [
  { id: 'frente', etiqueta: 'Frente / Ubicación Operativa', activo: true, tipo: 'texto', placeholder: 'Ej. Patio Matanzas' },
  { id: 'prioridad', etiqueta: 'Nivel de Prioridad', activo: true, tipo: 'texto', placeholder: 'Ej. Crítica / Alta / Media' },
  { id: 'repuestos', etiqueta: 'Repuestos / Insumos', activo: true, tipo: 'texto', placeholder: 'Ej. Filtro aceite, sellos...' },
  { id: 'costo', etiqueta: 'Costo Estimado / Real ($)', activo: true, tipo: 'numero', placeholder: 'Ej. 350' },
  { id: 'serialComponente', etiqueta: 'Serial / Código Componente', activo: false, tipo: 'texto', placeholder: 'Ej. SN-884920' },
  { id: 'horasParada', etiqueta: 'Horas de Parada Estimadas', activo: false, tipo: 'numero', placeholder: 'Ej. 4' }
];

export const USUARIOS_INICIALES = [
  {
    id: 'USR-01',
    nombre: 'Valeria Mendoza',
    usuario: 'vmendoza',
    rol: 'ADMIN',
    area: 'Gerencia / Control Central',
    activo: true
  },
  {
    id: 'USR-02',
    nombre: 'Carlos Rojas',
    usuario: 'crojas',
    rol: 'SUPERVISOR',
    area: 'Operaciones y Taller Matanzas',
    activo: true
  },
  {
    id: 'USR-03',
    nombre: 'José Brito',
    usuario: 'jbrito',
    rol: 'INSPECTOR_CAMPO',
    area: 'Inspección Patio y Ruta',
    activo: true
  }
];

export const ETIQUETA_ROL = {
  ADMIN: 'Admin',
  SUPERVISOR: 'Supervisor',
  INSPECTOR_CAMPO: 'Inspector de Campo'
};

export const PERMISOS_POR_ROL = {
  INSPECTOR_CAMPO: {
    puedeVerTodasLasMaquinas: false,
    puedeAgregarMaquina: false,
    puedeAsignarUsuarios: false,
    puedeReportarFalla: true,
    puedeLiberarUnidad: false,
    puedeProgramarMantenimiento: false,
    puedeGestionarUsuarios: false,
    puedeConfigurarCampos: false
  },
  SUPERVISOR: {
    puedeVerTodasLasMaquinas: false,
    puedeAgregarMaquina: true,
    puedeAsignarUsuarios: true,
    puedeReportarFalla: true,
    puedeLiberarUnidad: true,
    puedeProgramarMantenimiento: true,
    puedeGestionarUsuarios: false,
    puedeConfigurarCampos: false
  },
  ADMIN: {
    puedeVerTodasLasMaquinas: true,
    puedeAgregarMaquina: true,
    puedeAsignarUsuarios: true,
    puedeReportarFalla: true,
    puedeLiberarUnidad: true,
    puedeProgramarMantenimiento: true,
    puedeGestionarUsuarios: true,
    puedeConfigurarCampos: true
  }
};