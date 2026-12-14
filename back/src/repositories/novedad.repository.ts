import { EntityManager } from "typeorm";
import { Novedad } from "../entities/novedad.entity";

class NovedadRepository {

  // CREAR UNA NOVEDAD

  async crear(
    datos: Partial<Novedad>,
    manager: EntityManager
  ): Promise<boolean> {

    // Insertamos la novedad en la base de datos
    const resultado = await manager
      .getRepository(Novedad)
      .createQueryBuilder()
      .insert()
      .into(Novedad)
      .values(datos)

      // Si la novedad ya existe,
      // evitamos insertarla nuevamente.
      .orIgnore()

      // Devolvemos el ID de la novedad insertada.
      .returning("id")
      .execute();

    // Si se inserto una novedad, devuelve true
    // Si ya existia, devuelve false
    return resultado.raw.length > 0;
  }

}

// Creamos una instancia
export const novedadRepository =
  new NovedadRepository();
