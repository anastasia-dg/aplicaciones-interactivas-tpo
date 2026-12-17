import { useEffect, useState } from "react";
import type { SubmitEvent } from "react";
import type { CriteriosAlerta } from "../tipos/Alerta";
import { previsualizarAlerta, crearAlerta } from "../servicios/alertas";
import Cargando from "./Cargando";
import "../estilos/GuardarBusqueda.css";
import { Link } from "react-router-dom";
import Toast from "./Toast";

// Datos que recibe el componente
type Props = {
  criterios: CriteriosAlerta;
  cerrar: () => void;
};

export default function GuardarBusqueda({
  criterios,
  cerrar,
}: Props) {

  // Guardamos los datos ingresados por el interesado.
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");

  // Estados de la previsualización.
  const [cantidad, setCantidad] = useState<number | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  // Estados para crear la alerta.
  const [guardando, setGuardando] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState("");
  const [codigo, setCodigo] = useState("");
  const [mensajeCopiado, setMensajeCopiado] = useState("");

  useEffect(() => {

    let activo = true;

    async function cargarCoincidencias() {

      try {
        setCargando(true);
        setError("");

        const datos = await previsualizarAlerta(criterios);

        if (activo) {
          setCantidad(datos.cantidad);
        }

      } catch (error) {

        if (activo) {
          setError(
            error instanceof Error
              ? error.message
              : "No se pudieron consultar las coincidencias."
          );
        }

      } finally {

        if (activo) {
          setCargando(false);
        }
      }
    }

    cargarCoincidencias();

    // Evitamos actualizar los estados si se cerró
    return () => {
      activo = false;
    };

  }, [criterios]);


  // Creamos la alerta al enviar el formulario
  async function guardarAlerta(e: SubmitEvent<HTMLFormElement>) {

    e.preventDefault();
    setErrorFormulario("");

    if (guardando || cargando || cantidad === null) {
      return;
    }

    // Validamos que el nombre no esté vacío.
    if (!nombre.trim()) {
      setErrorFormulario("Ingresá tu nombre.");
      return;
    }

    // Validamos los caracteres y la cantidad de dígitos.
    const telefonoLimpio = telefono.replace(/\D/g, "");

    if (
      !/^\+?[\d\s().-]+$/.test(telefono.trim()) ||
      telefonoLimpio.length < 7 ||
      telefonoLimpio.length > 15
    ) {
      setErrorFormulario("Ingresá un teléfono válido.");
      return;
    }

    try {

      setGuardando(true);

      // Enviamos los criterios junto con los datos personales.
      const datos = await crearAlerta({
        ...criterios,
        nombre: nombre.trim(),
        telefono: telefono.trim(),
      });

      // Guardamos el código para mostrárselo al interesado.
      setCodigo(datos.codigoSeguimiento);

    } catch (error) {

      setErrorFormulario(
        error instanceof Error
          ? error.message
          : "No se pudo crear la alerta."
      );

    } finally {
      setGuardando(false);
    }
  }


  // Copiamos el código de seguimiento.
  async function copiarCodigo() {

    try {
      await navigator.clipboard.writeText(codigo);
      setMensajeCopiado("Código copiado correctamente.");

    } catch {
      setMensajeCopiado("Seleccioná el código para copiarlo manualmente.");
    }
  }


  return (
    <div className="fondo-guardar-busqueda">

      <section
        className="modal-guardar-busqueda"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-guardar-busqueda"
      >

        <div className="encabezado-guardar-busqueda">

          <h2 id="titulo-guardar-busqueda">
            {codigo ? "¡Alerta creada!" : "Guardar esta búsqueda"}
          </h2>

          <button
            type="button"
            className="cerrar-guardar-busqueda"
            onClick={cerrar}
            disabled={guardando}
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>

        {/* Mostramos la confirmación cuando se crea la alerta. */}
        {codigo ? (

          <div className="confirmacion-alerta">

            <p>
              Tu alerta se creó correctamente.
            </p>

            <p>
              Guardá tu código de seguimiento para consultar
              y administrar tu alerta más adelante.
            </p>

            <label htmlFor="codigo-seguimiento">
              Código de seguimiento
            </label>

            <input
              id="codigo-seguimiento"
              value={codigo}
              readOnly
            />

            <button
              type="button"
              onClick={copiarCodigo}
            >
              Copiar código
            </button>
            {/* Permite acceder directamente a la alerta creada. */}
            <Link
            to={`/alertas/${codigo}`}
            onClick={cerrar}
            className="enlace-consultar-alerta"
            >
            Consultar mi alerta
            </Link>

            {mensajeCopiado && <p>{mensajeCopiado}</p>}

            <button
              type="button"
              className="boton-cancelar-alerta"
              onClick={cerrar}
            >
              Finalizar
            </button>

          </div>

        ) : (

          <>

            <p>
              Recibí novedades sobre propiedades que
              coincidan con tu búsqueda.
            </p>

            {/* Mostramos los criterios que se van a guardar. */}
            <div className="resumen-alerta">

              <h3>Criterios de búsqueda</h3>

              <p>Operación: {criterios.operacion}</p>

              {criterios.tipo && (
                <p>Tipo: {criterios.tipo}</p>
              )}

              {criterios.moneda && (
                <p>Moneda: {criterios.moneda}</p>
              )}

              {criterios.zonas &&
                criterios.zonas.length > 0 && (
                  <p>Zonas: {criterios.zonas.join(", ")}</p>
                )}

              {criterios.precioMin !== undefined && (
                <p>
                  Precio mínimo: {criterios.precioMin.toLocaleString("es-AR")}
                </p>
              )}

              {criterios.precioMax !== undefined && (
                <p>
                  Precio máximo: {criterios.precioMax.toLocaleString("es-AR")}
                </p>
              )}

              {criterios.ambientesMin !== undefined && (
                <p>Ambientes mínimos: {criterios.ambientesMin}</p>
              )}

              {criterios.amenities &&
                criterios.amenities.length > 0 && (
                  <p>
                    Características: {criterios.amenities.join(", ")}
                  </p>
                )}

              {cargando && (
                <Cargando mensaje="Buscando coincidencias..." />
              )}

              <Toast mensaje={error} />

              {cantidad !== null && (
                <p className="cantidad-coincidencias">
                  {cantidad} propiedades coincidentes
                </p>
              )}

            </div>

            {/* Formulario con los datos del interesado. */}
            <form
              className="formulario-alerta"
              onSubmit={guardarAlerta}
            >

              <label htmlFor="nombre-alerta">Nombre</label>

              <input
                id="nombre-alerta"
                type="text"
                value={nombre}
                onChange={e => setNombre(e.target.value)}
                placeholder="Ingresá tu nombre"
                maxLength={120}
                required
              />

              <label htmlFor="telefono-alerta">Teléfono</label>

              <input
                id="telefono-alerta"
                type="tel"
                value={telefono}
                onChange={e => setTelefono(e.target.value)}
                placeholder="Ingresá tu teléfono"
                maxLength={30}
                required
              />

              {errorFormulario && (
                <Toast mensaje={errorFormulario} />
                )}

              <div className="botones-alerta">

                <button
                  type="button"
                  className="boton-cancelar-alerta"
                  onClick={cerrar}
                  disabled={guardando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={
                    guardando ||
                    cargando ||
                    cantidad === null ||
                    !!error
                  }
                >
                  {guardando ? "Guardando..." : "Crear alerta"}
                </button>

              </div>

            </form>

          </>
        )}

      </section>
    </div>
  );
}
