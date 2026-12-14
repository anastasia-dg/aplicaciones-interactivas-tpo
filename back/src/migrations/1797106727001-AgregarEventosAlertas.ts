import { MigrationInterface, QueryRunner } from "typeorm";

export class AgregarEventosAlertas1797106727001 implements MigrationInterface {
    name = 'AgregarEventosAlertas1797106727001'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."eventos_alertas_pendientes_tipo_enum" AS ENUM('NUEVA_PUBLICACION', 'BAJA_DE_PRECIO')`);
        await queryRunner.query(`CREATE TABLE "eventos_alertas_pendientes" ("id" SERIAL NOT NULL, "clave" character varying(100) NOT NULL, "tipo" "public"."eventos_alertas_pendientes_tipo_enum" NOT NULL, "alertasIds" integer array NOT NULL DEFAULT '{}', "procesado" boolean NOT NULL DEFAULT false, "intentos" integer NOT NULL DEFAULT '0', "ultimoError" text, "fechaCreacion" TIMESTAMP NOT NULL DEFAULT now(), "fechaProcesado" TIMESTAMP, "propiedad_id" integer NOT NULL, "historial_precio_id" integer, CONSTRAINT "UQ_f60db0f91ab4f6d148e0ff29856" UNIQUE ("clave"), CONSTRAINT "PK_772fdf7444081e8aefe5654feb2" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" ADD CONSTRAINT "FK_c737e7270e59956b7ddb4866d3d" FOREIGN KEY ("propiedad_id") REFERENCES "propiedades"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" ADD CONSTRAINT "FK_180f07240626701e93727cfb9a4" FOREIGN KEY ("historial_precio_id") REFERENCES "historial_precios"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" DROP CONSTRAINT "FK_180f07240626701e93727cfb9a4"`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" DROP CONSTRAINT "FK_c737e7270e59956b7ddb4866d3d"`);
        await queryRunner.query(`DROP TABLE "eventos_alertas_pendientes"`);
        await queryRunner.query(`DROP TYPE "public"."eventos_alertas_pendientes_tipo_enum"`);
    }

}
