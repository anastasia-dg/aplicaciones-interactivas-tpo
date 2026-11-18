// Importamos nuestra instancia de Axios
import { api } from "./api";

// Tipo de los datos que devuelve el inicio de sesión
export type RespuestaLogin = {
  token: string;
  vendedor: {
    id: number;
    inmobiliaria: {
      id: number;
    };
  };
};

// Tipo de los datos necesarios para registrar una cuenta
export type DatosRegistro = {
  vendedor: {
    nombreCompleto: string;
    email: string;
    contrasena: string;
    telefono: string | null;
  };

  inmobiliaria: {
    nombre: string;
    descripcion: string;
    telefonoContacto: string;
    emailContacto: string;
    direccionOficina: string | null;
    urlLogo: string | null;
  };
};

// INICIAR SESIÓN
export async function login(
  email: string,
  contrasena: string
): Promise<RespuestaLogin> {

  // Enviamos las credenciales al backend.
  const res = await api.post<RespuestaLogin>("/login", {
    email,
    contrasena,
  });

  // Axios devuelve los datos en la propiedad data
  return res.data;
}

// REGISTRAR VENDEDOR E INMOBILIARIA
export async function registrarVendedor(datos: DatosRegistro) {

  // Enviamos los datos del registro al backend.
  const res = await api.post("/registro", datos);

  return res.data;
}
