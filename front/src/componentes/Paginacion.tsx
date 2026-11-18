import "../estilos/Inicio.css";

// Definimos los datos que recibe el componente.
type Props = {
  pagina: number;
  totalPaginas: number;
  cambiarPagina: (pagina: number) => void;
  /*Significa que el componente recibe una función por props
- pagina: number: la función recibe un número.
- void: no esperamos que devuelva un resultado 
la funcion es setPagina*/
};

// Componente encargado de mostrar la paginación
export default function Paginacion({
  pagina,
  totalPaginas,
  cambiarPagina,
}: Props) {

  // Si solo existe una página, no mostramos los botones
  if (totalPaginas <= 1) return null;

  return (
    <div className="paginacion">

      {/* Volvemos a la página anterior. */}
      <button
        type="button"
        disabled={pagina === 1}
        onClick={() => cambiarPagina(pagina - 1)}
      >
        Anterior
      </button>

      {/* Mostramos la página actual y el total. */}
      <span>
        Página {pagina} de {totalPaginas}
      </span>

      {/* Avanzamos a la siguiente página. */}
      <button
        type="button"
        disabled={pagina >= totalPaginas}
        onClick={() => cambiarPagina(pagina + 1)}
      >
        Siguiente
      </button>

    </div>
  );
}
