import { EntityManager, Repository } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { Alerta } from "../entities/alerta.entity";
import { Propiedad } from "../entities/propiedad.entity";
import { Novedad } from "../entities/novedad.entity";
import {
  EstadoAlerta,
  EstadoPropiedad,
} from "../entities/enums";
import {
  CriteriosAlertaDto,
  ListarNovedadesDto,
  MarcarNovedadesDto,
} from "../dtos/alerta-dto";


class AlertaRepository {

  // Obtenemos el repositorio de TypeORM
  private get repository(): Repository<Alerta> {
    return AppDataSource.getRepository(Alerta);
  }

  // BUSCAR UNA ALERTA POR SU CODIGO

  buscarPorCodigo(
    codigoSeguimiento: string
  ): Promise<Alerta | null> {

    return this.repository.findOne({
      where: { codigoSeguimiento },
    });
  }


  // BUSCAR Y BLOQUEAR UNA ALERTA

  // Evita que dos operaciones simultaneas
  // modifiquen la misma alerta al mismo tiempo

  buscarPorCodigoConBloqueo(
    codigoSeguimiento: string,
    manager: EntityManager
  ): Promise<Alerta | null> {

    return manager.getRepository(Alerta).findOne({
      where: { codigoSeguimiento },

      lock: {
        mode: "pessimistic_write", //bloqueo de escritura 
        //evitar que dos operaciones modifiquen el mismo registro de la base de datos simultáneamente
      },
    });
  }


  // CONTAR ALERTAS DE UN TELEFONO

  // Cuenta todas las alertas existentes,
  // sin importar su estado.

  contarPorTelefono(
    telefono: string,
    manager: EntityManager
  ): Promise<number> {

    return manager.getRepository(Alerta).count({
      where: { telefono },
    });
  }

  // BLOQUEAR LAS ALTAS DE UN MISMO TELEFONO
  // PostgreSQL mantiene este bloqueo
  // hasta que termina la transaccion.

  async bloquearTelefono(
    telefono: string,
    manager: EntityManager
  ): Promise<void> {

    await manager.query(
      "SELECT pg_advisory_xact_lock(8101, hashtext($1::text))",
      //bloqueo que no necesita que exista un registro 
      // en la base de datos para bloquearlo
      [telefono]
    );
  }

  // CREAR UNA ALERTA

  crear(
    datos: Partial<Alerta>,
    manager: EntityManager
  ): Promise<Alerta> {

    const repository = manager.getRepository(Alerta);

    const alerta = repository.create(datos);

    return repository.save(alerta);
  }


  // ACTUALIZAR UNA ALERTA

  actualizar(
    alerta: Alerta,
    manager: EntityManager
  ): Promise<Alerta> {

    return manager.getRepository(Alerta).save(alerta);
  }


  // ELIMINAR UNA ALERTA
  // con CASCADE de la entidad,
  // tambien se eliminan sus novedades

  async eliminar(
    id: number,
    manager: EntityManager
  ): Promise<void> {

    await manager.getRepository(Alerta).delete(id);
  }


  // VALIDAR LAS ZONAS
  // Las zonas son textos almacenados
  // en las propiedades, no un enum

  async buscarZonasValidas(
    zonas: string[],
    manager: EntityManager = AppDataSource.manager
  ): Promise<string[]> {

    if (zonas.length === 0) {
      return [];
    }

    const resultados = await manager
      .getRepository(Propiedad)
      .createQueryBuilder("propiedad")

      .select(
        "DISTINCT LOWER(TRIM(propiedad.zona))",
        "zona"
      )

      .where(
        "LOWER(TRIM(propiedad.zona)) IN (:...zonas)",
        {
          zonas: zonas.map(
            (zona) => zona.trim().toLowerCase()
          ),
        }
      )

      .getRawMany<{ zona: string }>();

    return resultados.map(
      (resultado) => resultado.zona
    );
  }

  // PREVISUALIZAR COINCIDENCIAS
  // Cuenta las propiedades PUBLICADAS
  // que cumplen TODOS los criterios recibidos

