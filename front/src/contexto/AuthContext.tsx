import { createContext, useState } from "react";
import type { ReactNode } from "react";
import { login } from "../servicios/auth";

// Definimos qué datos y funciones estarán disponibles
// para los componentes que utilicen el contexto
type AuthContextTipo = {
  token: string | null;
  inmobiliariaId: string | null;
  autenticado: boolean;

  iniciarSesion: (
    email: string,
    contrasena: string
  ) => Promise<void>;

  cerrarSesion: () => void;
};

// createContext permite compartir información entre componentes
// sin necesidad de pasarla mediante props
export const AuthContext =
  createContext<AuthContextTipo | null>(null);


// El Provider es el componente encargado de compartir
// la información de la sesión con toda la aplicación.
// children representa los componentes que están dentro del Provider
export function AuthProvider({ children }: { children: ReactNode }) {

  // Guardamos el token en un estado.
  // Lo recuperamos de localStorage para mantener la sesión
  // aunque el usuario recargue la página.
  const [token, setToken] = useState<string | null>(
    () => localStorage.getItem("token")
  );

  // Guardamos el ID de la inmobiliaria del vendedor.
  const [inmobiliariaId, setInmobiliariaId] =
    useState<string | null>(
      () => localStorage.getItem("inmobiliariaId")
    );


  // INICIAR SESIÓN
  async function iniciarSesion(
    email: string,
    contrasena: string
  ) {

    // Llamamos al servicio de autenticación,
    // que se encarga de enviar la petición al backend.
    const datos = await login(email, contrasena);

    // Obtenemos el ID de la inmobiliaria de la respuesta.
    const id = String(datos.vendedor.inmobiliaria.id);

    // Guardamos los datos en localStorage para que
    // no se pierdan al recargar la página.
    localStorage.setItem("token", datos.token);
    localStorage.setItem("inmobiliariaId", id);

    // Actualizamos los estados para que los componentes
    // sepan que el vendedor inició sesión.
    setToken(datos.token);
    setInmobiliariaId(id);
  }


  // CERRAR SESIÓN
  function cerrarSesion() {

    // Eliminamos los datos guardados en localStorage.
    localStorage.removeItem("token");
    localStorage.removeItem("inmobiliariaId");

    // Vaciamos los estados para indicar que
    // ya no hay una sesión iniciada.
    setToken(null);
    setInmobiliariaId(null);
  }


  // El atributo value contiene todos los datos y funciones
  // que queremos compartir con los demás componentes.
  return (
    <AuthContext.Provider
      value={{
        token,
        inmobiliariaId,
        autenticado: !!token, // Convierte el token en un booleano
        iniciarSesion,
        cerrarSesion,
      }}
    >
      {/* Componentes que tendrán acceso al contexto */}
      {children}
      
    </AuthContext.Provider>
  );
}