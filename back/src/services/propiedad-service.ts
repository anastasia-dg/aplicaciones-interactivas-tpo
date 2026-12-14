import { propiedadRepository } from "../repositories/propiedad.repository";
import { solicitudVisitaRepository } from "../repositories/solicitud-visita.repository";
import { historialEstadoPropiedadRepository } from "../repositories/historial-estado-propiedad.repository";
import { actividadService } from "./actividad-service";
import { inmobiliariaService } from "./inmobiliaria-service";
import { Propiedad } from "../entities/propiedad.entity";
import {
  EstadoPropiedad,
  TipoPropiedad,
  TipoOperacion,
  EstadoSolicitudVisita,
  TipoActividad,
} from "../entities/enums";
import {
  CrearPropiedadDto,
  ActualizarPropiedadDto,
  ListarPropiedadesDto,
} from "../dtos/propiedad-dto";
import { fotoPropiedadRepository } from "../repositories/foto-propiedad.repository";
import { AppDataSource } from "../config/data-source";
import { HistorialEstadoPropiedad } from "../entities/historial-estado-propiedad.entity";
import { Actividad } from "../entities/actividad.entity";
import { historialPrecioRepository } from "../repositories/historial-precio.repository";
import { HistorialPrecioDto } from "../dtos/alerta-dto";
import { novedadService } from "./novedad-service";
import { alertaRepository } from "../repositories/alerta.repository";
import { PropiedadPublicaDto } from "../dtos/propiedad-dto";


class PropiedadService {
  
  // Devuelve las propiedades filtradas
  // junto con los datos de paginacion

  async listar(filtros: ListarPropiedadesDto): Promise<{
    propiedades: PropiedadPublicaDto[];
    paginacion: {
      paginaActual: number;
      porPagina: number;
      totalRegistros: number;
      totalPaginas: number;
    };
  }> {

    // Buscamos las propiedades utilizando
    // los filtros que envio el interesado.
    const { propiedades, total } =
      await propiedadRepository.listar(filtros);


    //Obtenemos los IDs de las propiedades
    // que aparecen en la pagina actual.
    const propiedadesIds = propiedades.map(
      (propiedad) => propiedad.id
    );


    //Buscamos cuales de estas propiedades
    // bajaron de precio en los ultimos 30 dias.
    const propiedadesConBaja =
      await historialPrecioRepository
        .buscarPropiedadesConBajaReciente(
          propiedadesIds
        );


    //Agregamos a cada propiedad
    // el atributo bajoDePrecio.
    const propiedadesConInformacion =
      propiedades.map((propiedad) => ({

        // Copiamos todos los atributos de la propiedad.
        ...propiedad,

        // Si su ID aparece entre las propiedades
        // con baja reciente, devuelve true.
        bajoDePrecio: propiedadesConBaja.includes(
          propiedad.id
        ),

      }));


    // Calculamos la cantidad de paginas.
    const totalPaginas = Math.max(
      Math.ceil(total / filtros.limit),
      1
    );


    // Devolvemos las propiedades
    // y los datos de paginacion.
    return {

      propiedades: propiedadesConInformacion,

      paginacion: {

        paginaActual: filtros.page,

        porPagina: filtros.limit,

        totalRegistros: total,

        totalPaginas,

      },
    };
  }


  // Busca una propiedad por su ID
  async buscarPorId(id: number): Promise<Propiedad> {
    const propiedad = await propiedadRepository.buscarPorId(id);

    if (!propiedad) {
      throw new Error("Propiedad no encontrada");
    }

    return propiedad;
  }
  
  // Lista las propiedades del vendedor con filtros y paginación.
  async listarMisPropiedades(
    filtros: ListarPropiedadesDto,
    vendedorId: number
  ) {
    // El Repository devuelve los resultados y su cantidad.
    const { propiedades, total } =
      await propiedadRepository.listarMisPropiedades(
        filtros,
        vendedorId
      );

    // Calculamos la cantidad de páginas.
    const totalPaginas = Math.max(
      Math.ceil(total / filtros.limit),
      1
    );

    return {
      propiedades,
      paginacion: {
        paginaActual: filtros.page,
        porPagina: filtros.limit,
        totalRegistros: total,
        totalPaginas,
      },
    };
  }

  
  // Busca una propiedad para mostrarla a los visitantes.
  async buscarPublicadaPorId(id: number): Promise<Propiedad> {

    // Consultamos solamente propiedades publicadas.
    const propiedad =
      await propiedadRepository.buscarPublicadaPorId(id);

    // Si no existe o no está publicada, devolvemos 404.
    if (!propiedad) {
      throw new Error("Propiedad no encontrada");
    }

    return propiedad;
  }

