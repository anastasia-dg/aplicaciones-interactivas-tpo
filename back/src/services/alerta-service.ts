import { randomBytes } from "node:crypto";
import { EntityManager } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { alertaRepository } from "../repositories/alerta.repository";
import { Alerta } from "../entities/alerta.entity";
import { Novedad } from "../entities/novedad.entity";
import {
  EstadoAlerta,
  EstadoPropiedad,
} from "../entities/enums";
import {
  CriteriosAlertaDto,
  CrearAlertaDto,
  EditarAlertaDto,
  CambiarEstadoAlertaDto,
  ListarNovedadesDto,
  MarcarNovedadesDto,
  VistaAlertaDto,
  NovedadDto,
  AlertaCreadaDto,
  PrevisualizarAlertaDto,
} from "../dtos/alerta-dto";


class AlertaService {

  // VALIDAR ZONAS

  private async validarZonas(
    zonas: string[],
    manager: EntityManager = AppDataSource.manager
  ): Promise<void> {

    // Si no seleccionaron zonas, no hace falta validarlas
    if (zonas.length === 0) {
      return;
    }

    // Buscamos cuales de las zonas recibidas
    // existen en nuestra base de datos
    const zonasValidas =
      await alertaRepository.buscarZonasValidas(
        zonas,
        manager
      );

    // Buscamos las zonas que NO existen
    const zonasInvalidas = zonas.filter(
      (zona) =>
        !zonasValidas.includes(
          zona.trim().toLowerCase()
        )
    );

    // Si encontramos alguna zona invalida,
    // no permitimos continuar
    if (zonasInvalidas.length > 0) {
      throw new Error(
        `Zonas no válidas: ${zonasInvalidas.join(", ")}`
      );
    }
  }


  // GENERAR CODIGO DE SEGUIMIENTO

  private generarCodigo(): string {

    // Generamos 32 bytes aleatorios
    // Al convertirlos a hexadecimal obtenemos
    // un codigo de 64 caracteres
    return randomBytes(32).toString("hex");
  }


  // NORMALIZAR TELEFONO

  private normalizarTelefono(telefono: string): string {

    // Eliminamos cualquier caracter que no sea numero
    return telefono.replace(/\D/g, "");
  }


  // PREPARAR LOS CRITERIOS PARA GUARDARLOS

  private prepararCriterios(
    datos: CriteriosAlertaDto
  ): Partial<Alerta> {

    return {

      operacion: datos.operacion,

      // Si no enviaron el criterio, guardamos null
      tipo: datos.tipo ?? null,

      moneda: datos.moneda ?? null,

      // En el DTO los precios son number
      // pero en la Entity son string
      precioMin:
        datos.precioMin !== undefined
          ? String(datos.precioMin)
          : null,

      precioMax:
        datos.precioMax !== undefined
          ? String(datos.precioMax)
          : null,

      // Guardamos las zonas en minusculas
      // y sin espacios en los extremos
      zonas: [...new Set(
        datos.zonas.map(
          (zona) => zona.trim().toLowerCase()
        )
      )],

      ambientesMin: datos.ambientesMin ?? null,

      amenities: datos.amenities,
    };
  }


  // OBTENER LOS CRITERIOS DE UNA ALERTA

  // Convertimos los datos de la Entity
  // al formato que espera el frontend

  private obtenerCriterios(
    alerta: Alerta
  ): CriteriosAlertaDto {

    return {

      operacion: alerta.operacion,

      tipo: alerta.tipo ?? undefined,

      moneda: alerta.moneda ?? undefined,

      // Convertimos los precios a number
      precioMin:
        alerta.precioMin !== null
          ? Number(alerta.precioMin)
          : undefined,

      precioMax:
        alerta.precioMax !== null
          ? Number(alerta.precioMax)
          : undefined,

      zonas: alerta.zonas,

      ambientesMin:
        alerta.ambientesMin ?? undefined,

      amenities:
        alerta.amenities as CriteriosAlertaDto["amenities"],
    };
  }


  // PREVISUALIZAR COINCIDENCIAS

  async previsualizar(
    criterios: CriteriosAlertaDto
  ): Promise<PrevisualizarAlertaDto> {

    // comprobamos que las zonas sean validas
    await this.validarZonas(criterios.zonas);

    // Contamos las propiedades publicadas
    // que cumplen todos los criterios
    const cantidad =
      await alertaRepository.contarPropiedadesCoincidentes(
        criterios
      );

    return { cantidad };
  }


  // CREAR UNA ALERTA

