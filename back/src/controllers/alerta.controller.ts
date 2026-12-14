import { Request, Response } from "express";
import {
  criteriosAlertaSchema,
  crearAlertaSchema,
  editarAlertaSchema,
  cambiarEstadoAlertaSchema,
  codigoSeguimientoSchema,
  listarNovedadesSchema,
  marcarNovedadesSchema,
} from "../dtos/alerta-dto";
import { alertaService } from "../services/alerta-service";


class AlertaController {

  // PREVISUALIZAR COINCIDENCIAS

  async previsualizar(
    request: Request,
    response: Response
  ) {

    try {

      // Validamos los criterios recibidos.
      const resultado =
        criteriosAlertaSchema.safeParse(request.body);

      // Si los criterios no son validos,
      // devolvemos un error 400.
      if (!resultado.success) {

        return response.status(400).json({
          mensaje: "Los criterios de búsqueda no son válidos",
          errores: resultado.error.issues,
        });
      }

      // Enviamos los criterios validados al Service.
      const datos = await alertaService.previsualizar(
        resultado.data
      );

      // Devolvemos la cantidad de coincidencias.
      return response.status(200).json(datos);

    } catch (error) {

      // Si alguna zona no existe en nuestro TPO
      if (
        error instanceof Error &&
        error.message.startsWith("Zonas no válidas")
      ) {

        return response.status(400).json({
          mensaje: error.message,
        });
      }

      console.error(error);

      return response.status(500).json({
        mensaje: "Error al previsualizar la búsqueda",
      });
    }
  }


  // CREAR UNA ALERTA

  async crear(
    request: Request,
    response: Response
  ) {

    try {

      // Validamos el nombre, telefono y criterios
      const resultado =
        crearAlertaSchema.safeParse(request.body);

      if (!resultado.success) {

        return response.status(400).json({
          mensaje: "Los datos de la alerta no son válidos",
          errores: resultado.error.issues,
        });
      }

      // Creamos la alerta usando los datos validados.
      const alerta = await alertaService.crear(
        resultado.data
      );

      // 201 significa que se creo un nuevo recurso
      // La respuesta contiene el codigo de seguimiento
      return response.status(201).json(alerta);

    } catch (error) {

      // Si el telefono ya tiene 5 alertas,
      // devolvemos un conflicto
      if (
        error instanceof Error &&
        error.message ===
          "Este teléfono ya tiene el máximo de 5 alertas"
      ) {

        return response.status(409).json({
          mensaje: error.message,
        });
      }

      // Comprobamos si existen zonas invalidas
      if (
        error instanceof Error &&
        error.message.startsWith("Zonas no válidas")
      ) {

        return response.status(400).json({
          mensaje: error.message,
        });
      }

      console.error(error);

      return response.status(500).json({
        mensaje: "Error al crear la alerta",
      });
    }
  }


  // CONSULTAR UNA ALERTA

  async consultar(
    request: Request,
    response: Response
  ) {

    try {

      // Evitamos que la respuesta se guarde en cache,
      // porque contiene informacion privada
      response.set("Cache-Control", "no-store");

      // Obtenemos y validamos el codigo de la URL
      const codigo =
        codigoSeguimientoSchema.safeParse(
          request.params.codigo
        );

      if (!codigo.success) {

        return response.status(404).json({
          mensaje: "Alerta no encontrada",
        });
      }

      // Validamos los parametros de paginacion
      const resultado =
        listarNovedadesSchema.safeParse(request.query);

      if (!resultado.success) {

        return response.status(400).json({
          mensaje: "Los parámetros de consulta no son válidos",
          errores: resultado.error.issues,
        });
      }

      // Consultamos la alerta y sus novedades
      const alerta = await alertaService.consultar(
        codigo.data,
        resultado.data
      );

      return response.status(200).json(alerta);

    } catch (error) {

      // Si no existe una alerta con ese codigo.
      if (
        error instanceof Error &&
        error.message === "Alerta no encontrada"
      ) {

        return response.status(404).json({
          mensaje: error.message,
        });
      }

      console.error(error);

      return response.status(500).json({
        mensaje: "Error al consultar la alerta",
      });
    }
  }


  // EDITAR LOS CRITERIOS

