import { api } from "./api";
import type {
  Alerta,
  CrearAlerta,
  CriteriosAlerta,
  AlertaCreada,
  RespuestaPrevisualizacion,
  RespuestaEstadoAlerta,
  RespuestaMarcarNovedades,
} from "../tipos/Alerta";

// PREVISUALIZAR UNA BÚSQUEDA
export async function previsualizarAlerta(criterios: CriteriosAlerta) {

  const res = await api.post<RespuestaPrevisualizacion>(
    "/alertas/previsualizar",
    criterios
  );

  return res.data;
}


// CREAR UNA ALERTA
export async function crearAlerta(datos: CrearAlerta) {

  // Enviamos los datos y recibimos el código de seguimiento.
  const res = await api.post<AlertaCreada>(
    "/alertas",
    datos
  );

  return res.data;
}


// CONSULTAR UNA ALERTA
export async function consultarAlerta(
  codigo: string,
  parametros: URLSearchParams = new URLSearchParams()
) {

  // Enviamos los filtros y la paginación mediante la URL.
  const res = await api.get<Alerta>(
    `/alertas/${codigo}`,
    { params: parametros }
  );

  return res.data;
}


// EDITAR LOS CRITERIOS DE UNA ALERTA
export async function editarAlerta(
  codigo: string,
  criterios: CriteriosAlerta
) {

  const res = await api.put<{ mensaje: string }>(
    `/alertas/${codigo}`,
    criterios
  );

  return res.data;
}


// CAMBIAR EL ESTADO DE UNA ALERTA
export async function cambiarEstadoAlerta(
  codigo: string,
  estado: string
) {

  const res = await api.patch<RespuestaEstadoAlerta>(
    `/alertas/${codigo}/estado`,
    { estado }
  );

  return res.data;
}


// MARCAR NOVEDADES COMO VISTAS
export async function marcarNovedadesComoVistas(
  codigo: string,
  datos: { todas: boolean; ids?: number[] }
) {

  const res = await api.patch<RespuestaMarcarNovedades>(
    `/alertas/${codigo}/novedades/vistas`,
    datos
  );

  return res.data;
}


// ELIMINAR UNA ALERTA
export async function eliminarAlerta(codigo: string) {

  // DELETE elimina la alerta y sus novedades
  await api.delete(`/alertas/${codigo}`);
}
