import { useEffect, useState } from "react";
import type { SubmitEvent } from "react";

// Datos que recibe nuestro hook.
type Props = {
  searchParams: URLSearchParams;
  cantidadPorPagina: number;
  actualizarFiltros: (parametros: URLSearchParams) => void;
};

export function useFiltrosPropiedades({
  searchParams,
  cantidadPorPagina,
  actualizarFiltros,
}: Props) {

  // Guardamos los valores ingresados en los filtros.
  const [texto, setTexto] = useState("");
  const [zona, setZona] = useState("");
  const [operacion, setOperacion] = useState("");
  const [tipo, setTipo] = useState("");
  const [moneda, setMoneda] = useState("");
  const [precioMin, setPrecioMin] = useState("");
  const [precioMax, setPrecioMax] = useState("");
  const [ambientesMin, setAmbientesMin] = useState("");
  const [ordenarPor, setOrdenarPor] = useState("fecha");
  const [amenities, setAmenities] = useState<string[]>([]);
  const [errorFiltros, setErrorFiltros] = useState("");

  // Actualizamos los campos cuando cambian los filtros de la URL.
  useEffect(() => {
    setTexto(searchParams.get("texto") ?? "");
    setZona(searchParams.get("zona") ?? "");
    setOperacion(searchParams.get("operacion") ?? "");
    setTipo(searchParams.get("tipo") ?? "");
    setMoneda(searchParams.get("moneda") ?? "");
    setPrecioMin(searchParams.get("precioMin") ?? "");
    setPrecioMax(searchParams.get("precioMax") ?? "");
    setAmbientesMin(searchParams.get("ambientesMin") ?? "");
    setOrdenarPor(searchParams.get("ordenarPor") ?? "fecha");
    setAmenities(
      searchParams.get("amenities")?.split(",").filter(Boolean) ?? []
    );
  }, [searchParams]);

  // Agregamos o quitamos un amenity.
  function cambiarAmenity(amenity: string) {
    setAmenities(anteriores =>
      anteriores.includes(amenity)
        ? anteriores.filter(a => a !== amenity)
        : [...anteriores, amenity]
    );
  }

  // Preparamos la búsqueda al enviar el formulario.
  function buscarPropiedades(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();//prevenir el comportamiento predeterminado
    setErrorFiltros("");

    // Validamos que el precio mínimo no supere al máximo.
    if (
      precioMin !== "" &&
      precioMax !== "" &&
      Number(precioMin) > Number(precioMax)
    ) {
      setErrorFiltros(
        "El precio mínimo no puede ser mayor que el precio máximo."
      );
      return;
    }

    const parametros = new URLSearchParams();

    // Agregamos los filtros que tienen valores.
    if (texto.trim()) parametros.set("texto", texto.trim());
    if (zona.trim()) parametros.set("zona", zona.trim());
    if (operacion) parametros.set("operacion", operacion);
    if (tipo) parametros.set("tipo", tipo);
    if (moneda) parametros.set("moneda", moneda);
    if (precioMin) parametros.set("precioMin", precioMin);
    if (precioMax) parametros.set("precioMax", precioMax);
    // No enviamos ambientes mínimos cuando buscamos terrenos.
    if (tipo !== "TERRENO" && ambientesMin) {
      parametros.set("ambientesMin", ambientesMin);
}
    if (amenities.length > 0) {
      parametros.set("amenities", amenities.join(","));
    }

    // Configuramos el ordenamiento y la paginación.
    parametros.set("ordenarPor", ordenarPor);
    parametros.set("orden", ordenarPor === "fecha" ? "DESC" : "ASC");
    parametros.set("page", "1");
    parametros.set("limit", String(cantidadPorPagina));

    actualizarFiltros(parametros);
  }

  // Eliminamos los filtros y volvemos a la primera página.
  function limpiarFiltros() {
    setErrorFiltros("");

    actualizarFiltros(new URLSearchParams({
      page: "1",
      limit: String(cantidadPorPagina),
    }));
  }

  // Devolvemos todo lo que necesita el formulario.
  return {
    texto, setTexto,
    zona, setZona,
    operacion, setOperacion,
    tipo, setTipo,
    moneda, setMoneda,
    precioMin, setPrecioMin,
    precioMax, setPrecioMax,
    ambientesMin, setAmbientesMin,
    ordenarPor, setOrdenarPor,
    amenities,
    errorFiltros,
    cambiarAmenity,
    buscarPropiedades,
    limpiarFiltros,
  };
}
