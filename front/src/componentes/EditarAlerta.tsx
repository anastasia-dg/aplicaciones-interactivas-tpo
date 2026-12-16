import { useState } from "react";
import type { SubmitEvent } from "react";
import type { Alerta, CriteriosAlerta } from "../tipos/Alerta";
import { OPCIONES_AMENITIES } from "../tipos/amenities";
import { editarAlerta, previsualizarAlerta } from "../servicios/alertas";
import MensajeError from "./MensajeError";
import "../estilos/EditarAlerta.css";

// Datos que recibe el componente.
type Props = {
  alerta: Alerta;
  cerrar: () => void;
  actualizar: () => void;
};

export default function EditarAlerta({
  alerta,
  cerrar,
  actualizar,
}: Props) {

  // Recuperamos los criterios actuales de la alerta.
  const criterios = alerta.criterios;

  // Inicializamos los campos con los valores guardados.
  const [operacion, setOperacion] = useState(criterios.operacion);
  const [tipo, setTipo] = useState(criterios.tipo ?? "");
  const [moneda, setMoneda] = useState(criterios.moneda ?? "");
  const [zonas, setZonas] = useState(criterios.zonas?.join(", ") ?? "");

  const [precioMin, setPrecioMin] = useState(
    String(criterios.precioMin ?? "")
  );

  const [precioMax, setPrecioMax] = useState(
    String(criterios.precioMax ?? "")
  );

  const [ambientesMin, setAmbientesMin] = useState(
    String(criterios.ambientesMin ?? "")
  );

  const [amenities, setAmenities] = useState<string[]>(
    criterios.amenities ?? []
  );

  // Estados de carga, errores y coincidencias.
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [cantidad, setCantidad] = useState<number | null>(null);

  // Agregamos o quitamos un amenity.
  function cambiarAmenity(amenity: string) {

    setAmenities(anteriores =>
      anteriores.includes(amenity)
        ? anteriores.filter(a => a !== amenity)
        : [...anteriores, amenity]
    );
  }

  // Preparamos y validamos los criterios ingresados.
  function prepararCriterios(): CriteriosAlerta {

    // Convertimos las zonas ingresadas en un arreglo.
    const listaZonas = zonas
      .split(",")
      .map(zona => zona.trim())
      .filter(Boolean);

    if (operacion !== "VENTA" && operacion !== "ALQUILER") {
      throw new Error("Seleccioná una operación.");
    }

    if (listaZonas.length > 5) {
      throw new Error("Solo podés seleccionar hasta cinco zonas.");
    }

    // Validamos que exista al menos otro criterio.
    if (
      !tipo &&
      !moneda &&
      !precioMin &&
      !precioMax &&
      !ambientesMin &&
      listaZonas.length === 0 &&
      amenities.length === 0
    ) {
      throw new Error(
        "Seleccioná al menos un criterio además de la operación."
      );
    }

    // Si hay precios, la moneda es obligatoria.
    if ((precioMin || precioMax) && !moneda) {
      throw new Error("Seleccioná una moneda.");
    }

    // Validamos que los precios sean mayores a cero.
    if (
      (precioMin && Number(precioMin) <= 0) ||
      (precioMax && Number(precioMax) <= 0)
    ) {
      throw new Error("Los precios deben ser mayores a cero.");
    }

    // El precio mínimo no puede superar al máximo.
    if (
      precioMin &&
      precioMax &&
      Number(precioMin) > Number(precioMax)
    ) {
      throw new Error(
        "El precio mínimo no puede ser mayor al máximo."
      );
    }

    // Preparamos los datos que enviaremos al backend.
    const datos: CriteriosAlerta = {
      operacion,
      zonas: listaZonas,
      amenities,
    };

    if (tipo) datos.tipo = tipo;
    if (moneda) datos.moneda = moneda;
    if (precioMin) datos.precioMin = Number(precioMin);
    if (precioMax) datos.precioMax = Number(precioMax);

    if (tipo !== "TERRENO" && ambientesMin) {
      datos.ambientesMin = Number(ambientesMin);
    }

    return datos;
  }

  // PREVISUALIZAR LAS NUEVAS COINCIDENCIAS
  async function previsualizar() {

    setError("");
    setCantidad(null);
    setCargando(true);

    try {

      const datos = prepararCriterios();

      const respuesta = await previsualizarAlerta(datos);

      setCantidad(respuesta.cantidad);

    } catch (err) {

      setError(
        err instanceof Error ? err.message : "Ocurrió un error."
      );

    } finally {
      setCargando(false);
    }
  }

  // GUARDAR LOS NUEVOS CRITERIOS
  async function guardarCambios(e: SubmitEvent<HTMLFormElement>) {

    e.preventDefault();

    if (guardando || cargando) return;

    setError("");
    setGuardando(true);

    try {

      const datos = prepararCriterios();

      // Enviamos los criterios y el código de seguimiento.
      await editarAlerta(alerta.codigoSeguimiento, datos);

      // Actualizamos la información de la página.
      actualizar();

      // Cerramos el formulario.
      cerrar();

    } catch (err) {

      setError(
        err instanceof Error ? err.message : "Ocurrió un error."
      );

    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="fondo-guardar-busqueda">

      <section
        className="modal-guardar-busqueda modal-editar-alerta"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-editar-alerta"
      >

        <div className="encabezado-guardar-busqueda">

          <h2 id="titulo-editar-alerta">Editar criterios</h2>

          <button
            type="button"
            className="cerrar-guardar-busqueda"
            onClick={cerrar}
            disabled={guardando || cargando}
            aria-label="Cerrar"
          >
            ×
          </button>

        </div>

        <p>
          Modificá los criterios de tu búsqueda.
          Tu código de seguimiento seguirá siendo el mismo.
        </p>

        <form
          className="formulario-editar-alerta"
          onSubmit={guardarCambios}
          onChange={() => setCantidad(null)}
        >

          <fieldset disabled={guardando || cargando}>

            <div className="campos-filtros">

              <div>
                <label htmlFor="editar-operacion">Operación</label>

                <select
                  id="editar-operacion"
                  value={operacion}
                  onChange={e => setOperacion(e.target.value)}
                  required
                >
                  <option value="VENTA">Venta</option>
                  <option value="ALQUILER">Alquiler</option>
                </select>
              </div>

              <div>
                <label htmlFor="editar-tipo">Tipo de propiedad</label>

                <select
                  id="editar-tipo"
                  value={tipo}
                  onChange={e => {
                    setTipo(e.target.value);

                    if (e.target.value === "TERRENO") {
                      setAmbientesMin("");
                    }
                  }}
                >
                  <option value="">Todos</option>
                  <option value="CASA">Casa</option>
                  <option value="DEPARTAMENTO">Departamento</option>
                  <option value="TERRENO">Terreno</option>
                  <option value="LOCAL">Local</option>
                </select>
              </div>

              <div>
                <label htmlFor="editar-moneda">Moneda</label>

                <select
                  id="editar-moneda"
                  value={moneda}
                  onChange={e => setMoneda(e.target.value)}
                >
                  <option value="">Todas</option>
                  <option value="USD">Dólares</option>
                  <option value="ARS">Pesos</option>
                </select>
              </div>

              <div>
                <label htmlFor="editar-zonas">Zonas</label>

                <input
                  id="editar-zonas"
                  type="text"
                  value={zonas}
                  onChange={e => setZonas(e.target.value)}
                  placeholder="Centro, Palermo..."
                />

                <small>Hasta 5 zonas separadas por comas.</small>
              </div>

              <div>
                <label htmlFor="editar-precio-min">Precio mínimo</label>

                <input
                  id="editar-precio-min"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={precioMin}
                  onChange={e => setPrecioMin(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="editar-precio-max">Precio máximo</label>

                <input
                  id="editar-precio-max"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={precioMax}
                  onChange={e => setPrecioMax(e.target.value)}
                />
              </div>

              {/* No mostramos ambientes si es un terreno. */}
              {tipo !== "TERRENO" && (

                <div>
                  <label htmlFor="editar-ambientes">
                    Ambientes mínimos
                  </label>

                  <select
                    id="editar-ambientes"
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

            </div>

            {/* Reutilizamos las opciones de amenities. */}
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

          </fieldset>

          {error && <MensajeError mensaje={error} />}

          {cantidad !== null && (
            <p className="cantidad-coincidencias">
              {cantidad} propiedades coincidentes
            </p>
          )}

          <div className="botones-alerta">

            <button
              type="button"
              className="boton-cancelar-alerta"
              onClick={cerrar}
              disabled={guardando || cargando}
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={previsualizar}
              disabled={guardando || cargando}
            >
              {cargando ? "Consultando..." : "Previsualizar"}
            </button>

            <button
              type="submit"
              disabled={guardando || cargando}
            >
              {guardando ? "Guardando..." : "Guardar cambios"}
            </button>

          </div>

        </form>

      </section>

    </div>
  );
}