import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router"; //para cambiar de pagina desde el codigo, sin hacer click en un enlace
import "../estilos/Login.css";
import { useAuth } from "../hooks/useAuth";

export default function Login() {

    // Guardamos los datos del formulario.
    const [email, setEmail] = useState("");
    const [contrasena, setContrasena] = useState("");
    // Controla si la contraseña se muestra o se oculta.
    const [mostrarContrasena, setMostrarContrasena] = useState(false);

    // Controlamos los errores y el envío.
    const [error, setError] = useState("");
    const [cargando, setCargando] = useState(false);

    // Permite cambiar de página desde el código.
    const navigate = useNavigate();

    // Recuperamos la información de la navegación
    const location = useLocation();

    // Obtenemos la ruta solicitada antes del login
    // Si no existe, utilizamos el panel principal
       /*location: contiene la información de la ubicación actual dentro de la aplicación.
        state: contiene la información que enviamos desde otra ruta.
        ?.: permite acceder a una propiedad sin generar un error si state es null o undefined.
        desde: es el nombre que elegimos para guardar la ubicación anterior
        pathname: indica la ruta de la página.
        search: contiene los parámetros de la URL.
        hash: indica un fragmento o sección dentro de la página. */
    const destino = location.state?.desde
    ? location.state.desde.pathname +
        location.state.desde.search +
        location.state.desde.hash
    : "/panel";

    // Obtenemos la función de inicio de sesión del contexto.
    const { iniciarSesion: loginContexto } = useAuth();
        
    // Se ejecuta cuando enviamos el formulario
    async function iniciarSesion(e: React.SubmitEvent<HTMLFormElement>) {

        e.preventDefault(); //evitar el comportamiento predeterminado de un evento
        setError("");
        setCargando(true);

    try {

        // El contexto se encarga de iniciar y guardar la sesión.
        await loginContexto(email, contrasena);

        // Volvemos a la página que el vendedor quería visitar.
        navigate(destino, { replace: true });

    } catch (err) {

        // Mostramos el error si falla el inicio de sesión.
        setError(
        err instanceof Error ? err.message : "Ocurrió un error."
        );

    } finally {
        setCargando(false);
    }
    }


    return (
        <main className="pagina-login">

            <h1>Iniciar sesión</h1>
            <p>Ingresá con tu cuenta de vendedor.</p>

            {/* Formulario de inicio de sesión. */}
            <form onSubmit={iniciarSesion}>

                <label htmlFor="email">Correo electrónico</label>
                <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />

                
                <label htmlFor="contrasena">Contraseña</label>

                <div className="campo-contrasena">

                    <input
                        id="contrasena"
                        type={mostrarContrasena ? "text" : "password"}
                        value={contrasena}
                        onChange={(e) => setContrasena(e.target.value)}
                        required
                    />

                    {/* Cambia la visibilidad de la contraseña */}
                    <button
                        type="button"
                        className="boton-mostrar-contrasena"
                        onClick={() => setMostrarContrasena(!mostrarContrasena)}
                    >
                        {mostrarContrasena ? "Ocultar" : "Mostrar"}
                    </button>

                </div>

                {/* Mostramos el error si existe. */}
                {error && <p className="error-login">{error}</p>}

                {/* Deshabilitamos el botón mientras se envía. */}
                <button type="submit" disabled={cargando}>
                    {cargando ? "Ingresando..." : "Iniciar sesión"}
                </button>

            </form>
            {/* Enlace para registrar un vendedor con su inmobiliaria */}
            <p className="enlace-registro">
                ¿Todavía no tenés una cuenta?{" "}
                <Link to="/registro">Registrá tu inmobiliaria</Link>
            </p>
        </main>
    );
}