  async crear(
    datos: CrearAlertaDto
  ): Promise<AlertaCreadaDto> {

    // Normalizamos el telefono antes de buscarlo
    const telefono =
      this.normalizarTelefono(datos.telefono);

    // Usamos una transaccion para que el conteo
    // y la creacion sean una sola operacion
    return AppDataSource.transaction(

      "READ COMMITTED",

      async (manager) => {

        // Bloqueamos el telefono hasta que termine
        // la transaccion
        await alertaRepository.bloquearTelefono(
          telefono,
          manager
        );

        // Contamos todas las alertas de ese telefono
        const cantidad =
          await alertaRepository.contarPorTelefono(
            telefono,
            manager
          );

        // No permitimos mas de 5 alertas
        if (cantidad >= 5) {
          throw new Error(
            "Este teléfono ya tiene el máximo de 5 alertas"
          );
        }

        // Comprobamos que las zonas sean validas
        await this.validarZonas(
          datos.zonas,
          manager
        );

        // Creamos la alerta con los datos recibidos
        const alerta = await alertaRepository.crear({

          ...this.prepararCriterios(datos),

          nombre: datos.nombre,

          telefono: telefono,

          codigoSeguimiento: this.generarCodigo(),

          // Toda alerta nueva comienza activa
          estado: EstadoAlerta.ACTIVA,

          ultimaVisita: new Date(),

        }, manager);

        // Solamente devolvemos el codigo
        // No generamos novedades por las propiedades
        // que ya estaban publicadas
        return {
          codigoSeguimiento: alerta.codigoSeguimiento,
        };
      }
    );
  }


  // BUSCAR ALERTA POR CODIGO CON BLOQUEO

  private async buscarAlerta(
    codigo: string,
    manager: EntityManager
  ): Promise<Alerta> {

    // Buscamos la alerta por su codigo
    const alerta =
      await alertaRepository.buscarPorCodigoConBloqueo(
        codigo,
        manager
      );

    // Si no existe, damos error
    if (!alerta) {
      throw new Error("Alerta no encontrada");
    }

    return alerta;
  }


  // COMPROBAR SI UNA ALERTA ESTA VENCIDA

  private async comprobarVencimiento(
    alerta: Alerta,
    manager: EntityManager
  ): Promise<void> {

    // Solo pueden vencer las alertas activas
    if (alerta.estado !== EstadoAlerta.ACTIVA) {
      return;
    }

    // Cantidad de milisegundos que hay en 90 dias
    const noventaDias =
      90 * 24 * 60 * 60 * 1000;

    // Fecha y hora actual
    const ahora = new Date();

    // Calculamos cuanto tiempo paso
    // desde que el interesado entro por ultima vez
    const tiempoTranscurrido =
      ahora.getTime() -
      alerta.ultimaVisita.getTime();

    // Si pasaron 90 dias o mas,
    // cambiamos el estado a VENCIDA
    if (tiempoTranscurrido >= noventaDias) {

      alerta.estado = EstadoAlerta.VENCIDA;

      await alertaRepository.actualizar(
        alerta,
        manager
      );
    }
  }


  // OCULTAR EL TELEFONO

  private ocultarTelefono(
    telefono: string
  ): string {

    // Obtenemos los ultimos 4 digitos
    const ultimosDigitos = telefono.slice(-4);

    // Reemplazamos los demas por asteriscos
    return "*".repeat(
      Math.max(telefono.length - 4, 0)
    ) + ultimosDigitos;
  }


  // PREPARAR UNA NOVEDAD PARA DEVOLVERLA

  private prepararNovedad(
    novedad: Novedad
  ): NovedadDto {

    return {

      id: novedad.id,

      tipo: novedad.tipo,

      vista: novedad.vista,

      fechaCreacion: novedad.fechaCreacion,

      // Solo devolvemos los datos necesarios
      // de la propiedad
      propiedad: {
        id: novedad.propiedad.id,
        titulo: novedad.propiedad.titulo,
        estado: novedad.propiedad.estado,
        precio: novedad.propiedad.precio,
        moneda: novedad.propiedad.moneda,
      },

      // Si la propiedad ya no esta publicada,
      // el frontend la mostrara como no disponible
      disponible:
        novedad.propiedad.estado ===
        EstadoPropiedad.PUBLICADA,

      // Si la novedad tiene un cambio de precio,
      // devolvemos los datos de ese cambio
      historialPrecio: novedad.historialPrecio
        ? {
            id: novedad.historialPrecio.id,
            precioAnterior:
              novedad.historialPrecio.precioAnterior,
            precioNuevo:
              novedad.historialPrecio.precioNuevo,
            monedaAnterior:
              novedad.historialPrecio.monedaAnterior,
            moneda:
              novedad.historialPrecio.moneda,
            fechaCreacion:
              novedad.historialPrecio.fechaCreacion,
          }
        : null,
    };
  }


  // CONSULTAR UNA ALERTA POR SU CODIGO

