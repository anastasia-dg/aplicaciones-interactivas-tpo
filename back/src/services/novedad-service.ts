import { EntityManager } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { novedadRepository } from
  "../repositories/novedad.repository";
import { eventoAlertaPendienteRepository } from
  "../repositories/evento-alerta-pendiente.repository";
import { criterioEventoAlertaRepository } from
  "../repositories/criterio-evento-alerta.repository";
import { Propiedad } from "../entities/propiedad.entity";
import { HistorialPrecio } from
  "../entities/historial-precio.entity";
import { Actividad } from "../entities/actividad.entity";
import { EventoAlertaPendiente } from
  "../entities/evento-alerta-pendiente.entity";
import {
  TipoNovedad,
  TipoActividad,
  EstadoPropiedad,
} from "../entities/enums";


class NovedadService {


  // REGISTRAR UN EVENTO PENDIENTE

  private async registrarEvento(

    propiedad: Propiedad,

    tipo: TipoNovedad,

    historial: HistorialPrecio | null,

    manager: EntityManager

  ): Promise<void> {


    // Cada publicacion tiene una clave unica.
    // Cada baja se identifica por su historial.

    const clave = historial

      ? `BAJA-${historial.id}`

      : `PUBLICACION-${propiedad.id}`;


    // Guardamos las caracteristicas de la propiedad
    // correspondientes al momento del evento.

    const evento =
      await eventoAlertaPendienteRepository.crear({

        clave,

        tipo,

        propiedad,

        historialPrecio: historial,

        operacion: propiedad.operacion,

        tipoPropiedad: propiedad.tipo,

        moneda: propiedad.moneda,

        precio: propiedad.precio,

        zona: propiedad.zona.trim().toLowerCase(),

        ambientes: propiedad.ambientes,

        amenities: propiedad.tags.map(

          (tag) => tag.trim().toLowerCase()

        ),

        alertasIds: [],

        capturaCompleta: true,

        procesado: false,

        intentos: 0,

        ultimoError: null,

        fechaCreacion: new Date(),

        fechaProcesado: null,

      }, manager);


    // Conservamos los criterios de las alertas activas.
    // Todavia no buscamos coincidencias
    // ni generamos novedades.

    await criterioEventoAlertaRepository.guardarCriterios(

      evento,

      manager

    );
  }



  // REGISTRAR UNA PUBLICACION

  async registrarPublicacion(

    propiedad: Propiedad,

    manager: EntityManager

  ): Promise<void> {


    // Solo corresponde a propiedades publicadas.

    if (
      propiedad.estado !== EstadoPropiedad.PUBLICADA
    ) {

      return;
    }


    await this.registrarEvento(

      propiedad,

      TipoNovedad.NUEVA_PUBLICACION,

      null,

      manager

    );
  }



  // REGISTRAR UNA BAJA DE PRECIO

  async registrarBajaPrecio(

    propiedad: Propiedad,

    historial: HistorialPrecio,

    manager: EntityManager

  ): Promise<void> {


    // Solo corresponde a propiedades publicadas.

    if (
      propiedad.estado !== EstadoPropiedad.PUBLICADA
    ) {

      return;
    }


    // No comparamos precios de distintas monedas.

    if (
      historial.monedaAnterior !== historial.moneda
    ) {

      return;
    }


    // Comprobamos si disminuyo el precio.

    const bajoPrecio =

      Number(historial.precioNuevo) <
      Number(historial.precioAnterior);


    // Las subas no generan novedades.

    if (!bajoPrecio) {

      return;
    }


    await this.registrarEvento(

      propiedad,

      TipoNovedad.BAJA_DE_PRECIO,

      historial,

      manager

    );
  }



  // GENERAR ACTIVIDAD DEL VENDEDOR

  private async generarActividad(

    evento: EventoAlertaPendiente,

    cantidad: number,

    manager: EntityManager

  ): Promise<void> {


    // Si no se generaron novedades,
    // no corresponde generar actividad.

    if (cantidad === 0) {

      return;
    }


    let tipo: TipoActividad;

    let descripcion: string;


    // Actividad por publicacion.

    if (
      evento.tipo === TipoNovedad.NUEVA_PUBLICACION
    ) {

      tipo =
        TipoActividad.ALERTAS_NUEVA_PUBLICACION;

      descripcion =
        `La publicación de "${evento.propiedad.titulo}" coincidió con ${cantidad} alertas de búsqueda.`;

    } else {

      // Actividad por baja de precio.

      tipo =
        TipoActividad.ALERTAS_BAJA_DE_PRECIO;

      descripcion =
        `La baja de precio de "${evento.propiedad.titulo}" coincidió con ${cantidad} alertas de búsqueda.`;

    }


    const repository =
      manager.getRepository(Actividad);


    // Creamos la actividad de la inmobiliaria.

    const actividad = repository.create({

      tipo,

      descripcion,

      leida: false,

      inmobiliaria: evento.propiedad.inmobiliaria,

    });


    await repository.save(actividad);
  }



