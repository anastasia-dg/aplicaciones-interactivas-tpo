import { api } from "./api";
import type { Propiedad, RespuestaPropiedades } from "../tipos/Propiedad";
import type { HistorialPrecio } from "../tipos/Alerta";

// Tipo de respuesta del listado paginado de propiedades.
type ListadoPropiedades = RespuestaPropiedades & {
  paginacion: {
    totalPaginas: number;
  };
};

// LISTAR PROPIEDADES PÚBLICAS
export async function listarPropiedades(
  parametros: URLSearchParams = new URLSearchParams()
) {

  // Enviamos los filtros y la paginación mediante la URL.
  const res = await api.get<ListadoPropiedades>(
    "/propiedades",
    { params: parametros }
  );

  return res.data;
}


// BUSCAR UNA PROPIEDAD PÚBLICA POR ID
export async function buscarPropiedad(id: number | string) {

  const res = await api.get<Propiedad>(
    `/propiedades/${id}`
  );

  return res.data;
}


// LISTAR LAS PROPIEDADES DEL VENDEDOR
export async function listarMisPropiedades(
  parametros: URLSearchParams = new URLSearchParams()
) {

  // El interceptor de Axios agrega automáticamente el token.
  const res = await api.get<ListadoPropiedades>(
    "/propiedades/mis-propiedades",
    { params: parametros }
  );

  return res.data;
}


// BUSCAR UNA PROPIEDAD PRIVADA POR ID
export async function buscarMiPropiedad(id: number | string) {

  // Esta ruta permite consultar propiedades no publicadas.
  const res = await api.get(
    `/propiedades/mis-propiedades/${id}`
  );

  return res.data;
}


// CREAR UNA PROPIEDAD
export async function crearPropiedad(datos: object) {

  // POST envía los datos de la nueva propiedad.
  const res = await api.post<Propiedad>(
    "/propiedades",
    datos
  );

  return res.data;
}


// EDITAR UNA PROPIEDAD
export async function editarPropiedad(
  id: number | string,
  datos: object
) {

  // PATCH modifica los datos de una propiedad existente.
  const res = await api.patch(
    `/propiedades/${id}`,
    datos
  );

  return res.data;
}


// CAMBIAR EL ESTADO DE UNA PROPIEDAD
export async function cambiarEstadoPropiedad(
  id: number | string,
  estado: string
) {

  const res = await api.patch(
    `/propiedades/${id}/estado`,
    { estado }
  );

  return res.data;
}


// ELIMINAR UNA PROPIEDAD
export async function eliminarPropiedad(id: number | string) {

  // DELETE elimina la propiedad identificada por su ID.
  await api.delete(`/propiedades/${id}`);
}

// CONSULTAR EL HISTORIAL DE PRECIOS
export async function buscarHistorialPrecios(id: number | string) {

  // Obtenemos los cambios de precio de la propiedad.
  const res = await api.get<HistorialPrecio[]>(
    `/propiedades/${id}/historial-precios`
  );

  return res.data;
}


// CONSULTAR ALERTAS COINCIDENTES
export async function contarAlertasCoincidentes(id: number | string) {

  // Solo el vendedor propietario puede consultar esta cantidad.
  const res = await api.get<{ cantidad: number }>(
    `/propiedades/${id}/alertas-coincidentes`
  );

  return res.data;
}
