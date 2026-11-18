import { OPCIONES_AMENITIES } from "../tipos/amenities";
import { useFiltrosPropiedades } from "../hooks/useFiltrosPropiedades";

// Datos que recibimos desde Inicio.tsx
type Props = {
  searchParams: URLSearchParams;
  cantidadPorPagina: number;
  actualizarFiltros: (parametros: URLSearchParams) => void;
};

export default function FiltrosPropiedades({
  searchParams,
  cantidadPorPagina,
  actualizarFiltros,
}: Props) {

  // Obtenemos los estados y las funciones desde nuestro custom hook
  const {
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
  } = useFiltrosPropiedades({
    searchParams,
    cantidadPorPagina,
    actualizarFiltros,
  });

  return (
    <form className="filtros-propiedades" onSubmit={buscarPropiedades}>
      <h2>Buscar propiedades</h2>

      <div className="campos-filtros">
        <div>
          <label htmlFor="texto">Buscar</label>
          <input
            id="texto"
            type="text"
            placeholder="Casa con pileta..."
            value={texto}
            onChange={e => setTexto(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="zona">Zona</label>
          <input
            id="zona"
            type="text"
            placeholder="Ej: Palermo"
            value={zona}
            onChange={e => setZona(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="operacion">Operación</label>
          <select
            id="operacion"
            value={operacion}
            onChange={e => setOperacion(e.target.value)}
          >
            <option value="">Todas</option>
            <option value="VENTA">Venta</option>
            <option value="ALQUILER">Alquiler</option>
          </select>
        </div>

        <div>
          <label htmlFor="tipo">Tipo de propiedad</label>
          <select
            id="tipo"
            value={tipo}
            onChange={e => setTipo(e.target.value)}
          >
            <option value="">Todos</option>
            <option value="CASA">Casa</option>
            <option value="DEPARTAMENTO">Departamento</option>
            <option value="TERRENO">Terreno</option>
            <option value="LOCAL">Local</option>
          </select>
        </div>

        <div>
          <label htmlFor="moneda">Moneda</label>
          <select
            id="moneda"
            value={moneda}
            onChange={e => setMoneda(e.target.value)}
          >
            <option value="">Todas</option>
            <option value="USD">Dólares</option>
            <option value="ARS">Pesos</option>
          </select>
        </div>

        <div>
          <label htmlFor="precioMin">Precio mínimo</label>
          <input
            id="precioMin"
            type="number"
            min="0"
            placeholder="Desde"
            value={precioMin}
            onChange={e => setPrecioMin(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="precioMax">Precio máximo</label>
          <input
            id="precioMax"
            type="number"
            min="0"
            placeholder="Hasta"
            value={precioMax}
            onChange={e => setPrecioMax(e.target.value)}
          />
        </div>

       {/* No mostramos ambientes mínimos cuando buscamos terrenos. */}
        {tipo !== "TERRENO" && (
          <div>
            <label htmlFor="ambientesMin">Ambientes mínimos</label>
            <select
              id="ambientesMin"
              value={ambientesMin}
              onChange={e => setAmbientesMin(e.target.value)}
            >
              <option value="">Todos</option>
              <option value="1">1 o más</option>
              <option value="2">2 o más</option>
              <option value="3">3 o más</option>
              <option value="4">4 o más</option>
              <option value="5">5 o más</option>
            </select>
          </div>
        )}

        <div>
          <label htmlFor="ordenarPor">Ordenar por</label>
          <select
            id="ordenarPor"
            value={ordenarPor}
            onChange={e => setOrdenarPor(e.target.value)}
          >
            <option value="fecha">Más recientes</option>
            <option value="precio">Menor precio</option>
            <option value="superficie">Menor superficie</option>
          </select>
        </div>
      </div>

      {/* Características adicionales */}
      <div className="filtros-amenities">
        <h3>Características</h3>

        <div className="opciones-amenities">
          {OPCIONES_AMENITIES.map(amenity => (
            <label key={amenity.valor}>
              <input
                type="checkbox"
                checked={amenities.includes(amenity.valor)}
                onChange={() => cambiarAmenity(amenity.valor)}
              />
              {amenity.texto}
            </label>
          ))}
        </div>
      </div>

      {/* Error de validación */}
      {errorFiltros && (
        <p className="error-filtros">{errorFiltros}</p>
      )}

      <div className="botones-filtros">
        <button type="submit">Buscar propiedades</button>

        <button type="button" onClick={limpiarFiltros}>
          Limpiar filtros
        </button>
      </div>
    </form>
  );
}
