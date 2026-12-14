import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Index,
} from "typeorm";

import { Propiedad } from "./propiedad.entity";

// Representa el historial de cambios de precio.
@Entity("historial_precios")
export class HistorialPrecio {

  // Identificador único del cambio.
  @PrimaryGeneratedColumn()
  id!: number;

  // Precio que tenía antes de la edición.
  @Column({
    type: "decimal",
    precision: 14,
    scale: 2,
  })
  precioAnterior!: string;

  // Precio después de la edición.
  @Column({
    type: "decimal",
    precision: 14,
    scale: 2,
  })
  precioNuevo!: string;

  // Moneda anterior de la propiedad.
  @Column({
    type: "varchar",
    length: 3,
  })
  monedaAnterior!: "ARS" | "USD";

  // Moneda después de la edición.
  @Column({
    type: "varchar",
    length: 3,
  })
  moneda!: "ARS" | "USD";

  // Una propiedad puede tener muchos cambios de precio.
  @Index()
  @ManyToOne(() => Propiedad, {
    nullable: false,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "propiedad_id" })
  propiedad!: Propiedad;

  // Fecha y hora del cambio.
  @CreateDateColumn()
  fechaCreacion!: Date;
}
