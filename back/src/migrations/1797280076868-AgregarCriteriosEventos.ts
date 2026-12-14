import { MigrationInterface, QueryRunner } from "typeorm";

export class AgregarCriteriosEventos1797280076868 implements MigrationInterface {
    name = 'AgregarCriteriosEventos1797280076868'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "criterios_eventos_alertas" ("id" SERIAL NOT NULL, "operacion" character varying(20) NOT NULL, "tipo" character varying(20), "moneda" character varying(3), "precioMin" numeric(14,2), "precioMax" numeric(14,2), "zonas" character varying array NOT NULL DEFAULT '{}', "ambientesMin" smallint, "amenities" character varying array NOT NULL DEFAULT '{}', "evento_id" integer NOT NULL, "alerta_id" integer NOT NULL, CONSTRAINT "PK_5b35d687711ed40338408285cc3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_criterio_evento_alerta" ON "criterios_eventos_alertas" ("evento_id", "alerta_id") `);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" ADD "operacion" character varying(20)`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" ADD "tipoPropiedad" character varying(20)`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" ADD "moneda" character varying(3)`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" ADD "precio" numeric(14,2)`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" ADD "zona" character varying(120)`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" ADD "ambientes" smallint`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" ADD "amenities" character varying array NOT NULL DEFAULT '{}'`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" ADD "capturaCompleta" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "criterios_eventos_alertas" ADD CONSTRAINT "FK_61c33cff53305e4b72a6f6ff98b" FOREIGN KEY ("evento_id") REFERENCES "eventos_alertas_pendientes"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "criterios_eventos_alertas" ADD CONSTRAINT "FK_c60eb971d2d9cbf102112b99549" FOREIGN KEY ("alerta_id") REFERENCES "alertas"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "criterios_eventos_alertas" DROP CONSTRAINT "FK_c60eb971d2d9cbf102112b99549"`);
        await queryRunner.query(`ALTER TABLE "criterios_eventos_alertas" DROP CONSTRAINT "FK_61c33cff53305e4b72a6f6ff98b"`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" DROP COLUMN "capturaCompleta"`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" DROP COLUMN "amenities"`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" DROP COLUMN "ambientes"`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" DROP COLUMN "zona"`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" DROP COLUMN "precio"`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" DROP COLUMN "moneda"`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" DROP COLUMN "tipoPropiedad"`);
        await queryRunner.query(`ALTER TABLE "eventos_alertas_pendientes" DROP COLUMN "operacion"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_criterio_evento_alerta"`);
        await queryRunner.query(`DROP TABLE "criterios_eventos_alertas"`);
    }

}
