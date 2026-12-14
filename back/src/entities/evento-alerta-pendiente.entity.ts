import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Propiedad } from "./propiedad.entity";
import { HistorialPrecio } from "./historial-precio.entity";
import {
  TipoNovedad,
  TipoOperacion,
  TipoPropiedad,
} from "./enums";


@Entity("eventos_alertas_pendientes")
export class EventoAlertaPendiente {

  // Identificador unico del evento.
  @PrimaryGeneratedColumn()
  id!: number;


  // Clave unica para evitar eventos duplicados.
  @Column({
    type: "varchar",
    length: 100,
    unique: true,
  })
  clave!: string;


  // Tipo de evento ocurrido.
  @Column({
    type: "enum",
    enum: TipoNovedad,
  })
  tipo!: TipoNovedad;


  // Propiedad que genero el evento.
  @ManyToOne(() => Propiedad, {
    nullable: false,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "propiedad_id" })
  propiedad!: Propiedad;


  // Cambio de precio relacionado con el evento.
  @ManyToOne(() => HistorialPrecio, {
    nullable: true,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "historial_precio_id" })
  historialPrecio!: HistorialPrecio | null;


  // IDs de las alertas coincidentes.
  @Column({
    type: "integer",
    array: true,
    default: () => "'{}'",
  })
  alertasIds!: number[];


  // CARACTERISTICAS DE LA PROPIEDAD
  // EN EL MOMENTO DEL EVENTO

  @Column({
    type: "varchar",
    length: 20,
    nullable: true,
  })
  operacion!: TipoOperacion | null;


  @Column({
    type: "varchar",
    length: 20,
    nullable: true,
  })
  tipoPropiedad!: TipoPropiedad | null;


  @Column({
    type: "varchar",
    length: 3,
    nullable: true,
  })
  moneda!: "ARS" | "USD" | null;


  @Column({
    type: "decimal",
    precision: 14,
    scale: 2,
    nullable: true,
  })
  precio!: string | null;


  @Column({
    type: "varchar",
    length: 120,
    nullable: true,
  })
  zona!: string | null;


  @Column({
    type: "smallint",
    nullable: true,
  })
  ambientes!: number | null;


  @Column({
    type: "varchar",
    array: true,
    default: () => "'{}'",
  })
  amenities!: string[];


  // Indica si se guardaron los criterios
  // correspondientes al momento del evento.
  @Column({
    type: "boolean",
    default: false,
  })
  capturaCompleta!: boolean;


  // Indica si el evento ya fue procesado.
  @Column({
    type: "boolean",
    default: false,
  })
  procesado!: boolean;


  // Cantidad de intentos fallidos.
  @Column({
    type: "integer",
    default: 0,
  })
  intentos!: number;


  // Mensaje del ultimo error.
  @Column({
    type: "text",
    nullable: true,
  })
  ultimoError!: string | null;


  // Fecha en la que ocurrio el evento.
  @CreateDateColumn()
  fechaCreacion!: Date;


  // Fecha en la que termino el procesamiento.
  @Column({
    type: "timestamp",
    nullable: true,
  })
  fechaProcesado!: Date | null;
}