  // PROCESAR UN EVENTO PENDIENTE

  async procesarEvento(

    eventoId: number

  ): Promise<void> {


    try {


      // Las novedades y la actividad se guardan
      // en una transaccion independiente
      // de la modificacion de la propiedad.

      await AppDataSource.transaction(

        async (manager) => {


          // Bloqueamos el evento para impedir
          // que se procese simultaneamente.

          const evento =
            await eventoAlertaPendienteRepository

              .buscarPorIdConBloqueo(

                eventoId,

                manager

              );


          // Si no existe o ya fue procesado,
          // terminamos la operacion.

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


          if (!eventoCompleto) {

            throw new Error(
              "Evento pendiente no encontrado"
            );
          }


          // Buscamos las coincidencias en PostgreSQL.
          //
          // Utilizamos los datos que existian
          // cuando ocurrio el evento.

          const alertas =
            await criterioEventoAlertaRepository

              .buscarCoincidentes(

                eventoCompleto,

                manager

              );


          // Contamos las novedades creadas.

          let cantidad = 0;


          // Creamos una novedad por cada alerta.

          for (const alerta of alertas) {


            const creada =
              await novedadRepository.crear({

                alerta,

                propiedad: eventoCompleto.propiedad,

                tipo: eventoCompleto.tipo,

                historialPrecio:
                  eventoCompleto.historialPrecio,

                vista: false,

                fechaCreacion:
                  eventoCompleto.fechaCreacion,

              }, manager);


            // Solo contamos las inserciones realizadas.

            if (creada) {

              cantidad++;
            }
          }


          // Generamos la actividad del vendedor.

          await this.generarActividad(

            eventoCompleto,

            cantidad,

            manager

          );


          // Guardamos los IDs de las coincidencias.

          evento.alertasIds = alertas.map(

            (alerta) => alerta.id

          );


          // Marcamos el evento como procesado.

          evento.procesado = true;

          evento.fechaProcesado = new Date();

          evento.ultimoError = null;


          await eventoAlertaPendienteRepository

            .actualizar(

              evento,

              manager

            );


          // Eliminamos la copia de los criterios
          // porque el evento ya fue procesado.

          await criterioEventoAlertaRepository

            .eliminarPorEvento(

              evento.id,

              manager

            );
        }
      );

    } catch (error) {


      // Si falla la generacion de novedades,
      // la propiedad conserva sus modificaciones.

      console.error(

        "Error al procesar el evento de alerta:",

        error

      );


      // Registramos el intento fallido.

      await this.registrarError(

        eventoId,

        error

      );
    }
  }



  // REGISTRAR UN INTENTO FALLIDO

  private async registrarError(

    eventoId: number,

    error: unknown

  ): Promise<void> {


    try {

      await AppDataSource.transaction(

        async (manager) => {


          const evento =
            await eventoAlertaPendienteRepository

              .buscarPorIdConBloqueo(

                eventoId,

                manager

              );


          if (!evento || evento.procesado) {

            return;
          }


          // Aumentamos la cantidad de intentos.

          evento.intentos++;


          // Guardamos el mensaje del error.

          evento.ultimoError =

            error instanceof Error

              ? error.message

              : "Error desconocido";


          // El evento queda pendiente
          // para poder reintentarlo.

          await eventoAlertaPendienteRepository

            .actualizar(

              evento,

              manager

            );
        }
      );

    } catch (errorRegistro) {

      console.error(

        "Error al registrar el intento fallido:",

        errorRegistro

      );
    }
  }



  // PROCESAR EVENTOS PENDIENTES

  async procesarPendientes(): Promise<void> {


    try {


      const eventos =
        await eventoAlertaPendienteRepository

          .buscarPendientes();


      // Procesamos cada evento individualmente.

      for (const evento of eventos) {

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


export const novedadService =
  new NovedadService();
