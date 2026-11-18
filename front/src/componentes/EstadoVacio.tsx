//Este componente lo usamos cuando una búsqueda no devuelva 
// propiedades o cuando un vendedor todavía no tenga publicaciones
type Props = {
  mensaje: string;
};

export default function EstadoVacio({ mensaje }: Props) {
  return <p>{mensaje}</p>;
}