import { EntityManager, Repository } from "typeorm"
import { AppDataSource } from "../config/data-source";
import { EventoAlertaPendiente } from
  "../entities/evento-alerta-pendiente.entity";


class EventoAlertaPendienteRepository {

  // Obtenemos el repositorio de TypeORM.
  private get repository(): Repository<EventoAlertaPendiente> {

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


  // BUSCAR EVENTOS PENDIENTES

  buscarPendientes(): Promise<EventoAlertaPendiente[]> {

    return this.repository.find({

      where: {
        procesado: false,
      },

      // Priorizamos los eventos con menos intentos.
      order: {
        intentos: "ASC",
        id: "ASC",
      },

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

        // Evitamos procesar un mismo evento
        // simultaneamente.
        lock: {
          mode: "pessimistic_write",
        },
      });
  }


  // ACTUALIZAR UN EVENTO

  actualizar(
    evento: EventoAlertaPendiente,
    manager: EntityManager
  ): Promise<EventoAlertaPendiente> {

    return manager
      .getRepository(EventoAlertaPendiente)
      .save(evento);
  }

}


export const eventoAlertaPendienteRepository =
  new EventoAlertaPendienteRepository();
