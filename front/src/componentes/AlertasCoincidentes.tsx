import { useEffect, useState } from "react";
import { contarAlertasCoincidentes } from "../servicios/propiedades";
import "../estilos/AlertasCoincidentes.css";

// Datos que recibe el componente.
type Props = {
  propiedadId: number;
  estado: string;
};

export default function AlertasCoincidentes({
  propiedadId,
  estado,
}: Props) {

  // Guardamos la cantidad de alertas coincidentes.
  const [cantidad, setCantidad] = useState(0);

  // Estados de carga y error.
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  // Consultamos la cantidad de alertas de la propiedad.
  useEffect(() => {

    let activo = true;

    async function cargarCantidad() {

      // Las propiedades no publicadas no generan coincidencias.
      if (estado !== "PUBLICADA") {
        setCantidad(0);
        setError("");
        setCargando(false);
        return;
      }

      try {

        setCargando(true);
        setError("");

        const datos = await contarAlertasCoincidentes(propiedadId);

        if (activo) {
          setCantidad(datos.cantidad);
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

    cargarCantidad();

    return () => {
      activo = false;
    };

  }, [propiedadId, estado]);


  return (
    <div className="alertas-coincidentes">

      {cargando ? (

        <p>Consultando alertas coincidentes...</p>

      ) : error ? (

        <p className="error-alertas-coincidentes">
          {error}
        </p>

      ) : (

        <p>
          Alertas activas coincidentes: <strong>{cantidad}</strong>
        </p>

      )}

    </div>
  );
}
