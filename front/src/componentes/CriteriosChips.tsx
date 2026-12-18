import type { CriteriosAlerta } from "../tipos/Alerta";
import "../estilos/CriteriosChips.css";

type Props = {
  criterios: CriteriosAlerta;
};

export default function CriteriosChips({ criterios }: Props) {

  return (
    <div className="criterios-chips">

      <span>{criterios.operacion}</span>

      {criterios.tipo && (
        <span>{criterios.tipo}</span>
      )}

      {criterios.moneda && (
        <span>{criterios.moneda}</span>
      )}

      {criterios.precioMin !== undefined && (
        <span>
          Desde {criterios.precioMin.toLocaleString("es-AR")}
        </span>
      )}

      {criterios.precioMax !== undefined && (
        <span>
          Hasta {criterios.precioMax.toLocaleString("es-AR")}
        </span>
      )}

      {criterios.ambientesMin !== undefined && (
        <span>
          {criterios.ambientesMin} ambientes o más
        </span>
      )}

      {/* Mostramos una etiqueta por cada zona. */}
      {criterios.zonas?.map(zona => (
        <span key={`zona-${zona}`}>{zona}</span>
      ))}

      {/* Mostramos una etiqueta por cada amenity. */}
      {criterios.amenities?.map(amenity => (
        <span key={`amenity-${amenity}`}>
          {amenity.replaceAll("_", " ")}
        </span>
      ))}

    </div>
  );
}