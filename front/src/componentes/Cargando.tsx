type Props = {
  mensaje?: string; //opcional
};

export default function Cargando({
  mensaje = "Cargando...",
}: Props) {
  return (
    <p role="status" aria-live="polite">
      {mensaje}
    </p>
  );
}