  async consultar(
    codigo: string,
    filtros: ListarNovedadesDto
  ): Promise<VistaAlertaDto> {

    return AppDataSource.transaction(

      async (manager) => {

        // Buscamos la alerta
        const alerta =
          await this.buscarAlerta(codigo, manager);

        // comprobamos si vencio
        await this.comprobarVencimiento(
          alerta,
          manager
        );

        // Despues actualizamos la ultima visita
        alerta.ultimaVisita = new Date();

        await alertaRepository.actualizar(
          alerta,
          manager
        );

        // Buscamos las novedades paginadas
        const { novedades, total } =
          await alertaRepository.listarNovedades(
            alerta.id,
            filtros,
            manager
          );

        // Contamos las novedades sin ver
        const sinVer =
          await alertaRepository.contarSinVer(
            alerta.id,
            manager
          );

        // Calculamos la cantidad de paginas
        const totalPaginas = Math.max(
          Math.ceil(total / filtros.limit),
          1
        );

        // Devolvemos solamente los datos
        // que necesita el frontend
        return {

          nombre: alerta.nombre,

          telefonoOculto:
            this.ocultarTelefono(alerta.telefono),

          codigoSeguimiento:
            alerta.codigoSeguimiento,

          estado: alerta.estado,

          criterios:
            this.obtenerCriterios(alerta),

          ultimaVisita: alerta.ultimaVisita,

          createdAt: alerta.createdAt,

          updatedAt: alerta.updatedAt,

          novedades: novedades.map(
            (novedad) =>
              this.prepararNovedad(novedad)
          ),

          sinVer,

          total,

          page: filtros.page,

          limit: filtros.limit,

          totalPaginas,
        };
      }
    );
  }


  // EDITAR LOS CRITERIOS DE UNA ALERTA

  async editar(
    codigo: string,
    datos: EditarAlertaDto
  ): Promise<void> {

    await AppDataSource.transaction(

      async (manager) => {

        // Buscamos la alerta que quieren editar
        const alerta =
          await this.buscarAlerta(codigo, manager);

        // Comprobamos si vencio
        await this.comprobarVencimiento(
          alerta,
          manager
        );

        // Validamos las nuevas zonas
        await this.validarZonas(
          datos.zonas,
          manager
        );

        // Preparamos los criterios nuevos
        const criteriosActualizados =
          this.prepararCriterios(datos);

        // Reemplazamos solamente los criterios
        // No modificamos el nombre, telefono ni codigo.
        Object.assign(
          alerta,
          criteriosActualizados
        );

        // Guardamos los cambios.
        await alertaRepository.actualizar(
          alerta,
          manager
        );

      }
    );
  }


  // CAMBIAR EL ESTADO DE UNA ALERTA

  async cambiarEstado(
    codigo: string,
    datos: CambiarEstadoAlertaDto
  ): Promise<void> {

    const cambioPermitido =
      await AppDataSource.transaction(

        async (manager) => {

          // Buscamos la alerta
          const alerta =
            await this.buscarAlerta(codigo, manager);

          // Comprobamos si vencio antes de cambiarla
          await this.comprobarVencimiento(
            alerta,
            manager
          );

          const estadoActual = alerta.estado;

          const nuevoEstado = datos.estado;


          // Una alerta ACTIVA puede pasar a PAUSADA
          if (estadoActual === EstadoAlerta.ACTIVA) {

            if (nuevoEstado !== EstadoAlerta.PAUSADA) {
              return false;
            }
          }

          // Una alerta PAUSADA o VENCIDA
          // solamente puede pasar a ACTIVA.
          else if (
            estadoActual === EstadoAlerta.PAUSADA ||
            estadoActual === EstadoAlerta.VENCIDA
          ) {

            if (nuevoEstado !== EstadoAlerta.ACTIVA) {
              return false;
            }
          }

          else {
            return false;
          }


          // Si llegamos hasta aca, el cambio es valido
          alerta.estado = nuevoEstado;

          // Cuando reactivamos la alerta,
          // reiniciamos el tiempo de vencimiento
          if (nuevoEstado === EstadoAlerta.ACTIVA) {
            alerta.ultimaVisita = new Date();
          }

          // Guardamos el nuevo estado
          await alertaRepository.actualizar(
            alerta,
            manager
          );

          return true;
        }
      );

    // Damos el error fuera de la transaccion
    // para no deshacer un posible vencimiento
    if (!cambioPermitido) {
      throw new Error(
        "Cambio de estado de alerta no permitido"
      );
    }
  }


  // ELIMINAR UNA ALERTA

  async eliminar(
    codigo: string
  ): Promise<void> {

    await AppDataSource.transaction(

      async (manager) => {

        // Comprobamos que exista
        const alerta =
          await this.buscarAlerta(codigo, manager);

        // Eliminamos la alerta.
        // Sus novedades se eliminan por CASCADE
        await alertaRepository.eliminar(
          alerta.id,
          manager
        );
      }
    );
  }


  // MARCAR NOVEDADES COMO VISTAS

  async marcarComoVistas(
    codigo: string,
    datos: MarcarNovedadesDto
  ): Promise<{ cantidad: number }> {

    return AppDataSource.transaction(

      async (manager) => {

        // Buscamos la alerta por su codigo
        const alerta =
          await this.buscarAlerta(codigo, manager);

        await this.comprobarVencimiento(
          alerta,
          manager
        );

        // Marcamos solamente las novedades
        // correspondientes a esta alerta
        const cantidad =
          await alertaRepository.marcarComoVistas(
            alerta.id,
            datos,
            manager
          );

        return { cantidad };
      }
    );
  }
}


// Creamos una instancia
export const alertaService =
  new AlertaService();
