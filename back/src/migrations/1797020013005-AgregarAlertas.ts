import { MigrationInterface, QueryRunner } from "typeorm";

export class AgregarAlertas1797020013005 implements MigrationInterface {
    name = 'AgregarAlertas1797020013005'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."alertas_operacion_enum" AS ENUM('VENTA', 'ALQUILER')`);
        await queryRunner.query(`CREATE TYPE "public"."alertas_tipo_enum" AS ENUM('CASA', 'DEPARTAMENTO', 'TERRENO', 'LOCAL')`);
        await queryRunner.query(`CREATE TYPE "public"."alertas_estado_enum" AS ENUM('ACTIVA', 'PAUSADA', 'VENCIDA')`);
        await queryRunner.query(`CREATE TABLE "alertas" ("id" SERIAL NOT NULL, "nombre" character varying(120) NOT NULL, "telefono" character varying(30) NOT NULL, "codigoSeguimiento" character varying(64) NOT NULL, "operacion" "public"."alertas_operacion_enum" NOT NULL, "tipo" "public"."alertas_tipo_enum", "moneda" character varying(3), "precioMin" numeric(14,2), "precioMax" numeric(14,2), "zonas" character varying array NOT NULL DEFAULT '{}', "ambientesMin" smallint, "amenities" character varying array NOT NULL DEFAULT '{}', "estado" "public"."alertas_estado_enum" NOT NULL DEFAULT 'ACTIVA', "ultimaVisita" TIMESTAMP NOT NULL DEFAULT now(), "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_98f5a514c4ef295399aee7fe5cc" UNIQUE ("codigoSeguimiento"), CONSTRAINT "PK_b474c4021f8d6e4e13383ef1106" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_a1dda718176423799e1f23fd42" ON "alertas" ("telefono") `);
        await queryRunner.query(`CREATE TABLE "historial_precios" ("id" SERIAL NOT NULL, "precioAnterior" numeric(14,2) NOT NULL, "precioNuevo" numeric(14,2) NOT NULL, "monedaAnterior" character varying(3) NOT NULL, "moneda" character varying(3) NOT NULL, "fechaCreacion" TIMESTAMP NOT NULL DEFAULT now(), "propiedad_id" integer NOT NULL, CONSTRAINT "PK_de85b67b8b7238f4b60c05d72ac" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_04d36da343febdf28972fc45d8" ON "historial_precios" ("propiedad_id") `);
        await queryRunner.query(`CREATE TYPE "public"."novedades_tipo_enum" AS ENUM('NUEVA_PUBLICACION', 'BAJA_DE_PRECIO')`);
        await queryRunner.query(`CREATE TABLE "novedades" ("id" SERIAL NOT NULL, "tipo" "public"."novedades_tipo_enum" NOT NULL, "vista" boolean NOT NULL DEFAULT false, "fechaCreacion" TIMESTAMP NOT NULL DEFAULT now(), "alerta_id" integer NOT NULL, "propiedad_id" integer NOT NULL, "historial_precio_id" integer, CONSTRAINT "CHK_novedad_historial" CHECK ((
    ("tipo" = 'NUEVA_PUBLICACION'
      AND "historial_precio_id" IS NULL)
    OR
    ("tipo" = 'BAJA_DE_PRECIO'
      AND "historial_precio_id" IS NOT NULL)
  )), CONSTRAINT "PK_3ee04ab14e73b9b6d9f486ca27a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_novedad_baja_precio" ON "novedades" ("alerta_id", "historial_precio_id") WHERE "tipo" = 'BAJA_DE_PRECIO'`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_novedad_publicacion" ON "novedades" ("alerta_id", "propiedad_id") WHERE "tipo" = 'NUEVA_PUBLICACION'`);
        await queryRunner.query(`ALTER TYPE "public"."actividades_tipo_enum" RENAME TO "actividades_tipo_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."actividades_tipo_enum" AS ENUM('COMENTARIO', 'SOLICITUD_VISITA', 'CAMBIO_ESTADO_PROPIEDAD', 'RESEÑA', 'ALERTAS_NUEVA_PUBLICACION', 'ALERTAS_BAJA_DE_PRECIO')`);
        await queryRunner.query(`ALTER TABLE "actividades" ALTER COLUMN "tipo" TYPE "public"."actividades_tipo_enum" USING "tipo"::"text"::"public"."actividades_tipo_enum"`);
        await queryRunner.query(`DROP TYPE "public"."actividades_tipo_enum_old"`);
        await queryRunner.query(`ALTER TABLE "historial_precios" ADD CONSTRAINT "FK_04d36da343febdf28972fc45d86" FOREIGN KEY ("propiedad_id") REFERENCES "propiedades"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "novedades" ADD CONSTRAINT "FK_5fe744d8127370dffc524abbc96" FOREIGN KEY ("alerta_id") REFERENCES "alertas"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "novedades" ADD CONSTRAINT "FK_bcae2f4ee03d65f360ac295c67d" FOREIGN KEY ("propiedad_id") REFERENCES "propiedades"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "novedades" ADD CONSTRAINT "FK_001afa90c6a77d7e7320af562fd" FOREIGN KEY ("historial_precio_id") REFERENCES "historial_precios"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "novedades" DROP CONSTRAINT "FK_001afa90c6a77d7e7320af562fd"`);
        await queryRunner.query(`ALTER TABLE "novedades" DROP CONSTRAINT "FK_bcae2f4ee03d65f360ac295c67d"`);
        await queryRunner.query(`ALTER TABLE "novedades" DROP CONSTRAINT "FK_5fe744d8127370dffc524abbc96"`);
        await queryRunner.query(`ALTER TABLE "historial_precios" DROP CONSTRAINT "FK_04d36da343febdf28972fc45d86"`);
        await queryRunner.query(`CREATE TYPE "public"."actividades_tipo_enum_old" AS ENUM('COMENTARIO', 'SOLICITUD_VISITA', 'CAMBIO_ESTADO_PROPIEDAD', 'RESEÑA')`);
        await queryRunner.query(`ALTER TABLE "actividades" ALTER COLUMN "tipo" TYPE "public"."actividades_tipo_enum_old" USING "tipo"::"text"::"public"."actividades_tipo_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."actividades_tipo_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."actividades_tipo_enum_old" RENAME TO "actividades_tipo_enum"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_novedad_publicacion"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_novedad_baja_precio"`);
        await queryRunner.query(`DROP TABLE "novedades"`);
        await queryRunner.query(`DROP TYPE "public"."novedades_tipo_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_04d36da343febdf28972fc45d8"`);
        await queryRunner.query(`DROP TABLE "historial_precios"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a1dda718176423799e1f23fd42"`);
        await queryRunner.query(`DROP TABLE "alertas"`);
        await queryRunner.query(`DROP TYPE "public"."alertas_estado_enum"`);
        await queryRunner.query(`DROP TYPE "public"."alertas_tipo_enum"`);
        await queryRunner.query(`DROP TYPE "public"."alertas_operacion_enum"`);
    }

}
