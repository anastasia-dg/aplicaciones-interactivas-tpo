import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Alerta } from "./alerta.entity";
import { EventoAlertaPendiente } from
  "./evento-alerta-pendiente.entity";
import {
  TipoOperacion,
  TipoPropiedad,
} from "./enums";


// Conserva los criterios de una alerta
// en el momento en que ocurre un evento.

@Entity("criterios_eventos_alertas")

@Index(
  "UQ_criterio_evento_alerta",
  ["evento", "alerta"],
  { unique: true }
)

export class CriterioEventoAlerta {

  @PrimaryGeneratedColumn()
  id!: number;


  // Evento al que pertenecen los criterios.
  @ManyToOne(() => EventoAlertaPendiente, {
    nullable: false,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "evento_id" })
  evento!: EventoAlertaPendiente;


  // Alerta a la que pertenecen los criterios.
  @ManyToOne(() => Alerta, {
    nullable: false,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "alerta_id" })
  alerta!: Alerta;


  // Operacion solicitada.
  @Column({
    type: "varchar",
    length: 20,
  })
  operacion!: TipoOperacion;


  // Tipo de propiedad solicitado.
  @Column({
    type: "varchar",
    length: 20,
    nullable: true,
  })
  tipo!: TipoPropiedad | null;


  // Moneda solicitada.
  @Column({
    type: "varchar",
    length: 3,
    nullable: true,
  })
  moneda!: "ARS" | "USD" | null;


  // Precio minimo.
  @Column({
    type: "decimal",
    precision: 14,
    scale: 2,
    nullable: true,
  })
  precioMin!: string | null;


  // Precio maximo.
  @Column({
    type: "decimal",
    precision: 14,
    scale: 2,
    nullable: true,
  })
  precioMax!: string | null;


  // Zonas solicitadas.
  @Column({
    type: "varchar",
    array: true,
    default: () => "'{}'",
  })
  zonas!: string[];


  // Cantidad minima de ambientes.
  @Column({
    type: "smallint",
    nullable: true,
  })
  ambientesMin!: number | null;


  // Amenities solicitadas.
  @Column({
    type: "varchar",
    array: true,
    default: () => "'{}'",
  })
  amenities!: string[];
}
