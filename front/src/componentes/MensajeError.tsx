type Props = {
  mensaje: string;
};

//role= "alert "ayuda a que las tecnologías de asistencia identifiquen el mensaje como un error importante

export default function MensajeError({ mensaje }: Props) {
  return (
    <p className="mensaje-error" role="alert"> 
      {mensaje}
    </p>
  );
}