  // COMPROBAR QUE LA PROPIEDAD PERTENEZCA AL VENDEDOR
  async verificarPropietario(
    propiedadId: number,
    vendedorId: number
  ): Promise<void> {

    // Buscamos la propiedad que quieren modificar
    const propiedad = await this.buscarPorId(propiedadId);

    // Cada propiedad pertenece a una inmobiliaria
    // Buscamos los datos completos de esa inmobiliaria
    const inmobiliaria = await inmobiliariaService.buscarPorId(
      propiedad.inmobiliaria.id
    );

    // Comparamos el vendedor dueño con el vendedor autenticado
    if (inmobiliaria.vendedor.id !== vendedorId) {
      throw new Error(
        "No tenés permiso para modificar esta propiedad"
      );
    }
  }



  // CREAR UNA PROPIEDAD
  async crear(datos: CrearPropiedadDto): Promise<Propiedad> {

    // Buscamos la inmobiliaria usando el ID que llegó en el DTO
    const inmobiliaria = await inmobiliariaService.buscarPorId(datos.inmobiliariaId);

    // El precio debe ser mayor a 0
    if (datos.precio <= 0) {
      throw new Error("El precio debe ser mayor a 0");
    }

    // La superficie total debe ser mayor a 0
    if (datos.superficieTotalM2 <= 0) {
      throw new Error("La superficie total debe ser mayor a 0");
    }

    // Si mandaron superficie cubierta, debe ser mayor a 0
    if (
      datos.superficieCubiertaM2 != null &&
      datos.superficieCubiertaM2 <= 0
    ) {
      throw new Error("La superficie cubierta debe ser mayor a 0");
    }

    // Preparamos estos valores porque si es un terreno despues los tenemos que cambiar a null
    //let por si necesitamos cambiarlo
    let superficieCubiertaM2 = 
      datos.superficieCubiertaM2 != null // mandaron algo
        ? String(datos.superficieCubiertaM2) //si: hacer string
        : null; //no: hacer null

    let ambientes = datos.ambientes ?? null; //si datos.ambientes tiene un valor, usalo, sino null
    let dormitorios = datos.dormitorios ?? null;
    let banios = datos.banios ?? null;

    // Un terreno no tiene estos datos
    if (datos.tipo === TipoPropiedad.TERRENO) {
      superficieCubiertaM2 = null;
      ambientes = null;
      dormitorios = null;
      banios = null;
    }

    return propiedadRepository.crear({
      titulo: datos.titulo,
      descripcion: datos.descripcion,
      tipo: datos.tipo,
      operacion: datos.operacion,
      // En el DTO es number, pero en la Entity es string
      precio: String(datos.precio),
      moneda: datos.moneda,
      direccion: datos.direccion,
      zona: datos.zona,
      superficieCubiertaM2,
      // En el DTO es number, pero en la Entity es string
      superficieTotalM2: String(datos.superficieTotalM2),
      ambientes,
      dormitorios,
      banios,
      antiguedadAnios: datos.antiguedadAnios ?? null,
      tags: datos.tags ?? [],
      // Toda propiedad nueva empieza como borrador.
      estado: EstadoPropiedad.BORRADOR,
      inmobiliaria,
    });
  }
 
  
  // ACTUALIZAR DATOS DE UNA PROPIEDAD
  async actualizar(
    id: number,
    datos: ActualizarPropiedadDto
  ): Promise<Propiedad> {

    // Guardamos el resultado de la transaccion.
    const resultado = await AppDataSource.transaction(

      async (manager) => {

        // Buscamos la propiedad y bloqueamos el registro.
        const propiedad =
          await propiedadRepository.buscarPorIdConBloqueo(
            id,
            manager
          );

        if (!propiedad) {
          throw new Error("Propiedad no encontrada");
        }


        // Una propiedad finalizada no se puede modificar.
        if (
          propiedad.estado === EstadoPropiedad.VENDIDA ||
          propiedad.estado === EstadoPropiedad.ALQUILADA ||
          propiedad.estado === EstadoPropiedad.CANCELADA
        ) {

          throw new Error(
            "No se puede modificar una propiedad finalizada"
          );
        }


        // Buscamos las solicitudes de visita.
        const solicitudes =
          await solicitudVisitaRepository.buscarPorPropiedad(id);

        const ahora = new Date();


        // Comprobamos si tiene una visita confirmada futura.
        const tieneVisitaConfirmada = solicitudes.some(
          (solicitud) =>
            solicitud.estado === EstadoSolicitudVisita.CONFIRMADA &&
            new Date(solicitud.fechaHoraPropuesta) > ahora
        );

        if (tieneVisitaConfirmada) {

          throw new Error(
            "No se puede modificar una propiedad con visitas confirmadas"
          );
        }


        // Validamos el precio.
        if (
          datos.precio !== undefined &&
          datos.precio <= 0
        ) {

          throw new Error("El precio debe ser mayor a 0");
        }


        // Validamos la superficie total.
        if (
          datos.superficieTotalM2 !== undefined &&
          datos.superficieTotalM2 <= 0
        ) {

          throw new Error(
            "La superficie total debe ser mayor a 0"
          );
        }


        // Validamos la superficie cubierta.
        if (
          datos.superficieCubiertaM2 !== undefined &&
          datos.superficieCubiertaM2 !== null &&
          datos.superficieCubiertaM2 <= 0
        ) {

          throw new Error(
            "La superficie cubierta debe ser mayor a 0"
          );
        }


        // Guardamos el precio y la moneda anteriores.
        const precioAnterior = propiedad.precio;

        const monedaAnterior = propiedad.moneda;


        // Si no mandaron un tipo nuevo,
        // utilizamos el que ya tenia.
        const tipoFinal = datos.tipo ?? propiedad.tipo;


        // Separamos los datos que tenemos que convertir.
        const {
          precio,
          superficieTotalM2,
          superficieCubiertaM2,
          ...otrosDatos
        } = datos;


        const datosActualizados: Partial<Propiedad> = {
          ...otrosDatos,
        };


        // Convertimos el precio a string.
        if (precio !== undefined) {

          datosActualizados.precio = precio.toFixed(2);
        }


        // Convertimos la superficie total.
        if (superficieTotalM2 !== undefined) {

          datosActualizados.superficieTotalM2 =
            String(superficieTotalM2);
        }


        // Convertimos la superficie cubierta.
        if (superficieCubiertaM2 !== undefined) {

          datosActualizados.superficieCubiertaM2 =
            superficieCubiertaM2 === null
              ? null
              : String(superficieCubiertaM2);
        }


        // Si es un terreno, estos datos no corresponden.
        if (tipoFinal === TipoPropiedad.TERRENO) {

          datosActualizados.superficieCubiertaM2 = null;

          datosActualizados.ambientes = null;

          datosActualizados.dormitorios = null;

          datosActualizados.banios = null;
        }


        // Aplicamos los cambios.
        Object.assign(propiedad, datosActualizados);


        // Guardamos la propiedad.
        const propiedadActualizada =
          await propiedadRepository.actualizar(
            propiedad,
            manager
          );


        // Comprobamos si cambio el precio.
        const cambioPrecio =
          Number(precioAnterior) !==
          Number(propiedadActualizada.precio);


        // Comprobamos si cambio la moneda.
        const cambioMoneda =
          monedaAnterior !== propiedadActualizada.moneda;


        // Si cambio el precio o la moneda,
        // guardamos un registro en el historial.
        if (cambioPrecio || cambioMoneda) {

          const historial =
            await historialPrecioRepository.crear({

              propiedad: propiedadActualizada,

              precioAnterior: precioAnterior,

              precioNuevo: propiedadActualizada.precio,

              monedaAnterior: monedaAnterior,

              moneda: propiedadActualizada.moneda,

            }, manager);


          // NUEVO: Registramos un posible evento
          // de baja de precio.
          //
          // El Service de novedades comprueba:
          // - Que la propiedad este publicada.
          // - Que la moneda sea la misma.
          // - Que el precio haya disminuido.
          // - Que existan alertas coincidentes.

          await novedadService.registrarBajaPrecio(
            propiedadActualizada,
            historial,
            manager
          );
        }


        // Devolvemos la propiedad modificada.
        return propiedadActualizada;
      }
    );


    // NUEVO: Una vez finalizada la transaccion,
    // procesamos los eventos pendientes.
    //
    // Si falla la generacion de novedades,
    // la propiedad ya fue guardada.

    await novedadService.procesarPendientes();


    // Devolvemos el resultado.
    return resultado;
  }


