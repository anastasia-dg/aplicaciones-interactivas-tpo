import {
  EntityManager,
  MoreThan,
} from "typeorm";
import { Alerta } from "../entities/alerta.entity";
import { EventoAlertaPendiente } from
  "../entities/evento-alerta-pendiente.entity";
import { CriterioEventoAlerta } from
  "../entities/criterio-evento-alerta.entity";
import { EstadoAlerta } from "../entities/enums";


class CriterioEventoAlertaRepository {


  // GUARDAR LOS CRITERIOS DE LAS ALERTAS ACTIVAS

  async guardarCriterios(

    evento: EventoAlertaPendiente,

    manager: EntityManager

  ): Promise<void> {


    // Calculamos la fecha limite de vencimiento.

    const fechaLimite = new Date(

      evento.fechaCreacion.getTime() -
      90 * 24 * 60 * 60 * 1000

    );


    // Obtenemos las alertas activas.
    // Todavia no buscamos coincidencias.

    const alertas = await manager
      .getRepository(Alerta)
      .find({

        where: {

          estado: EstadoAlerta.ACTIVA,

          ultimaVisita: MoreThan(fechaLimite),

        },

        // Recuperamos solamente los criterios.
        // No necesitamos datos personales.

        select: {

          id: true,

          operacion: true,

          tipo: true,

          moneda: true,

          precioMin: true,

          precioMax: true,

          zonas: true,

          ambientesMin: true,

          amenities: true,

        },

      });


    // Si no hay alertas activas, terminamos.

    if (alertas.length === 0) {
      return;
    }


    const repository =
      manager.getRepository(CriterioEventoAlerta);


    // Conservamos los criterios correspondientes
    // a cada alerta en el momento del evento.

    const criterios = alertas.map(

      (alerta) => repository.create({

        evento,

        alerta,

        operacion: alerta.operacion,

        tipo: alerta.tipo,

        moneda: alerta.moneda,

        precioMin: alerta.precioMin,

        precioMax: alerta.precioMax,

        zonas: alerta.zonas,

        ambientesMin: alerta.ambientesMin,

        amenities: alerta.amenities,

      })

    );


    // Guardamos los criterios en la base de datos.

    await repository.save(criterios, {
      chunk: 100,
    });
  }



  // BUSCAR ALERTAS COINCIDENTES CON UN EVENTO

  async buscarCoincidentes(

    evento: EventoAlertaPendiente,

    manager: EntityManager

  ): Promise<Alerta[]> {


    const fechaLimite = new Date(

      Date.now() - 90 * 24 * 60 * 60 * 1000

    );


    // Buscamos las alertas que siguen activas.

    const consulta = manager
      .getRepository(Alerta)
      .createQueryBuilder("alerta")

      .where("alerta.estado = :estado", {
        estado: EstadoAlerta.ACTIVA,
      })

      .andWhere(
        "alerta.ultimaVisita > :fechaLimite",
        { fechaLimite }
      );


    // Los eventos registrados anteriormente
    // ya tienen los IDs de sus coincidencias.

    if (!evento.capturaCompleta) {

      if (evento.alertasIds.length === 0) {
        return [];
      }

      return consulta

        .andWhere(
          "alerta.id IN (:...ids)",
          { ids: evento.alertasIds }
        )

        .orderBy("alerta.id", "ASC")

        .setLock("pessimistic_write")

        .getMany();
    }


    // Relacionamos cada alerta con los criterios
    // que tenia cuando ocurrio el evento.

    return consulta

      .innerJoin(

        CriterioEventoAlerta,

        "criterio",

        `criterio.alerta_id = alerta.id
        AND criterio.evento_id = :eventoId`,

        {
          eventoId: evento.id,
        }

      )


      // Misma operacion.

      .andWhere(
        "criterio.operacion = :operacion",
        {
          operacion: evento.operacion,
        }
      )


      // Mismo tipo, si fue solicitado.

      .andWhere(
        "(criterio.tipo IS NULL OR criterio.tipo = :tipo)",
        {
          tipo: evento.tipoPropiedad,
        }
      )


      // Misma moneda, si fue solicitada.

      .andWhere(
        "(criterio.moneda IS NULL OR criterio.moneda = :moneda)",
        {
          moneda: evento.moneda,
        }
      )


      // El precio debe respetar el minimo.

      .andWhere(
        `(
          criterio."precioMin" IS NULL
          OR criterio."precioMin" <= :precio
        )`,
        {
          precio: evento.precio,
        }
      )


      // El precio debe respetar el maximo.

      .andWhere(
        `(
          criterio."precioMax" IS NULL
          OR criterio."precioMax" >= :precio
        )`
      )


      // La zona debe estar entre las solicitadas.

      .andWhere(
        `(
          cardinality(criterio.zonas) = 0
          OR :zona = ANY(criterio.zonas)
        )`,
        {
          zona: evento.zona,
        }
      )


      // La cantidad de ambientes debe ser suficiente.

      .andWhere(
        `(
          criterio."ambientesMin" IS NULL
          OR criterio."ambientesMin" <= :ambientes
        )`,
        {
          ambientes: evento.ambientes,
        }
      )


      // La propiedad debe tener todas
      // las amenities solicitadas.

      .andWhere(
        `CAST(criterio.amenities AS text[])
        <@ CAST(:amenities AS text[])`,
        {
          amenities: evento.amenities,
        }
      )


      .orderBy("alerta.id", "ASC")


      // Bloqueamos las alertas mientras
      // se guardan sus novedades.

      .setLock(
        "pessimistic_write",
        undefined,
        ["alerta"]
      )


      // PostgreSQL realiza todas las comparaciones.

      .getMany();
  }



  // ELIMINAR LOS CRITERIOS DE UN EVENTO PROCESADO

  async eliminarPorEvento(

    eventoId: number,

    manager: EntityManager

  ): Promise<void> {


    // Una vez procesado el evento,
    // ya no necesitamos conservar esta copia.

    await manager
      .getRepository(CriterioEventoAlerta)
      .createQueryBuilder()

      .delete()

      .where(
        "evento_id = :eventoId",
        { eventoId }
      )

      .execute();
  }

}


export const criterioEventoAlertaRepository =
  new CriterioEventoAlertaRepository();
