import { useState, useCallback } from "react";
import { Link } from "react-router";
import { useFetch } from "../hooks/useFetch";
import {
  listarMisPropiedades,
  eliminarPropiedad
} from "../servicios/propiedades";
import "../estilos/MisPropiedades.css";
import Cargando from "../componentes/Cargando";
import MensajeError from "../componentes/MensajeError";
import EstadoVacio from "../componentes/EstadoVacio";
import AlertasCoincidentes from "../componentes/AlertasCoincidentes";
import Paginacion from "../componentes/Paginacion";

export default function MisPropiedades() {

    // Guardamos la página actual.
    const [pagina, setPagina] = useState(1);

    // Cantidad de propiedades por página.
    const cantidadPorPagina = 10;

    // Preparamos los parámetros para consultar las propiedades.
    const obtenerPropiedades = useCallback(() => {

      const parametros = new URLSearchParams({
        page: String(pagina),
        limit: String(cantidadPorPagina),
      });

      return listarMisPropiedades(parametros);

    }, [pagina]);

    // Obtenemos las propiedades de la página seleccionada.
    const { datos, cargando, error, recargar } =
      useFetch(obtenerPropiedades);
      
    // Obtenemos las propiedades de la respuesta.
    // Si todavía no llegaron los datos, utilizamos un array vacío.
    const propiedades = datos?.propiedades ?? [];

    // Guardamos los errores que ocurren al eliminar.
    const [errorEliminar, setErrorEliminar] = useState("");

    // Guardamos el ID de la propiedad que estamos eliminando.
    const [eliminando, setEliminando] = useState<number | null>(null);

  
    // ELIMINAR UNA PROPIEDAD
    async function handleEliminarPropiedad(id: number) {

      // Pedimos confirmación antes de eliminar.
      const confirmar = window.confirm(
        "¿Estás segura de que querés eliminar esta propiedad? Esta acción no se puede deshacer."
      );

      // Si cancela, no continuamos.
      if (!confirmar) return;

      setErrorEliminar("");
      setEliminando(id);

      try {

        // Llamamos al servicio para eliminar la propiedad
        await eliminarPropiedad(id);

        // Si eliminamos la última propiedad de la página,
        // volvemos a la página anterior.
        if (propiedades.length === 1 && pagina > 1) {
          setPagina(anterior => anterior - 1);
        } else {
          recargar();
        }

      } catch (err) {

        // Mostramos el error que devuelve el backend.
        setErrorEliminar(
          err instanceof Error ? err.message : "Ocurrió un error."
        );

      } finally {

        // Habilitamos nuevamente los botones.
        setEliminando(null);
      }
    }



  // Mostramos el componente de carga mientras esperamos al backend
  if (cargando) {
   return <Cargando mensaje="Cargando propiedades..." />;
  }

  return (
    <main className="pagina-mis-propiedades">

      <h1>Mis propiedades</h1>

      {/* Enlace al formulario */}
      <Link to="/panel/propiedades/nueva" className="boton-nueva">
        Publicar propiedad
      </Link>

      {/* Mostramos un error si ocurre algún problema. */}
      {error && <MensajeError mensaje={error} />}
      {errorEliminar && <MensajeError mensaje={errorEliminar} />}

      {/* Mostramos un mensaje si el vendedor no tiene propiedades. */}
      {!error && propiedades.length === 0 && (
        <EstadoVacio mensaje="Todavía no tenés propiedades cargadas." />
      )}

      {/* Mostramos una tarjeta por cada propiedad. */}
      <div className="lista-mis-propiedades">
        {propiedades.map((propiedad) => {

          // Buscamos la foto marcada como portada.
          const portada = propiedad.fotos?.find((foto) => foto.esPortada);

          return (
            <article className="tarjeta-mi-propiedad" key={propiedad.id}>

              {/* Mostramos la foto si existe */}
              {portada && (
                <img src={portada.url} alt={propiedad.titulo} />
              )}

              <div>
                <h2>{propiedad.titulo}</h2>

                <p>{propiedad.zona}</p>

                <p>
                  <strong>
                    {propiedad.moneda} {Number(propiedad.precio).toLocaleString("es-AR")}
                  </strong>
                </p>

                <p>Estado: {propiedad.estado}</p>

                {/* Mostramos la demanda de las propiedades publicadas. */}
                {propiedad.estado === "PUBLICADA" && (
                  <AlertasCoincidentes
                    propiedadId={propiedad.id}
                    estado={propiedad.estado}
                  />
                )}

                
            {/* Acciones disponibles para cada propiedad */}
            <div className="acciones-mi-propiedad">

            {/* Accedemos al formulario de edición */}
            <Link
                to={`/panel/propiedades/${propiedad.id}/editar`}
                className="boton-editar-propiedad"
            >
                Editar propiedad
            </Link>

            {/* No permitimos eliminar propiedades finalizadas */}
            {!["VENDIDA", "ALQUILADA", "CANCELADA"].includes(propiedad.estado) && (
                <button
                type="button"
                className="boton-eliminar-propiedad"
                onClick={() => handleEliminarPropiedad(propiedad.id)}
                disabled={eliminando !== null}
                >
                {eliminando === propiedad.id ? "Eliminando..." : "Eliminar"}
                </button>
            )}

            </div>

              </div>

            </article>
          );
        })}
      </div>
      {/* Permite navegar entre las páginas de propiedades. */}
      {datos && datos.paginacion.totalPaginas > 1 && (
        <Paginacion
          pagina={pagina}
          totalPaginas={datos.paginacion.totalPaginas}
          cambiarPagina={setPagina}
        />
      )}

    </main>
  );
}
