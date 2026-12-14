import { EntityManager, Repository } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { HistorialPrecio } from "../entities/historial-precio.entity";
import { EstadoPropiedad } from "../entities/enums";

class HistorialPrecioRepository {

  // Obtenemos el repositorio de TypeORM
  private get repository(): Repository<HistorialPrecio> {
    return AppDataSource.getRepository(HistorialPrecio);
  }

  // CREAR UN REGISTRO EN EL HISTORIAL

  crear(
    datos: Partial<HistorialPrecio>,
    manager: EntityManager
  ): Promise<HistorialPrecio> {

    // Utilizamos el manager de la transaccion
    // para guardar el cambio de precio
    const repository = manager.getRepository(HistorialPrecio);

    // Creamos el objeto en memoria.
    const historial = repository.create(datos);

    // Guardamos el registro en la base de datos
    return repository.save(historial);
  }


  // BUSCAR EL HISTORIAL DE UNA PROPIEDAD

  buscarPorPropiedad(
    propiedadId: number
  ): Promise<HistorialPrecio[]> {

    return this.repository.find({

      // Buscamos solamente los cambios
      // de precio de esta propiedad
      where: {
        propiedad: {
          id: propiedadId,
        },
      },

      // Mostramos primero los cambios mas recientes
      order: {
        fechaCreacion: "DESC",
        id: "DESC",
      },
    });
  }

    // BUSCAR PROPIEDADES QUE BAJARON DE PRECIO
    async buscarPropiedadesConBajaReciente(
    propiedadesIds: number[]
    ): Promise<number[]> {

    // Si no hay propiedades, no hacemos la consulta.
    if (propiedadesIds.length === 0) {
        return [];
    }

    // Obtenemos la fecha de hace 30 dias.
    const fechaLimite = new Date();

    fechaLimite.setDate(
        fechaLimite.getDate() - 30
    );

    // Buscamos los cambios de precio.
    const resultados = await this.repository
        .createQueryBuilder("historial")

        // Relacionamos el historial con la propiedad.
        .innerJoin("historial.propiedad", "propiedad")

        // Obtenemos los IDs sin repetirlos
        .select("DISTINCT propiedad.id", "id")

        // Buscamos solamente las propiedades recibidas.
        .where("propiedad.id IN (:...propiedadesIds)", {
        propiedadesIds,
        })

        // Solo propiedades publicadas.
        .andWhere("propiedad.estado = :estado", {
        estado: EstadoPropiedad.PUBLICADA,
        })

        // Comprobamos que haya disminuido el precio.
        .andWhere(
        "historial.precioNuevo < historial.precioAnterior"
        )

        // La moneda tiene que ser la misma.
        .andWhere(
        "historial.moneda = historial.monedaAnterior"
        )

        // El cambio debe haber ocurrido en los ultimos 30 dias.
        .andWhere(
        "historial.fechaCreacion >= :fechaLimite",
        { fechaLimite }
        )

        .getRawMany<{ id: number }>();

    // Devolvemos solamente los IDs de las propiedades.
    return resultados.map(
        (resultado) => resultado.id
    );
    }


}

// Creamos una instancia
export const historialPrecioRepository =
  new HistorialPrecioRepository();
