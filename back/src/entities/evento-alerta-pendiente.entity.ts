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
import { TipoNovedad } from "./enums";


// Representa un evento pendiente de generar novedades

@Entity("eventos_alertas_pendientes")
export class EventoAlertaPendiente {

  // Identificador unico del evento.
  @PrimaryGeneratedColumn()
  id!: number;

  // Clave unica para identificar el evento
  // y evitar registrarlo mas de una vez.
  @Column({
    type: "varchar",
    length: 100,
    unique: true,
  })
  clave!: string;


  // Indica si es una publicacion o una baja de precio.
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


  // Cambio de precio relacionado.
  // Solo corresponde a las bajas de precio.
  @ManyToOne(() => HistorialPrecio, {
    nullable: true,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "historial_precio_id" })
  historialPrecio!: HistorialPrecio | null;


  // Guardamos los IDs de las alertas que coincidieron
  // en el momento de producirse el evento.
  @Column({
    type: "integer",
    array: true,
    default: () => "'{}'",
  })
  alertasIds!: number[];


  // Indica si ya generamos las novedades.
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


  // Guardamos el ultimo error, si hubo alguno.
  @Column({
    type: "text",
    nullable: true,
  })
  ultimoError!: string | null;


  // Fecha en la que se genero el evento.
  @CreateDateColumn()
  fechaCreacion!: Date;


  // Fecha en la que se proceso correctamente.
  @Column({
    type: "timestamp",
    nullable: true,
  })
  fechaProcesado!: Date | null;
}
