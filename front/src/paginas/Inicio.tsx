import {useSearchParams} from "react-router-dom";
import "../estilos/Inicio.css";
import { usePropiedades } from "../hooks/usePropiedades";
import TarjetaPropiedad from "../componentes/TarjetaPropiedad";
import Paginacion from "../componentes/Paginacion";
import FiltrosPropiedades from "../componentes/FiltrosPropiedades";
import Cargando from "../componentes/Cargando";
import MensajeError from "../componentes/MensajeError";
import EstadoVacio from "../componentes/EstadoVacio";

export default function Inicio() {

  // Permite leer y modificar los parámetros de la URL.
  const [searchParams, setSearchParams] = useSearchParams();

  // Obtenemos los filtros directamente desde la URL
  const filtros = searchParams.toString();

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


  return (
    <main className="inicio">

      <h1>Encontrá tu próxima propiedad</h1>
      <p>Explorá propiedades en venta y alquiler.</p>

      {/* Formulario de filtros separado en otro componente */}
      <FiltrosPropiedades
        searchParams={searchParams}
        cantidadPorPagina={cantidadPorPagina}
        actualizarFiltros={setSearchParams}
      />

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