  // CAMBIAR ESTADO DE UNA PROPIEDAD
  async cambiarEstado(
    id: number,
    nuevoEstado: EstadoPropiedad
  ): Promise<Propiedad> {

    // Iniciamos una transaccion.
    const resultado = await AppDataSource.transaction(

      async (manager) => {

        //Buscamos y bloqueamos la propiedad.
        const propiedad =
          await propiedadRepository.buscarPorIdConBloqueo(
            id,
            manager
          );

        // Comprobamos que exista.
        if (!propiedad) {

          throw new Error("Propiedad no encontrada");
        }


        // Guardamos el estado anterior.
        const estadoAnterior = propiedad.estado;


        // Buscamos las solicitudes de visita.
        const solicitudes =
          await solicitudVisitaRepository.buscarPorPropiedad(id);


        // Guardamos la fecha y hora actual.
        const ahora = new Date();


        // Comprobamos si tiene una visita futura confirmada.
        const tieneVisitaFuturaConfirmada = solicitudes.some(

          (solicitud) =>
            solicitud.estado === EstadoSolicitudVisita.CONFIRMADA &&
            new Date(solicitud.fechaHoraPropuesta) > ahora

        );


        // Si tiene visitas confirmadas,
        // no permitimos cancelar o finalizar.
        if (
          tieneVisitaFuturaConfirmada &&
          (
            nuevoEstado === EstadoPropiedad.CANCELADA ||
            nuevoEstado === EstadoPropiedad.VENDIDA ||
            nuevoEstado === EstadoPropiedad.ALQUILADA
          )
        ) {

          throw new Error(
            "No se puede cancelar ni finalizar una propiedad con visitas futuras confirmadas"
          );
        }


        // No permitimos cambiar al mismo estado.
        if (estadoAnterior === nuevoEstado) {

          throw new Error(
            "La propiedad ya se encuentra en ese estado"
          );
        }


        // Guardamos los estados permitidos.
        let estadosPermitidos: EstadoPropiedad[] = [];


        // BORRADOR

        if (estadoAnterior === EstadoPropiedad.BORRADOR) {

          estadosPermitidos = [

            EstadoPropiedad.PUBLICADA,

            EstadoPropiedad.CANCELADA,

          ];
        }


        // PUBLICADA

        else if (
          estadoAnterior === EstadoPropiedad.PUBLICADA
        ) {

          estadosPermitidos = [

            EstadoPropiedad.PAUSADA,

            EstadoPropiedad.RESERVADA,

            EstadoPropiedad.CANCELADA,

          ];
        }


        // PAUSADA

        else if (
          estadoAnterior === EstadoPropiedad.PAUSADA
        ) {

          estadosPermitidos = [

            EstadoPropiedad.PUBLICADA,

            EstadoPropiedad.CANCELADA,

          ];
        }


        // RESERVADA

        else if (
          estadoAnterior === EstadoPropiedad.RESERVADA
        ) {

          // Si era para venta, puede pasar a vendida.
          if (propiedad.operacion === TipoOperacion.VENTA) {

            estadosPermitidos = [

              EstadoPropiedad.VENDIDA,

              EstadoPropiedad.CANCELADA,

            ];
          }


          // Si era para alquiler, puede pasar a alquilada.
          else if (
            propiedad.operacion === TipoOperacion.ALQUILER
          ) {

            estadosPermitidos = [

              EstadoPropiedad.ALQUILADA,

              EstadoPropiedad.CANCELADA,

            ];
          }
        }


        // Comprobamos que el cambio este permitido.
        if (!estadosPermitidos.includes(nuevoEstado)) {

          throw new Error(
            `No se puede cambiar de ${estadoAnterior} a ${nuevoEstado}`
          );
        }


        // Si queremos publicar la propiedad,
        // comprobamos que la galeria este lista.
        if (nuevoEstado === EstadoPropiedad.PUBLICADA) {

          // Buscamos todas las fotos.
          const fotos =
            await fotoPropiedadRepository.buscarPorPropiedad(id);


          // Tiene que tener al menos una foto.
          if (fotos.length === 0) {

            throw new Error(
              "La propiedad debe tener al menos una foto para ser publicada"
            );
          }


          // Buscamos las fotos marcadas como portada.
          const portadas = fotos.filter(

            (foto) => foto.esPortada

          );


          // Tiene que existir exactamente una portada.
          if (portadas.length !== 1) {

            throw new Error(
              "La propiedad debe tener exactamente una foto de portada"
            );
          }
        }


        // Cambiamos el estado de la propiedad.
        propiedad.estado = nuevoEstado;


        // Guardamos la propiedad.
        const propiedadActualizada =
          await propiedadRepository.actualizar(

            propiedad,

            manager

          );


        // Creamos un registro del historial de estados.
        const historial = manager.create(

          HistorialEstadoPropiedad,

          {

            propiedad: propiedadActualizada,

            estadoAnterior: estadoAnterior,

            estadoNuevo: nuevoEstado,

          }
        );


        // Guardamos el historial.
        await manager.save(

          HistorialEstadoPropiedad,

          historial

        );


        // Creamos la actividad del cambio de estado.
        const actividad = manager.create(

          Actividad,

          {

            tipo: TipoActividad.CAMBIO_ESTADO_PROPIEDAD,

            descripcion:
              `La propiedad "${propiedad.titulo}" cambió de ${estadoAnterior} a ${nuevoEstado}`,

            leida: false,

            inmobiliaria: propiedad.inmobiliaria,

          }
        );


        // Guardamos la actividad.
        await manager.save(

          Actividad,

          actividad

        );


        //GENERAR EVENTO DE PUBLICACION

        // Solamente generamos novedades cuando
        // pasa de BORRADOR a PUBLICADA
        if (

          estadoAnterior === EstadoPropiedad.BORRADOR &&

          nuevoEstado === EstadoPropiedad.PUBLICADA

        ) {

          await novedadService.registrarPublicacion(

            propiedadActualizada,

            manager

          );
        }


        // Devolvemos la propiedad actualizada.
        return propiedadActualizada;
      }
    );

    //Procesamos los eventos pendientes
    // despues de confirmar la transaccion.

    await novedadService.procesarPendientes();


    return resultado;
  }

