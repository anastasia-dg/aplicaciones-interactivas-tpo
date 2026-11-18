import axios from "axios";

// Obtenemos la dirección del backend desde las variables de entorno
export const API_URL =
  import.meta.env.VITE_API_URL ?? "http://localhost:3000";

// Creamos una instancia de Axios para centralizar las peticiones
export const api = axios.create({
  baseURL: API_URL,
});

// INTERCEPTOR DE PETICIONES
// Se ejecuta antes de enviar cada petición al backend
api.interceptors.request.use((config) => {

  // Recuperamos el token del vendedor
  const token = localStorage.getItem("token");

  // Si existe un token, lo agregamos automáticamente.
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Devolvemos la configuración de la petición.
  return config;
});


// INTERCEPTOR DE RESPUESTAS
// Se ejecuta cada vez que recibimos una respuesta del backend
api.interceptors.response.use(

  // Si la petición fue exitosa, devolvemos la respuesta.
  (response) => response,

  // Si la petición falló, procesamos el error.
  (error) => {

    // Obtenemos el código de estado HTTP.
    const estado = error.response?.status;

    // Obtenemos los datos del error enviados por el backend.
    const datos = error.response?.data;

    // Recuperamos el mensaje del backend.
    const mensaje =
      datos?.error ||
      datos?.mensaje ||
      datos?.message ||
      "No se pudo completar la solicitud.";

    // Si recibimos un 401 y tenemos una sesión iniciada,
    // eliminamos los datos de la sesión
    if (estado === 401 && localStorage.getItem("token")) {

      localStorage.removeItem("token");
      localStorage.removeItem("inmobiliariaId");

      // Redirigimos al usuario al login.
      window.location.href = "/login";
    }

    // Devolvemos el error para mostrarlo en el componente.
    return Promise.reject(new Error(mensaje));
  }
);