import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Index,
  Check,
} from "typeorm";

import { Alerta } from "./alerta.entity";
import { Propiedad } from "./propiedad.entity";
import { HistorialPrecio } from "./historial-precio.entity";
import { TipoNovedad } from "./enums";

@Entity("novedades")

// Evita repetir una nueva publicación
// para la misma alerta y propiedad
@Index(
  "UQ_novedad_publicacion",
  ["alerta", "propiedad"],
  {
    unique: true,
    where: `"tipo" = 'NUEVA_PUBLICACION'`,
  }
)

// Evita repetir una baja de precio
// para la misma alerta y cambio de precio.
@Index(
  "UQ_novedad_baja_precio",
  ["alerta", "historialPrecio"],
  {
    unique: true,
    where: `"tipo" = 'BAJA_DE_PRECIO'`,
  }
)

// Una baja debe tener un historial relacionado.
// Una nueva publicación no debe tenerlo.
@Check(
  "CHK_novedad_historial",
  `(
    ("tipo" = 'NUEVA_PUBLICACION'
      AND "historial_precio_id" IS NULL)
    OR
    ("tipo" = 'BAJA_DE_PRECIO'
      AND "historial_precio_id" IS NOT NULL)
  )`
)

export class Novedad {

  // Identificador único.
  @PrimaryGeneratedColumn()
  id!: number;

  // Alerta que recibe la novedad.
  @ManyToOne(
    () => Alerta,
    (alerta) => alerta.novedades,
    {
      nullable: false,
      onDelete: "CASCADE",
    }
  )
  @JoinColumn({ name: "alerta_id" })
  alerta!: Alerta;

  // Propiedad relacionada con la novedad.
  @ManyToOne(() => Propiedad, {
    nullable: false,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "propiedad_id" })
  propiedad!: Propiedad;

  // Tipo de novedad.
  @Column({
    type: "enum",
    enum: TipoNovedad,
  })
  tipo!: TipoNovedad;

  // Cambio de precio relacionado.
  // Solo se utiliza para las bajas de precio.
  @ManyToOne(() => HistorialPrecio, {
    nullable: true,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "historial_precio_id" })
  historialPrecio!: HistorialPrecio | null;

  // Indica si el interesado ya vio la novedad.
  @Column({
    type: "boolean",
    default: false,
  })
  vista!: boolean;

  // Fecha y hora de creación.
  @CreateDateColumn()
  fechaCreacion!: Date;
}
