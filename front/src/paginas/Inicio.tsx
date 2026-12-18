import { useState } from "react";
import {useSearchParams} from "react-router-dom";
import "../estilos/Inicio.css";
import { usePropiedades } from "../hooks/usePropiedades";
import TarjetaPropiedad from "../componentes/TarjetaPropiedad";
import Paginacion from "../componentes/Paginacion";
import FiltrosPropiedades from "../componentes/FiltrosPropiedades";
import Cargando from "../componentes/Cargando";
import MensajeError from "../componentes/MensajeError";
import EstadoVacio from "../componentes/EstadoVacio";
import GuardarBusqueda from "../componentes/GuardarBusqueda";
import type { CriteriosAlerta } from "../tipos/Alerta";

export default function Inicio() {

  // Permite leer y modificar los parámetros de la URL.
  const [searchParams, setSearchParams] = useSearchParams();

  // Obtenemos los filtros directamente desde la URL
  const filtros = searchParams.toString();
  
  // Guardamos los criterios que se van a utilizar en la alerta.
  const [criteriosAlerta, setCriteriosAlerta] =
    useState<CriteriosAlerta | null>(null);

  const [errorAlerta, setErrorAlerta] = useState("");

  // Recuperamos la página actual
  const pagina = Math.max(1, Number(searchParams.get("page")) || 1);

  // Recuperamos la cantidad de propiedades por página
  const cantidadURL = Number(searchParams.get("limit"));

  const cantidadPorPagina = [5, 10, 20, 50].includes(cantidadURL)
    ? cantidadURL
    : 10; 

  // Obtenemos las propiedades utilizando custom hook
  const { propiedades, totalPaginas, cargando, error } =
  usePropiedades(filtros, pagina, cantidadPorPagina);


  // Cambia la página actual sin perder los filtros
  function setPagina(nuevaPagina: number) {
    const parametros = new URLSearchParams(searchParams);

    parametros.set("page", String(nuevaPagina));

    setSearchParams(parametros);
  }

  // Cambia la cantidad de propiedades y vuelve a la primera página.
  function setCantidadPorPagina(cantidad: number) {
    const parametros = new URLSearchParams(searchParams);

    parametros.set("limit", String(cantidad));
    parametros.set("page", "1");

    setSearchParams(parametros);
  }

   // Actualizamos los filtros y limpiamos el error de la alerta.
  function actualizarFiltros(parametros: URLSearchParams) {
    setErrorAlerta("");
    setSearchParams(parametros);
  }

  // Preparamos los criterios de la búsqueda actual
  function guardarBusqueda() {

    setErrorAlerta("");

    // Recuperamos los filtros aplicados por el interesado.
    const operacion = searchParams.get("operacion");
    const tipo = searchParams.get("tipo");
    const moneda = searchParams.get("moneda");
    const zona = searchParams.get("zona");
    const precioMin = searchParams.get("precioMin");
    const precioMax = searchParams.get("precioMax");
    const ambientesMin = searchParams.get("ambientesMin");
    const amenities =
      searchParams.get("amenities")?.split(",").filter(Boolean) ?? [];

    // La operación es obligatoria para crear una alerta
    if (operacion !== "VENTA" && operacion !== "ALQUILER") {

      setErrorAlerta(
        "Seleccioná una operación y realizá la búsqueda antes de guardarla."
      );

      return;
    }

    // Comprobamos que exista al menos otro criterio
    if (
      !tipo &&
      !moneda &&
      !zona &&
      !precioMin &&
      !precioMax &&
      !ambientesMin &&
      amenities.length === 0
    ) {

      setErrorAlerta(
        "Seleccioná al menos un criterio además de la operación."
      );

      return;
    }

    // Si hay un precio, debemos seleccionar una moneda
    if (
      (precioMin || precioMax) &&
      moneda !== "USD" &&
      moneda !== "ARS"
    ) {

      setErrorAlerta(
        "Seleccioná una moneda para guardar una búsqueda con precios."
      );

      return;
    }

    // Los precios deben ser mayores a cero.
    if (
      (precioMin && Number(precioMin) <= 0) ||
      (precioMax && Number(precioMax) <= 0)
    ) {
      setErrorAlerta("Los precios deben ser mayores a cero.");
      return;
    }

    // El precio mínimo no puede superar al máximo.
    if (
      precioMin &&
      precioMax &&
      Number(precioMin) > Number(precioMax)
    ) {
      setErrorAlerta(
        "El precio mínimo no puede ser mayor al máximo."
      );
      return;
    }

    // Preparamos solamente los criterios admitidos por el backend
    const criterios: CriteriosAlerta = {
      operacion,
    };

    if (tipo) criterios.tipo = tipo;
    if (moneda) criterios.moneda = moneda;

    // Las alertas permiten guardar varias zonas
    // El buscador actual utiliza una sola zona
    if (zona) criterios.zonas = [zona];

    if (precioMin) criterios.precioMin = Number(precioMin);
    if (precioMax) criterios.precioMax = Number(precioMax);

    if (ambientesMin) {
      criterios.ambientesMin = Number(ambientesMin);
    }

    if (amenities.length > 0) {
      criterios.amenities = amenities;
    }

    // Guardamos los criterios para abrir el modal.
    setCriteriosAlerta(criterios);
  }


  return (
    <main className="inicio">

      <h1>Encontrá tu próxima propiedad</h1>
      <p>Explorá propiedades en venta y alquiler.</p>

      {/* Formulario de filtros separado en otro componente */}
      <FiltrosPropiedades
        searchParams={searchParams}
        cantidadPorPagina={cantidadPorPagina}
        actualizarFiltros={actualizarFiltros}
      />

       {/* Permite guardar los filtros de la búsqueda actual. */}
      <button
        type="button"
        className="boton-guardar-busqueda"
        onClick={guardarBusqueda}
      >
        Guardar esta búsqueda
      </button>

      {errorAlerta && (
        <p className="error-filtros">{errorAlerta}</p>
      )}

      {/* Abrimos el modal cuando tenemos los criterios. */}
      {criteriosAlerta && (
        <GuardarBusqueda
          criterios={criteriosAlerta}
          cerrar={() => setCriteriosAlerta(null)}
        />
      )}

      {/* Mensajes de carga y error */}
      {cargando && <Cargando mensaje="Cargando propiedades..." />}
      {error && <MensajeError mensaje={error} />}

      {/* El usuario puede elegir cuántas propiedades mostrar */}
      <div className="cantidad-propiedades">
        <label htmlFor="cantidadPorPagina">
          Propiedades por página:
        </label>

        <select
          id="cantidadPorPagina"
          value={cantidadPorPagina}
          onChange={(e) => setCantidadPorPagina(Number(e.target.value))}
        >
          <option value={5}>5</option>
          <option value={10}>10</option>
          <option value={20}>20</option>
          <option value={50}>50</option>
        </select>
      </div>

      {/* Mostramos los resultados cuando terminó la carga */}
      {!cargando && !error && (
        <>

          {propiedades.length === 0 && (
            <EstadoVacio mensaje="No se encontraron propiedades con esos filtros." />
          )}

          {/* Mostramos una tarjeta por cada propiedad. */}
          <section className="grilla-propiedades">

            {propiedades.map((propiedad) => (

              <TarjetaPropiedad
                key={propiedad.id}
                propiedad={propiedad}
              />
            ))}
          </section>
          
          {/* Componente reutilizable de paginación */}
          <Paginacion
            pagina={pagina}
            totalPaginas={totalPaginas}
            cambiarPagina={setPagina}
          />
        </>
      )}

    </main>
  );
}