import { Link } from "react-router-dom";
import type { Propiedad } from "../tipos/Propiedad";

// Definimos los datos que recibe el componente
type Props = {
  propiedad: Propiedad;
};

// Componente que muestra una propiedad en forma de tarjeta.
export default function TarjetaPropiedad({ propiedad }: Props) {

  // Buscamos la foto marcada como portada
  const portada = propiedad.fotos?.find(
    (foto) => foto.esPortada
  );

  // Formateamos el precio para mostrarlo correctamente.
  const precio = Number(propiedad.precio).toLocaleString("es-AR");

  return (
    <article className="tarjeta-propiedad">

      {/* Mostramos la portada si existe. */}
      {portada ? (
        <img
          src={portada.url}
          alt={propiedad.titulo}
        />
      ) : (
        <div className="sin-foto">Sin imagen</div>
      )}

      <div className="contenido-tarjeta">

        <p className="operacion">{propiedad.operacion}</p>

         {/* Mostramos la etiqueta si tuvo una baja reciente. */}
        {propiedad.bajoDePrecio && (
          <span className="etiqueta-baja-precio">
            Bajó de precio
          </span>
        )}

        <h2>{propiedad.titulo}</h2>

        <p className="precio">
          {propiedad.moneda} {precio}
        </p>

        <p>{propiedad.zona}</p>

        <p>
          {propiedad.tipo}
          {propiedad.ambientes != null &&
            ` · ${propiedad.ambientes} ambientes`}
        </p>

        {/* Navegamos al detalle de esta propiedad. */}
        <Link to={`/propiedades/${propiedad.id}`}>
          Ver propiedad
        </Link>

      </div>
    </article>
  );
}
