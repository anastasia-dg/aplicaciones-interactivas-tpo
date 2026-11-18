import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

// Componente que protege las rutas privadas del vendedor.
export default function RutaProtegida() {

  // Consultamos si el vendedor tiene una sesión iniciada.
  const { autenticado } = useAuth();

  // useLocation nos permite conocer la ruta actual
  const location = useLocation();

  // Si no está autenticado, lo enviamos al login.
  if (!autenticado) {
    return (
      <Navigate
        to="/login"
        replace //reemplaza la entrada actual del historial de navegación
        //state permite enviar información a otra ruta
        //desde: guarda la ubicación a la que quería ingresar el vendedor
        state={{ desde: location }}
      />
    );
  }

  // Si está autenticado, mostramos la página solicitada
  return <Outlet />;
}
