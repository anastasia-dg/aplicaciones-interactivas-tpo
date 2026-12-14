import { EntityManager, In } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { alertaRepository } from "../repositories/alerta.repository";
import { novedadRepository } from "../repositories/novedad.repository";
import { eventoAlertaPendienteRepository } from "../repositories/evento-alerta-pendiente.repository";
import { Alerta } from "../entities/alerta.entity";
import { Propiedad } from "../entities/propiedad.entity";
import { HistorialPrecio } from "../entities/historial-precio.entity";
import { Actividad } from "../entities/actividad.entity";
import { EventoAlertaPendiente } from "../entities/evento-alerta-pendiente.entity";
import {
  TipoNovedad,
  TipoActividad,
  EstadoPropiedad,
} from "../entities/enums";


class NovedadService {

  // REGISTRAR UN EVENTO DE NUEVA PUBLICACION

  async registrarPublicacion(
    propiedad: Propiedad,
    manager: EntityManager
  ): Promise<void> {

    // Solo corresponde a propiedades publicadas.
    if (propiedad.estado !== EstadoPropiedad.PUBLICADA) {
      return;
    }

    // Buscamos las alertas que coinciden
    // con los datos de esta propiedad.
    const alertas =
      await alertaRepository.buscarAlertasCoincidentes(
        propiedad,
        manager
      );

    // Si no hay coincidencias,
    // no necesitamos generar un evento.
    if (alertas.length === 0) {
      return;
    }

    // Guardamos el evento pendiente.
    await eventoAlertaPendienteRepository.crear({

      clave: `PUBLICACION-${propiedad.id}`,

      tipo: TipoNovedad.NUEVA_PUBLICACION,

      propiedad: propiedad,

      // Una publicacion no tiene un cambio de precio asociado.
      historialPrecio: null,

      // Guardamos solamente los IDs
      // de las alertas coincidentes.
      alertasIds: alertas.map(
        (alerta) => alerta.id
      ),

      // Todavia no se generaron las novedades.
      procesado: false,

      intentos: 0,

      ultimoError: null,

      fechaProcesado: null,

    }, manager);
  }



  // REGISTRAR UN EVENTO DE BAJA DE PRECIO

  async registrarBajaPrecio(
    propiedad: Propiedad,
    historial: HistorialPrecio,
    manager: EntityManager
  ): Promise<void> {

    // Solo generamos novedades si la propiedad
    // se encuentra publicada.
    if (propiedad.estado !== EstadoPropiedad.PUBLICADA) {
      return;
    }


    // Si cambio la moneda, no podemos comparar
    // directamente los dos precios.
    if (
      historial.monedaAnterior !== historial.moneda
    ) {
      return;
    }


    // Comprobamos si realmente bajo el precio.
    const bajoPrecio =
      Number(historial.precioNuevo) <
      Number(historial.precioAnterior);


    // Si subio o quedo igual,
    // no generamos una novedad.
    if (!bajoPrecio) {
      return;
    }


    // Buscamos las alertas que coinciden
    // con los datos y el NUEVO precio.
    const alertas =
      await alertaRepository.buscarAlertasCoincidentes(
        propiedad,
        manager
      );


    // Si no hay alertas coincidentes, terminamos.
    if (alertas.length === 0) {
      return;
    }


    // Guardamos el evento pendiente.
    await eventoAlertaPendienteRepository.crear({

      // Usamos el ID del historial porque una propiedad
      // puede tener varias bajas de precio diferentes.
      clave: `BAJA-${historial.id}`,

      tipo: TipoNovedad.BAJA_DE_PRECIO,

      propiedad: propiedad,

      historialPrecio: historial,

      // Guardamos los IDs de las alertas que coinciden
      // en el momento en que ocurre la baja.
      alertasIds: alertas.map(
        (alerta) => alerta.id
      ),

      procesado: false,

      intentos: 0,

      ultimoError: null,

      fechaProcesado: null,

    }, manager);
  }



  // PROCESAR UN EVENTO PENDIENTE

