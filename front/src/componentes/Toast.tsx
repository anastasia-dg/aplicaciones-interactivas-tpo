import { useEffect, useState } from "react";
import "../estilos/Toast.css";

// Datos que recibe el componente.
type Props = {
  mensaje: string;
};

export default function Toast({ mensaje }: Props) {

  // Controlamos si el mensaje está visible
  const [visible, setVisible] = useState(true);

  useEffect(() => {

    setVisible(true);

    // Ocultamos el mensaje después de 5 segundos
    const temporizador = setTimeout(() => {
      setVisible(false);
    }, 5000);

    return () => clearTimeout(temporizador);

  }, [mensaje]);

  if (!visible || !mensaje) return null;

  return (
    <div className="toast-error" role="alert">

      <p>{mensaje}</p>

      <button
        type="button"
        onClick={() => setVisible(false)}
        aria-label="Cerrar mensaje"
      >
        ×
      </button>

    </div>
  );
}