  async contarPropiedadesCoincidentes(
    criterios: CriteriosAlertaDto,
    manager: EntityManager = AppDataSource.manager
  ): Promise<number> {

    const consulta = manager
      .getRepository(Propiedad)
      .createQueryBuilder("propiedad")

      .where("propiedad.estado = :estado", {
        estado: EstadoPropiedad.PUBLICADA,
      })

      .andWhere("propiedad.operacion = :operacion", {
        operacion: criterios.operacion,
      });


    // TIPO DE PROPIEDAD

    if (criterios.tipo !== undefined) {

      consulta.andWhere("propiedad.tipo = :tipo", {
        tipo: criterios.tipo,
      });
    }


    // MONEDA

    if (criterios.moneda !== undefined) {

      consulta.andWhere("propiedad.moneda = :moneda", {
        moneda: criterios.moneda,
      });
    }


    // PRECIO MINIMO

    if (criterios.precioMin !== undefined) {

      consulta.andWhere(
        "propiedad.precio >= :precioMin",
        {
          precioMin: criterios.precioMin,
        }
      );
    }


    // PRECIO MAXIMO

    if (criterios.precioMax !== undefined) {

      consulta.andWhere(
        "propiedad.precio <= :precioMax",
        {
          precioMax: criterios.precioMax,
        }
      );
    }


    // ZONAS

    if (criterios.zonas.length > 0) {

      consulta.andWhere(
        "LOWER(TRIM(propiedad.zona)) IN (:...zonas)",
        {
          zonas: criterios.zonas.map(
            (zona) => zona.trim().toLowerCase()
          ),
        }
      );
    }


    // AMBIENTES MINIMOS

    if (criterios.ambientesMin !== undefined) {

      consulta.andWhere(
        "propiedad.ambientes >= :ambientesMin",
        {
          ambientesMin: criterios.ambientesMin,
        }
      );
    }


    // AMENITIES

    // los amenities se guardan
    // en tags como texto separado por comas
    // string_to_array convierte ese texto
    // en un array de PostgreSQL.
    // @> comprueba que contiene TODAS
    // las amenities solicitadas

    if (criterios.amenities.length > 0) {

      consulta.andWhere(
        `
        string_to_array(
          LOWER(propiedad.tags), ','
        ) @> CAST(:amenities AS text[])
        `,
        {
          amenities: criterios.amenities,
        }
      );
    }

    // PostgreSQL realiza el conteo
    // No traemos todas las propiedades a memoria

    return consulta.getCount();
  }


  // CONSTRUIR CONSULTA DE ALERTAS COINCIDENTES

  // Realizamos la busqueda al reves:
  // recibimos una propiedad y buscamos
  // que alertas activas coinciden

  private construirConsultaCoincidencias(
    propiedad: Propiedad,
    manager: EntityManager
  ) {

    return manager
      .getRepository(Alerta)
      .createQueryBuilder("alerta")

      // Solo alertas activas
      .where("alerta.estado = :estado", {
        estado: EstadoAlerta.ACTIVA,
      })

      // Una alerta vencida no puede recibir novedades
      .andWhere(`
        alerta."ultimaVisita" >
        CURRENT_TIMESTAMP - INTERVAL '90 days'
      `)

      // Misma operacion
      .andWhere(
        "alerta.operacion = :operacion",
        {
          operacion: propiedad.operacion,
        }
      )

      // Mismo tipo
      .andWhere(
        "(alerta.tipo IS NULL OR alerta.tipo = :tipo)",
        {
          tipo: propiedad.tipo,
        }
      )

      // Misma moneda
      .andWhere(
        "(alerta.moneda IS NULL OR alerta.moneda = :moneda)",
        {
          moneda: propiedad.moneda,
        }
      )

      // El precio debe superar o igualar el minimo
      .andWhere(
        `(
          alerta."precioMin" IS NULL
          OR alerta."precioMin" <= :precio
        )`,
        {
          precio: propiedad.precio,
        }
      )

      // El precio no debe superar el maximo
      .andWhere(
        `(
          alerta."precioMax" IS NULL
          OR alerta."precioMax" >= :precio
        )`
      )

      // La zona debe pertenecer a las seleccionadas
      .andWhere(
        `(
          cardinality(alerta.zonas) = 0
          OR EXISTS (
            SELECT 1
            FROM unnest(alerta.zonas) AS z(zona)
            WHERE LOWER(TRIM(z.zona)) = :zona
          )
        )`,
        {
          zona: propiedad.zona.trim().toLowerCase(),
        }
      )

      // La cantidad de ambientes debe ser suficiente
      .andWhere(
        `(
          alerta."ambientesMin" IS NULL
          OR alerta."ambientesMin" <= :ambientes
        )`,
        {
          ambientes: propiedad.ambientes,
        }
      )

      // La propiedad debe tener todas las amenities
      .andWhere(
        `
        CAST(alerta.amenities AS text[])
        <@ CAST(:tags AS text[])
        `,
        {
          tags: propiedad.tags.map(
            (tag) => tag.toLowerCase()
          ),
        }
      );
  }