  async procesarEvento(
    eventoId: number
  ): Promise<void> {

    try {

      // Las novedades, la actividad y el estado
      // del evento se guardan juntos.
      await AppDataSource.transaction(

        async (manager) => {

          // Bloqueamos el evento para evitar
          // que dos procesos lo ejecuten a la vez.
          const evento =
            await eventoAlertaPendienteRepository
              .buscarPorIdConBloqueo(
                eventoId,
                manager
              );


          // Si el evento no existe o ya fue procesado,
          // no hacemos nada.
          if (!evento || evento.procesado) {
            return;
          }


          // Recuperamos el evento con sus relaciones.
          const eventoCompleto = await manager
            .getRepository(EventoAlertaPendiente)
            .findOne({

              where: {
                id: eventoId,
              },

              relations: [
                "propiedad",
                "propiedad.inmobiliaria",
                "historialPrecio",
              ],

            });


          // Comprobamos que el evento exista.
          if (!eventoCompleto) {

            throw new Error(
              "Evento pendiente no encontrado"
            );
          }


          // Recuperamos las alertas que coincidieron
          // cuando ocurrio el evento.
          //
          // No buscamos nuevas coincidencias porque
          // podriamos generar novedades retroactivas.
          const alertas = await manager
            .getRepository(Alerta)
            .createQueryBuilder("alerta")

            // Buscamos solamente las alertas cuyos IDs
            // fueron guardados en el evento.
            .where({
              id: In(eventoCompleto.alertasIds),
            })

            // Ordenamos por ID.
            .orderBy("alerta.id", "ASC")

            // Bloqueamos las alertas para evitar que
            // se eliminen mientras creamos sus novedades.
            .setLock("pessimistic_write")

            // Ejecutamos la consulta.
            .getMany();


          // Contamos cuantas novedades nuevas
          // se crean correctamente.
          let cantidad = 0;


          // Recorremos todas las alertas encontradas.
          for (const alerta of alertas) {

            // Creamos una novedad para cada alerta.
            const creada =
              await novedadRepository.crear({

                alerta: alerta,

                propiedad: eventoCompleto.propiedad,

                tipo: eventoCompleto.tipo,

                historialPrecio:
                  eventoCompleto.historialPrecio,

                // Toda novedad comienza sin ver.
                vista: false,

                // Conservamos la fecha original
                // en la que ocurrio el evento.
                fechaCreacion:
                  eventoCompleto.fechaCreacion,

              }, manager);


            // Solo aumentamos el contador
            // si realmente se creo una novedad.
            if (creada) {
              cantidad++;
            }
          }


          // Si creamos alguna novedad,
          // generamos una actividad para el vendedor.
          if (cantidad > 0) {

            // Definimos el tipo y la descripcion
            // segun el evento ocurrido.
            let tipoActividad: TipoActividad;

            let descripcion: string;


            // Si el evento corresponde a una publicacion.
            if (
              eventoCompleto.tipo ===
              TipoNovedad.NUEVA_PUBLICACION
            ) {

              tipoActividad =
                TipoActividad.ALERTAS_NUEVA_PUBLICACION;

              descripcion =
                `La publicación de "${eventoCompleto.propiedad.titulo}" coincidió con ${cantidad} alertas de búsqueda.`;

            }


            // Si el evento corresponde a una baja de precio.
            else {

              tipoActividad =
                TipoActividad.ALERTAS_BAJA_DE_PRECIO;

              descripcion =
                `La baja de precio de "${eventoCompleto.propiedad.titulo}" coincidió con ${cantidad} alertas de búsqueda.`;

            }


            // Creamos la actividad del vendedor.
            const actividad = manager.create(
              Actividad,
              {

                tipo: tipoActividad,

                descripcion: descripcion,

                // Toda actividad nueva comienza sin leer.
                leida: false,

                // La actividad corresponde a la inmobiliaria
                // a la que pertenece la propiedad.
                inmobiliaria:
                  eventoCompleto.propiedad.inmobiliaria,

              }
            );


            // Guardamos la actividad dentro
            // de la misma transaccion.
            await manager.save(
              Actividad,
              actividad
            );
          }


          // Si llegamos hasta aca,
          // el evento se proceso correctamente.
          evento.procesado = true;

          // Guardamos la fecha de procesamiento.
          evento.fechaProcesado = new Date();

          // Si habia un error anterior, lo eliminamos.
          evento.ultimoError = null;


          // Guardamos el estado final del evento.
          await eventoAlertaPendienteRepository
            .actualizar(evento, manager);
        }
      );

    } catch (error) {

      // Si falla la generacion,
      // la transaccion anterior se deshace.
      //
      // La propiedad no pierde sus cambios,
      // porque se guardo en otra transaccion.

      console.error(
        "Error al procesar el evento de alerta:",
        error
      );


      // Registramos el intento fallido
      // en una nueva transaccion.
      try {

        await AppDataSource.transaction(

          async (manager) => {

            // Buscamos nuevamente el evento.
            const evento =
              await eventoAlertaPendienteRepository
                .buscarPorIdConBloqueo(
                  eventoId,
                  manager
                );


            // Si no existe o ya fue procesado,
            // no necesitamos registrar el error.
            if (!evento || evento.procesado) {
              return;
            }


            // Aumentamos la cantidad de intentos fallidos.
            evento.intentos++;


            // Guardamos el mensaje del error.
            if (error instanceof Error) {

              evento.ultimoError = error.message;

            } else {

              evento.ultimoError = "Error desconocido";

            }


            // El evento sigue pendiente para
            // poder volver a procesarlo.
            await eventoAlertaPendienteRepository
              .actualizar(evento, manager);
          }
        );

      } catch (errorRegistro) {

        // Si tambien falla el registro del error,
        // lo mostramos en la consola.
        console.error(
          "Error al registrar el intento fallido:",
          errorRegistro
        );
      }
    }
  }



  // PROCESAR TODOS LOS EVENTOS PENDIENTES

  async procesarPendientes(): Promise<void> {

    try {

      // Buscamos los eventos que todavia
      // no fueron procesados.
      const eventos =
        await eventoAlertaPendienteRepository
          .buscarPendientes();


      // Recorremos los eventos pendientes.
      for (const evento of eventos) {

        // Procesamos cada evento individualmente.
        await this.procesarEvento(evento.id);
      }

    } catch (error) {

      console.error(
        "Error al buscar eventos pendientes:",
        error
      );
    }
  }

}


// Creamos una instancia del Service.

export const novedadService =
  new NovedadService();
