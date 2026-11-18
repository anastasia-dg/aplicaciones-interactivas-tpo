import { useCallback } from "react";
import { useFetch } from "./useFetch";
import { listarPropiedades } from "../servicios/propiedades";

// Hook encargado de obtener las propiedades públicas
export function usePropiedades(
  filtros: string,
  pagina: number,
  cantidadPorPagina: number
) {
  
  // Preparamos la petición con los filtros y la paginación.
  /*Es un hook propio de React que permite mantener la misma referencia
   de una función entre renderizados, siempre que sus dependencias no cambien.
   nuestras dependecias son: filtros, pagina, cantidad por pagina */
  const peticion = useCallback(() => {

    // URLSearchParams permite construir los parámetros de la URL
    const parametros = new URLSearchParams(filtros);

    parametros.set("page", String(pagina));
    parametros.set("limit", String(cantidadPorPagina));

    // Llamamos al servicio de propiedades.
    return listarPropiedades(parametros);

  }, [filtros, pagina, cantidadPorPagina]);

  // Reutilizamos nuestro hook para cargar los datos.
  const { datos, cargando, error, recargar } = useFetch(peticion);

  // Devolvemos la información que necesita Inicio.tsx
  return {
    propiedades: datos?.propiedades ?? [],
    totalPaginas: datos?.paginacion.totalPaginas ?? 1,
    cargando,
    error,
    recargar,
  };
}
