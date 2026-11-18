import { useContext } from "react";
import { AuthContext } from "../contexto/AuthContext";

// Hook personalizado para acceder a la autenticación
export function useAuth() {

  // Obtenemos los datos compartidos por el contexto.
  const contexto = useContext(AuthContext);

  // Comprobamos que el contexto esté disponible.
  if (!contexto) {
    throw new Error(
      "useAuth debe utilizarse dentro de AuthProvider"
    );
  }

  // Devolvemos los datos y las funciones de autenticación
  return contexto;
}
