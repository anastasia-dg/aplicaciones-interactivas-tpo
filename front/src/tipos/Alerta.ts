// Criterios de búsqueda de una alerta.
export type CriteriosAlerta = {
  operacion: string;
  tipo?: string;
  moneda?: string;
  precioMin?: number;
  precioMax?: number;
  zonas?: string[];
  ambientesMin?: number;
  amenities?: string[];
};

// Datos necesarios para crear una alerta.
export type CrearAlerta = CriteriosAlerta & {
  nombre: string;
  telefono: string;
};

// Datos de un cambio de precio.
export type HistorialPrecio = {
  id: number;
  precioAnterior: string;
  precioNuevo: string;
  monedaAnterior: string;
  moneda: string;
  fechaCreacion: string;
};

//novedad de una alerta.
export type Novedad = {
  id: number;
  tipo: string;
  vista: boolean;
  fechaCreacion: string;
  disponible: boolean;

  // Cada novedad está relacionada con una propiedad.
  propiedad: {
    id: number;
    titulo: string;
    estado: string;
    precio: string;
    moneda: string;
  };

  // Si es una baja de precio, contiene el cambio realizado
  historialPrecio: HistorialPrecio | null;
};

// Datos de una alerta de búsqueda.
export type Alerta = {
  nombre: string;
  telefonoOculto: string;
  codigoSeguimiento: string;
  estado: string;
  criterios: CriteriosAlerta;
  ultimaVisita: string;
  createdAt: string;
  updatedAt: string;

  // Novedades relacionadas con la alerta.
  novedades: Novedad[];
  sinVer: number;

  // Datos de paginación.
  total: number;
  page: number;
  limit: number;
  totalPaginas: number;
};

// Respuesta al previsualizar una búsqueda
export type RespuestaPrevisualizacion = {
  cantidad: number;
};

// Respuesta al crear una alerta.
export type AlertaCreada = {
  codigoSeguimiento: string;
};

// Respuesta al cambiar el estado de una alerta.
export type RespuestaEstadoAlerta = {
  mensaje: string;
  estado: string;
};

// Respuesta al marcar novedades como vistas.
export type RespuestaMarcarNovedades = {
  mensaje: string;
  cantidad: number;
};
