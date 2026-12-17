import { useEffect, useState } from "react";
import type { SubmitEvent } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import type { Alerta } from "../tipos/Alerta";
import {
  consultarAlerta,
  cambiarEstadoAlerta,
  marcarNovedadesComoVistas,
  eliminarAlerta,
} from "../servicios/alertas";
import Cargando from "../componentes/Cargando";
import EstadoVacio from "../componentes/EstadoVacio";
import Paginacion from "../componentes/Paginacion";
import "../estilos/SeguimientoAlerta.css";
import EditarAlerta from "../componentes/EditarAlerta";
import "../estilos/GuardarBusqueda.css";
import "../estilos/Inicio.css";
import "../estilos/EditarAlerta.css";
import Toast from "../componentes/Toast";

export default function SeguimientoAlerta() {

  // Recuperamos el código de seguimiento desde la URL.
  const { codigo } = useParams();
  const navigate = useNavigate();

  // Guardamos el código ingresado por el interesado.
  const [codigoIngresado, setCodigoIngresado] = useState(codigo ?? "");

  // Guardamos los datos que recibimos del backend.
  const [alerta, setAlerta] = useState<Alerta | null>(null);

  // Controlamos si está abierto el formulario de edición.
  const [editando, setEditando] = useState(false);

  // Estados de carga y error.
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [actualizando, setActualizando] = useState(false);
  const [mensaje, setMensaje] = useState("");

  // Estados para filtrar y paginar las novedades.
  const [pagina, setPagina] = useState(1);
  const [tipo, setTipo] = useState("");

  const cantidadPorPagina = 10;

  // Utilizamos este estado para volver a consultar la alerta
  // después de realizar alguna modificación.
  const [recargar, setRecargar] = useState(0);




  // CONSULTAR LOS DATOS DE LA ALERTA
  useEffect(() => {

    // Si no hay código, mostramos el formulario de búsqueda.
    if (!codigo) {
      setAlerta(null);
      setCargando(false);
      return;
    }

    let activo = true;

    async function cargarAlerta() {

      try {

        setCargando(true);
        setError("");

        // Preparamos los parámetros de paginación.
        const parametros = new URLSearchParams({
          page: String(pagina),
          limit: String(cantidadPorPagina),
        });

        // Agregamos el tipo de novedad si fue seleccionado.
        if (tipo) {
          parametros.set("tipo", tipo);
        }

        const datos = await consultarAlerta(
          codigo!,
          parametros
        );

        // Guardamos los datos recibidos.
        if (activo) {
          setAlerta(datos);
        }

      } catch (err) {

        if (activo) {
          setAlerta(null);

          setError(
            err instanceof Error
              ? err.message
              : "No se pudo consultar la alerta."
          );
        }

      } finally {

        if (activo) {
          setCargando(false);
        }
      }
    }

    cargarAlerta();

    // Evitamos actualizar los estados si salimos de la página.
    return () => {
      activo = false;
    };

  }, [codigo, pagina, tipo, recargar]);


  // BUSCAR UNA ALERTA MEDIANTE SU CÓDIGO
  function buscarAlerta(e: SubmitEvent<HTMLFormElement>) {

    e.preventDefault();

    setError("");
    setMensaje("");

    const codigoLimpio = codigoIngresado.trim().toLowerCase();

    // Comprobamos que el código tenga el formato correcto.
    if (!/^[a-f0-9]{64}$/.test(codigoLimpio)) {
      setError("Ingresá un código de seguimiento válido.");
      return;
    }

    // Volvemos a la primera página y limpiamos los filtros.
    setPagina(1);
    setTipo("");

    // Si ingresamos el mismo código, volvemos a consultar.
    setRecargar(anterior => anterior + 1);

    // Navegamos a la página de seguimiento.
    navigate(`/alertas/${codigoLimpio}`);
  }


  // PAUSAR O REACTIVAR LA ALERTA
  async function actualizarEstado(estado: string) {

    if (!codigo || actualizando) return;

    setError("");
    setMensaje("");
    setActualizando(true);

    try {

      await cambiarEstadoAlerta(codigo, estado);

      setMensaje(
        estado === "ACTIVA"
          ? "La alerta se reactivó correctamente."
          : "La alerta se pausó correctamente."
      );

      // Volvemos a consultar los datos actualizados.
      setRecargar(anterior => anterior + 1);

    } catch (err) {

      setError(
        err instanceof Error ? err.message : "Ocurrió un error."
      );

    } finally {
      setActualizando(false);
    }
  }


  // MARCAR UNA NOVEDAD COMO VISTA
  async function marcarComoVista(id: number) {

    if (!codigo || actualizando) return;

    setError("");
    setMensaje("");
    setActualizando(true);

    try {

      await marcarNovedadesComoVistas(codigo, {
        todas: false,
        ids: [id],
      });

      // Consultamos nuevamente para actualizar el contador.
      setRecargar(anterior => anterior + 1);

    } catch (err) {

      setError(
        err instanceof Error ? err.message : "Ocurrió un error."
      );

    } finally {
      setActualizando(false);
    }
  }


  // MARCAR TODAS LAS NOVEDADES COMO VISTAS
  async function marcarTodasComoVistas() {

    if (!codigo || actualizando) return;

    setError("");
    setMensaje("");
    setActualizando(true);

    try {

      await marcarNovedadesComoVistas(codigo, {
        todas: true,
      });

      setMensaje("Las novedades se marcaron como vistas.");

      setRecargar(anterior => anterior + 1);

    } catch (err) {

      setError(
        err instanceof Error ? err.message : "Ocurrió un error."
      );

    } finally {
      setActualizando(false);
    }
  }


  // ELIMINAR LA ALERTA
  async function borrarAlerta() {

    if (!codigo || actualizando) return;

    // Pedimos confirmación antes de eliminar definitivamente.
    if (!window.confirm(
      "¿Querés eliminar esta alerta y todas sus novedades?"
    )) {
      return;
    }

    setError("");
    setMensaje("");
    setActualizando(true);

    try {

      await eliminarAlerta(codigo);

      // Limpiamos los datos de la alerta eliminada.
      setAlerta(null);
      setCodigoIngresado("");
      setPagina(1);
      setTipo("");

      setMensaje("La alerta se eliminó correctamente.");

      navigate("/alertas");

    } catch (err) {

      setError(
        err instanceof Error ? err.message : "Ocurrió un error."
      );

    } finally {
      setActualizando(false);
    }
  }


  return (
    <main className="pagina-seguimiento-alerta">

      <Link to="/">Volver al inicio</Link>

      <h1>Mis alertas</h1>

      <p>
        Ingresá tu código de seguimiento para consultar
        y administrar tu alerta.
      </p>

      {/* Formulario para buscar una alerta. */}
      <form
        className="formulario-seguimiento"
        onSubmit={buscarAlerta}
      >

        <label htmlFor="codigo-alerta">
          Código de seguimiento
        </label>

        <div className="campo-seguimiento">

          <input
            id="codigo-alerta"
            type="text"
            value={codigoIngresado}
            onChange={e => setCodigoIngresado(e.target.value)}
            placeholder="Ingresá tu código de seguimiento"
            required
          />

          <button
            type="submit"
            disabled={cargando || actualizando}
          >
            Consultar alerta
          </button>

        </div>

      </form>

      {/* Mensajes de carga, error y confirmación. */}
      {cargando && <Cargando mensaje="Cargando alerta..." />}

      <Toast mensaje={error} />

      {mensaje && (
        <p className="mensaje-alerta-exito">{mensaje}</p>
      )}

      {/* Mostramos los datos cuando encontramos la alerta. */}
      {alerta && !cargando && (
        <>

          <section className="informacion-alerta">

            <div className="titulo-alerta">

              <h2>Hola, {alerta.nombre}</h2>

              <span
                className={`estado-alerta ${alerta.estado.toLowerCase()}`}
              >
                {alerta.estado}
              </span>

            </div>

            <p>Teléfono: {alerta.telefonoOculto}</p>

            <p>
              Fecha de creación:{" "}
              {new Date(alerta.createdAt).toLocaleDateString("es-AR")}
            </p>

            <h3>Criterios de búsqueda</h3>

            <div className="criterios-seguimiento">

              <p>Operación: {alerta.criterios.operacion}</p>

              {alerta.criterios.tipo && (
                <p>Tipo: {alerta.criterios.tipo}</p>
              )}

              {alerta.criterios.moneda && (
                <p>Moneda: {alerta.criterios.moneda}</p>
              )}

              {alerta.criterios.precioMin !== undefined && (
                <p>
                  Precio mínimo:{" "}
                  {alerta.criterios.precioMin.toLocaleString("es-AR")}
                </p>
              )}

              {alerta.criterios.precioMax !== undefined && (
                <p>
                  Precio máximo:{" "}
                  {alerta.criterios.precioMax.toLocaleString("es-AR")}
                </p>
              )}

              {alerta.criterios.zonas &&
                alerta.criterios.zonas.length > 0 && (
                  <p>Zonas: {alerta.criterios.zonas.join(", ")}</p>
                )}

              {alerta.criterios.ambientesMin !== undefined && (
                <p>
                  Ambientes mínimos: {alerta.criterios.ambientesMin}
                </p>
              )}

              {alerta.criterios.amenities &&
                alerta.criterios.amenities.length > 0 && (
                  <p>
                    Características:{" "}
                    {alerta.criterios.amenities.join(", ")}
                  </p>
                )}

            </div>

            {/* Explicamos por qué una alerta está vencida. */}
            {alerta.estado === "VENCIDA" && (
              <p className="aviso-alerta">
                Tu alerta venció por inactividad.
                Podés reactivarla para recibir novedades nuevamente.
              </p>
            )}

            <div className="acciones-seguimiento">
                <button
                type="button"
                onClick={() => setEditando(true)}
                disabled={actualizando}
                >
                Editar criterios
                </button>

              {alerta.estado === "ACTIVA" ? (

                <button
                  onClick={() => actualizarEstado("PAUSADA")}
                  disabled={actualizando}
                >
                  Pausar alerta
                </button>

              ) : (

                <button
                  onClick={() => actualizarEstado("ACTIVA")}
                  disabled={actualizando}
                >
                  Reactivar alerta
                </button>

              )}

              <button
                className="boton-eliminar-alerta"
                onClick={borrarAlerta}
                disabled={actualizando}
              >
                Eliminar alerta
              </button>

            </div>

          </section>

          {/* Mostramos las novedades relacionadas con la alerta. */}
          <section className="seccion-novedades">

            <h2>Novedades</h2>

            <p>
              Novedades sin ver: <strong>{alerta.sinVer}</strong>
            </p>

            <div className="filtros-novedades">

              <div>

                <label htmlFor="tipo-novedad">
                  Tipo de novedad
                </label>

                <select
                  id="tipo-novedad"
                  value={tipo}
                  disabled={actualizando}
                  onChange={e => {
                    setTipo(e.target.value);
                    setPagina(1);
                  }}
                >
                  <option value="">Todas</option>
                  <option value="NUEVA_PUBLICACION">
                    Nuevas publicaciones
                  </option>
                  <option value="BAJA_DE_PRECIO">
                    Bajas de precio
                  </option>
                </select>

              </div>

              <button
                onClick={marcarTodasComoVistas}
                disabled={actualizando || alerta.sinVer === 0}
              >
                Marcar todas como vistas
              </button>

            </div>

            {alerta.novedades.length === 0 && (
              <EstadoVacio
                mensaje="No hay novedades para mostrar."
              />
            )}

            {/* Creamos una tarjeta por cada novedad. */}
            {alerta.novedades.map(novedad => (

              <article
                key={novedad.id}
                className={
                `tarjeta-novedad
                ${!novedad.vista ? "sin-ver" : ""}
                ${!novedad.disponible ? "no-disponible" : ""}`
                }
              >

                <div className="informacion-novedad">

                  <h3>
                    {novedad.tipo === "NUEVA_PUBLICACION"
                      ? "Nueva publicación"
                      : "Bajó de precio"}
                  </h3>

                  <h4>{novedad.propiedad.titulo}</h4>

                  {/* Mostramos el cambio de precio asociado. */}
                  {novedad.historialPrecio && (

                    <div className="precios-novedad">

                      <p className="precio-anterior">
                        {novedad.historialPrecio.monedaAnterior}{" "}
                        {Number(
                          novedad.historialPrecio.precioAnterior
                        ).toLocaleString("es-AR")}
                      </p>

                      <p className="precio-nuevo">
                        {novedad.historialPrecio.moneda}{" "}
                        {Number(
                          novedad.historialPrecio.precioNuevo
                        ).toLocaleString("es-AR")}
                      </p>
                      {/* Calculamos el porcentaje que disminuyó el precio. */}
                        <p className="porcentaje-baja">
                        Bajó un {
                            (
                            (1 - Number(novedad.historialPrecio.precioNuevo) /
                            Number(novedad.historialPrecio.precioAnterior)) * 100
                            ).toFixed(0)
                        }%
                        </p>
                    </div>

                  )}

                  <p>
                    Precio actual: {novedad.propiedad.moneda}{" "}
                    {Number(
                      novedad.propiedad.precio
                    ).toLocaleString("es-AR")}
                  </p>

                  <small>
                    {new Date(
                      novedad.fechaCreacion
                    ).toLocaleString("es-AR")}
                  </small>

                  <p className="lectura-novedad">
                    {novedad.vista ? "Vista" : "Sin ver"}
                  </p>

                  {/* Solo mostramos el enlace si sigue publicada. */}
                  {novedad.disponible ? (

                    <Link to={`/propiedades/${novedad.propiedad.id}`}>
                      Ver propiedad
                    </Link>

                  ) : (

                    <p className="propiedad-no-disponible">
                      Esta propiedad ya no está disponible.
                    </p>

                  )}

                </div>

                <div className="acciones-seguimiento">

                  {!novedad.vista && (
                    <button
                      onClick={() => marcarComoVista(novedad.id)}
                      disabled={actualizando}
                    >
                      Marcar como vista
                    </button>
                  )}

                </div>

              </article>

            ))}

            <Paginacion
              pagina={pagina}
              totalPaginas={alerta.totalPaginas}
              cambiarPagina={setPagina}
            />

          </section>

        </>
      )}
      {/* Mostramos el formulario para editar los criterios. */}
        {editando && alerta && !cargando && (
        <EditarAlerta
            alerta={alerta}
            cerrar={() => setEditando(false)}
            actualizar={() => {
            setMensaje("Los criterios se actualizaron correctamente.");
            setPagina(1);
            setRecargar(anterior => anterior + 1);
            }}
        />
        )}

    </main>
  );
}
