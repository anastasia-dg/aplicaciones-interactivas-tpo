import {
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  OneToMany,
  Index,
} from "typeorm";

import {
  TipoOperacion,
  TipoPropiedad,
  EstadoAlerta,
} from "./enums";

import { Novedad } from "./novedad.entity";

// Representa la tabla alertas de la base de datos
@Entity("alertas")
export class Alerta {

  // Identificador único de la alerta.
  @PrimaryGeneratedColumn()
  id!: number;

  // Nombre del interesado.
  @Column({ type: "varchar", length: 120 })
  nombre!: string;

  // Teléfono del interesado.
  @Index()//Facilita las consultas por teléfono
  @Column({ type: "varchar", length: 30 })
  telefono!: string;

  // Código único para acceder a la alerta.
  @Column({
    type: "varchar",
    length: 64,
    unique: true,
  })
  codigoSeguimiento!: string;

  // Operación obligatoria: venta o alquiler.
  @Column({
    type: "enum",
    enum: TipoOperacion,
  })
  operacion!: TipoOperacion;

  // Tipo de propiedad opcional.
  @Column({
    type: "enum",
    enum: TipoPropiedad,
    nullable: true,
  })
  tipo!: TipoPropiedad | null;

  // Moneda opcional.
  @Column({
    type: "varchar",
    length: 3,
    nullable: true,
  })
  moneda!: "ARS" | "USD" | null;

  // Precio mínimo opcional.
  @Column({
    type: "decimal",
    precision: 14,
    scale: 2,
    nullable: true,
  })
  precioMin!: string | null;

  // Precio máximo opcional.
  @Column({
    type: "decimal",
    precision: 14,
    scale: 2,
    nullable: true,
  })
  precioMax!: string | null;

  // Zonas elegidas por el interesado.
  @Column({
    type: "varchar",
    array: true,
    default: () => "'{}'",
  })
  zonas!: string[];

  // Cantidad mínima de ambientes.
  @Column({
    type: "smallint",
    nullable: true,
  })
  ambientesMin!: number | null;

  // Amenities que debe tener la propiedad.
  @Column({
    type: "varchar",
    array: true,
    default: () => "'{}'",
  })
  amenities!: string[];

  // Estado actual de la alerta.
  @Column({
    type: "enum",
    enum: EstadoAlerta,
    default: EstadoAlerta.ACTIVA,
  })
  estado!: EstadoAlerta;

  // Última vez que el interesado abrió su alerta.
  @Column({
    type: "timestamp",
    default: () => "CURRENT_TIMESTAMP",
  })
  ultimaVisita!: Date;

  // Una alerta puede tener muchas novedades.
  @OneToMany(
    () => Novedad,
    (novedad) => novedad.alerta
  )
  novedades!: Novedad[];

  // Fecha de creación automática.
  @CreateDateColumn()
  createdAt!: Date;

  // Fecha de actualización automática.
  @UpdateDateColumn()
  updatedAt!: Date;
}
