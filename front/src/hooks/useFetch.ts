import { useState, useEffect } from "react";

// Hook para obtener datos desde el backend
// T representa el tipo de datos que esperamos recibir
export function useFetch<T>(peticion: () => Promise<T>) {

  // Guardamos los datos recibidos
  const [datos, setDatos] = useState<T | null>(null);

  // Controlamos la carga y los errores.
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  // Permite solicitar nuevamente los datos
  const [actualizacion, setActualizacion] = useState(0);

  useEffect(() => {

    // Evita actualizar los estados si el componente
    // se desmontó o comenzó una nueva petición
    let activo = true;

    async function cargarDatos() {

      setCargando(true);
      setError("");

      try {

        // Acá ejecutamos la función que recibimos como parámetro
        const resultado = await peticion();

        //No estamos cancelando la petición al backend, solamente estamos
        // ignorando su respuesta cuando ya no corresponde utilizarla.
        if (activo) {
          setDatos(resultado);
        }

      } catch (err) {

        if (activo) {
          setError(
            err instanceof Error
              ? err.message
              : "Ocurrió un error."
          );
        }

      } finally {

        if (activo) {
          setCargando(false);
        }
      }
    }

    cargarDatos();

    // Cleanup: se ejecuta al desmontar el componente
    // o antes de volver a ejecutar el effect
    /*El cleanup evita que una respuesta anterior actualice 
    los estados cuando ya no corresponde, aunque no cancela la petición HTTP en sí. */
    return () => {
      activo = false;
    };

  }, [peticion, actualizacion]); //El useEffect vuelve a ejecutarse cuando cambia alguna de esas dos dependencias


  // Al cambiar el estado, useEffect vuelve a cargar los datos.
  function recargar() {
    setActualizacion(anterior => anterior + 1);
  }

  // Devolvemos lo que necesitarán los componentes.
  return {
    datos,
    cargando,
    error,
    recargar,
  };
}
