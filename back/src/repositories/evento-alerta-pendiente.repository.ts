import { EntityManager, Repository } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { EventoAlertaPendiente } from
  "../entities/evento-alerta-pendiente.entity";


class EventoAlertaPendienteRepository {

  // Obtenemos el repositorio de TypeORM
  private get repository():
    Repository<EventoAlertaPendiente> {

    return AppDataSource.getRepository(
      EventoAlertaPendiente
    );
  }

  // CREAR UN EVENTO PENDIENTE

  crear(
    datos: Partial<EventoAlertaPendiente>,
    manager: EntityManager
  ): Promise<EventoAlertaPendiente> {

    const repository = manager.getRepository(
      EventoAlertaPendiente
    );

    const evento = repository.create(datos);

    return repository.save(evento);
  }


  // BUSCAR EVENTOS QUE TODAVIA NO SE PROCESARON

  buscarPendientes(): Promise<EventoAlertaPendiente[]> {

    return this.repository.find({

      where: {
        procesado: false,
      },

      // Procesamos primero los eventos mas antiguos.
      order: {
        id: "ASC",
      },

      // Procesamos hasta 50 eventos por vez.
      take: 50,
    });
  }


  // BUSCAR UN EVENTO CON BLOQUEO

  buscarPorIdConBloqueo(
    id: number,
    manager: EntityManager
  ): Promise<EventoAlertaPendiente | null> {

    return manager
      .getRepository(EventoAlertaPendiente)
      .findOne({

        where: { id },

        // Evitamos que dos procesos generen
        // las novedades del mismo evento.
        lock: {
          mode: "pessimistic_write",
        },

      });
  }


  // ACTUALIZAR EL EVENTO

  actualizar(
    evento: EventoAlertaPendiente,
    manager: EntityManager
  ): Promise<EventoAlertaPendiente> {

    return manager
      .getRepository(EventoAlertaPendiente)
      .save(evento);
  }

}

// Creamos una instancia
export const eventoAlertaPendienteRepository =
  new EventoAlertaPendienteRepository();