  // CONTAR ALERTAS COINCIDENTES CON UNA PROPIEDAD
  async contarAlertasCoincidentes(
    id: number,
    vendedorId: number
  ): Promise<{ cantidad: number }> {

    // Comprobamos que la propiedad pertenezca
    // al vendedor que esta autenticado.
    await this.verificarPropietario(
      id,
      vendedorId
    );

    // Buscamos la propiedad.
    const propiedad = await this.buscarPorId(id);

    // Solo contamos alertas para propiedades publicadas.
    if (propiedad.estado !== EstadoPropiedad.PUBLICADA) {

      return {
        cantidad: 0,
      };
    }

    // Contamos las alertas activas que cumplen
    // todos los criterios de esta propiedad.
    const cantidad =
      await alertaRepository.contarAlertasCoincidentes(
        propiedad
      );

    // Devolvemos solamente la cantidad.
    // No devolvemos datos personales de los interesados.
    return {
      cantidad,
    };
  }



  // Elimina una propiedad.
  async eliminar(id: number): Promise<void> {

    const propiedad = await this.buscarPorId(id);

    const solicitudes =
      await solicitudVisitaRepository.buscarPorPropiedad(id);

    
  const ahora = new Date();

  const tieneVisitaConfirmada = solicitudes.some(
    (solicitud) =>
      solicitud.estado === EstadoSolicitudVisita.CONFIRMADA &&
      new Date(solicitud.fechaHoraPropuesta) > ahora
  );


    // No se puede eliminar si tiene una visita confirmada.
    if (tieneVisitaConfirmada) {
      throw new Error(
        "No se puede eliminar una propiedad con visitas confirmadas"
      );
    }

    // Tampoco se eliminan propiedades que ya finalizaron.
    if (
      propiedad.estado === EstadoPropiedad.VENDIDA ||
      propiedad.estado === EstadoPropiedad.ALQUILADA ||
      propiedad.estado === EstadoPropiedad.CANCELADA
    ) {
      throw new Error("No se puede eliminar una propiedad finalizada");
    }

    await propiedadRepository.eliminar(id);
  }


  // BUSCAR EL HISTORIAL DE PRECIOS DE UNA PROPIEDAD

  async buscarHistorialPrecios(
    id: number
  ): Promise<HistorialPrecioDto[]> {

    // Buscamos la propiedad.
    const propiedad =
      await propiedadRepository.buscarPublicadaPorId(id);

    // Solo permitimos consultar el historial
    // de propiedades que esten PUBLICADAS.
    if (
      !propiedad ||
      propiedad.estado !== EstadoPropiedad.PUBLICADA
    ) {
      throw new Error("Propiedad no encontrada");
    }

    // Buscamos todos los cambios de precio.
    const historial =
      await historialPrecioRepository.buscarPorPropiedad(id);

    // Devolvemos solamente los datos necesarios.
    return historial.map((registro) => ({

      id: registro.id,

      precioAnterior: registro.precioAnterior,

      precioNuevo: registro.precioNuevo,

      monedaAnterior: registro.monedaAnterior,

      moneda: registro.moneda,

      fechaCreacion: registro.fechaCreacion,

    }));
  }

}

export const propiedadService = new PropiedadService();