  async editar(
    request: Request,
    response: Response
  ) {

    try {

      // Validamos el codigo de seguimiento
      const codigo =
        codigoSeguimientoSchema.safeParse(
          request.params.codigo
        );

      if (!codigo.success) {

        return response.status(404).json({
          mensaje: "Alerta no encontrada",
        });
      }

      // Validamos los nuevos criterios
      const resultado =
        editarAlertaSchema.safeParse(request.body);

      if (!resultado.success) {

        return response.status(400).json({
          mensaje: "Los criterios de búsqueda no son válidos",
          errores: resultado.error.issues,
        });
      }

      // Enviamos el codigo y los criterios al Service
      await alertaService.editar(
        codigo.data,
        resultado.data
      );

      return response.status(200).json({
        mensaje: "Criterios actualizados correctamente",
      });

    } catch (error) {

      if (
        error instanceof Error &&
        error.message === "Alerta no encontrada"
      ) {

        return response.status(404).json({
          mensaje: error.message,
        });
      }

      if (
        error instanceof Error &&
        error.message.startsWith("Zonas no válidas")
      ) {

        return response.status(400).json({
          mensaje: error.message,
        });
      }

      console.error(error);

      return response.status(500).json({
        mensaje: "Error al editar la alerta",
      });
    }
  }


  // CAMBIAR EL ESTADO DE UNA ALERTA

  async cambiarEstado(
    request: Request,
    response: Response
  ) {

    try {

      // Validamos el codigo recibido por la URL
      const codigo =
        codigoSeguimientoSchema.safeParse(
          request.params.codigo
        );

      if (!codigo.success) {

        return response.status(404).json({
          mensaje: "Alerta no encontrada",
        });
      }

      // Validamos el estado recibido por el body
      const resultado =
        cambiarEstadoAlertaSchema.safeParse(
          request.body
        );

      if (!resultado.success) {

        return response.status(400).json({
          mensaje: "El estado de la alerta no es válido",
          errores: resultado.error.issues,
        });
      }

      // El Service comprueba si la transicion
      // entre los estados esta permitida
      await alertaService.cambiarEstado(
        codigo.data,
        resultado.data
      );

      return response.status(200).json({
        mensaje: "Estado actualizado correctamente",
        estado: resultado.data.estado,
      });

    } catch (error) {

      // La alerta no existe
      if (
        error instanceof Error &&
        error.message === "Alerta no encontrada"
      ) {

        return response.status(404).json({
          mensaje: error.message,
        });
      }

      // El cambio de estado no esta permitido
      if (
        error instanceof Error &&
        error.message ===
          "Cambio de estado de alerta no permitido"
      ) {

        return response.status(409).json({
          mensaje: error.message,
        });
      }

      console.error(error);

      return response.status(500).json({
        mensaje: "Error al cambiar el estado de la alerta",
      });
    }
  }


  // MARCAR NOVEDADES COMO VISTAS

  async marcarComoVistas(
    request: Request,
    response: Response
  ) {

    try {

      // Validamos el codigo de seguimiento
      const codigo =
        codigoSeguimientoSchema.safeParse(
          request.params.codigo
        );

      if (!codigo.success) {

        return response.status(404).json({
          mensaje: "Alerta no encontrada",
        });
      }

      // Validamos si quiere marcar todas
      // las novedades o solamente algunas.
      const resultado =
        marcarNovedadesSchema.safeParse(
          request.body
        );

      if (!resultado.success) {

        return response.status(400).json({
          mensaje: "Los datos de las novedades no son válidos",
          errores: resultado.error.issues,
        });
      }

      const datos = await alertaService.marcarComoVistas(
        codigo.data,
        resultado.data
      );

      return response.status(200).json({
        mensaje: "Novedades marcadas como vistas",
        cantidad: datos.cantidad,
      });

    } catch (error) {

      if (
        error instanceof Error &&
        error.message === "Alerta no encontrada"
      ) {

        return response.status(404).json({
          mensaje: error.message,
        });
      }

      console.error(error);

      return response.status(500).json({
        mensaje: "Error al marcar las novedades como vistas",
      });
    }
  }


  // ELIMINAR UNA ALERTA

  async eliminar(
    request: Request,
    response: Response
  ) {

    try {

      // Validamos el codigo de seguimiento.
      const codigo =
        codigoSeguimientoSchema.safeParse(
          request.params.codigo
        );

      if (!codigo.success) {

        return response.status(404).json({
          mensaje: "Alerta no encontrada",
        });
      }

      // Eliminamos la alerta y sus novedades
      await alertaService.eliminar(codigo.data);

      // la operacion fue exitosa
      // y no necesitamos devolver contenido
      return response.status(204).send();

    } catch (error) {

      if (
        error instanceof Error &&
        error.message === "Alerta no encontrada"
      ) {

        return response.status(404).json({
          mensaje: error.message,
        });
      }

      console.error(error);

      return response.status(500).json({
        mensaje: "Error al eliminar la alerta",
      });
    }
  }
}


// Creamos una instancia
export const alertaController =
  new AlertaController();