  // BUSCAR ALERTAS COINCIDENTES

  async buscarAlertasCoincidentes(
    propiedad: Propiedad,
    manager: EntityManager = AppDataSource.manager
  ): Promise<Alerta[]> {

    if (propiedad.estado !== EstadoPropiedad.PUBLICADA) {
      return [];
    }

    return this.construirConsultaCoincidencias(
      propiedad,
      manager
    ).getMany();
  }


  // CONTAR ALERTAS COINCIDENTES
  // Lo usamos en Mis propiedades
  // para informar la demanda al vendedor

  async contarAlertasCoincidentes(
    propiedad: Propiedad,
    manager: EntityManager = AppDataSource.manager
  ): Promise<number> {

    if (propiedad.estado !== EstadoPropiedad.PUBLICADA) {
      return 0;
    }

    return this.construirConsultaCoincidencias(
      propiedad,
      manager
    ).getCount();
  }

  // VENCER ALERTAS
  // Actualizar las alertas activas
  // que llevan 90 dias sin ser visitadas

  async vencerAlertas(
    manager: EntityManager = AppDataSource.manager
  ): Promise<void> {

    await manager
      .getRepository(Alerta)
      .createQueryBuilder()

      .update(Alerta)

      .set({
        estado: EstadoAlerta.VENCIDA,
      })

      .where("estado = :estado", {
        estado: EstadoAlerta.ACTIVA,
      })

      .andWhere(`
        "ultimaVisita" <=
        CURRENT_TIMESTAMP - INTERVAL '90 days'
      `)

      .execute();
  }

  // LISTAR NOVEDADES PAGINADAS

  async listarNovedades(
    alertaId: number,
    filtros: ListarNovedadesDto,
    manager: EntityManager = AppDataSource.manager
  ): Promise<{
    novedades: Novedad[];
    total: number;
  }> {

    const consulta = manager
      .getRepository(Novedad)
      .createQueryBuilder("novedad")

      .innerJoinAndSelect(
        "novedad.propiedad",
        "propiedad"
      )

      .leftJoinAndSelect(
        "novedad.historialPrecio",
        "historialPrecio"
      )

      .where("novedad.alerta_id = :alertaId", {
        alertaId,
      });


    // Permite separar las nuevas publicaciones
    // de las bajas de precio

    if (filtros.tipo !== undefined) {

      consulta.andWhere(
        "novedad.tipo = :tipo",
        {
          tipo: filtros.tipo,
        }
      );
    }


    const [novedades, total] = await consulta

      .orderBy("novedad.fechaCreacion", "DESC")

      .addOrderBy("novedad.id", "DESC")

      .skip((filtros.page - 1) * filtros.limit)

      .take(filtros.limit)

      .getManyAndCount();


    return { novedades, total };
  }


  // CONTAR NOVEDADES SIN VER

  // Las propiedades que ya no estan PUBLICADAS
  // no cuentan como novedades sin ver

  contarSinVer(
    alertaId: number,
    manager: EntityManager = AppDataSource.manager
  ): Promise<number> {

    return manager
      .getRepository(Novedad)
      .createQueryBuilder("novedad")

      .innerJoin(
        "novedad.propiedad",
        "propiedad"
      )

      .where("novedad.alerta_id = :alertaId", {
        alertaId,
      })

      .andWhere("novedad.vista = false")

      .andWhere("propiedad.estado = :estado", {
        estado: EstadoPropiedad.PUBLICADA,
      })

      .getCount();
  }


  // MARCAR NOVEDADES COMO VISTAS

  async marcarComoVistas(
    alertaId: number,
    datos: MarcarNovedadesDto,
    manager: EntityManager
  ): Promise<number> {

    const consulta = manager
      .getRepository(Novedad)
      .createQueryBuilder()

      .update(Novedad)

      .set({
        vista: true,
      })

      // Solo puede modificar novedades
      // pertenecientes a su propia alerta.
      .where("alerta_id = :alertaId", {
        alertaId,
      })

      .andWhere("vista = false");


    // Si no quiere marcar todas,
    // filtramos por los IDs seleccionados

    if (datos.todas === false) {

      consulta.andWhere("id IN (:...ids)", {
        ids: datos.ids,
      });
    }


    const resultado = await consulta.execute();

    return resultado.affected ?? 0;
  }
}


// Crea una instancia
export const alertaRepository =
  new AlertaRepository();
