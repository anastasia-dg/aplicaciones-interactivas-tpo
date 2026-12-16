import { useEffect, useState } from "react";
import type { HistorialPrecio } from "../tipos/Alerta";
import { buscarHistorialPrecios } from "../servicios/propiedades";
import Cargando from "./Cargando";
import MensajeError from "./MensajeError";
import EstadoVacio from "./EstadoVacio";
import "../estilos/HistorialPrecios.css";

// Datos que recibe el componente.
type Props = {
  propiedadId: number;
};

export default function HistorialPrecios({ propiedadId }: Props) {

  // Guardamos los cambios de precio recibidos del backend
  const [historial, setHistorial] = useState<HistorialPrecio[]>([]);

  // Estados de carga y error.
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  // Consultamos el historial cuando cambia la propiedad
  useEffect(() => {

    let activo = true;

    async function cargarHistorial() {

      try {

        setCargando(true);
        setError("");

        const datos = await buscarHistorialPrecios(propiedadId);

        if (activo) {
          setHistorial(datos);
        }

      } catch (err) {

        if (activo) {
          setError(
            err instanceof Error ? err.message : "Ocurrió un error."
          );
        }

      } finally {

        if (activo) {
          setCargando(false);
        }
      }
    }

    cargarHistorial();

    return () => {
      activo = false;
    };

  }, [propiedadId]);


  // Determinamos qué tipo de cambio se realizó
  function obtenerTipoCambio(cambio: HistorialPrecio) {

    // Si cambió la moneda, no comparamos los importes
    if (cambio.monedaAnterior !== cambio.moneda) {
      return "Cambio de moneda";
    }

    const anterior = Number(cambio.precioAnterior);
    const nuevo = Number(cambio.precioNuevo);

    if (nuevo < anterior) {
      return "Baja";
    }

    if (nuevo > anterior) {
      return "Aumento";
    }

    return "Sin variación";
  }


  return (
    <section className="historial-precios">

      <h2>Historial de precios</h2>

      <p>Consultá los cambios de precio de esta propiedad.</p>

      {cargando && (
        <Cargando mensaje="Cargando historial de precios..." />
      )}

      {error && <MensajeError mensaje={error} />}

      {!cargando && !error && historial.length === 0 && (
        <EstadoVacio
          mensaje="Esta propiedad todavía no tiene cambios de precio registrados."
        />
      )}

      {!cargando && !error && historial.length > 0 && (

        <div className="contenedor-tabla-historial">

          <table className="tabla-historial">

            <thead>
              <tr>
                <th>Fecha</th>
                <th>Precio anterior</th>
                <th>Precio nuevo</th>
                <th>Cambio</th>
              </tr>
            </thead>

            <tbody>

              {/* Mostramos una fila por cada cambio de precio. */}
              {historial.map(cambio => {

                const tipoCambio = obtenerTipoCambio(cambio);

                return (
                  <tr key={cambio.id}>

                    <td>
                      {new Date(
                        cambio.fechaCreacion
                      ).toLocaleDateString("es-AR")}
                    </td>

                    <td>
                      {cambio.monedaAnterior}{" "}
                      {Number(
                        cambio.precioAnterior
                      ).toLocaleString("es-AR")}
                    </td>

                    <td>
                      {cambio.moneda}{" "}
                      {Number(
                        cambio.precioNuevo
                      ).toLocaleString("es-AR")}
                    </td>

                    <td
                      className={
                        tipoCambio === "Baja"
                          ? "cambio-baja"
                          : tipoCambio === "Aumento"
                            ? "cambio-aumento"
                            : ""
                      }
                    >
                      {tipoCambio}
                    </td>

                  </tr>
                );
              })}

            </tbody>

          </table>

        </div>

      )}

    </section>
  );
}
