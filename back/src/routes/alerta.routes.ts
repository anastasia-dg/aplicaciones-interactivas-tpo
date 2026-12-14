import { Router } from "express";
import { alertaController } from "../controllers/alerta.controller";

// Creamos el router de alertas.
export const alertaRouter = Router();

// POST /alertas/previsualizar
// Contar cuantas propiedades coinciden
alertaRouter.post(
  "/previsualizar",
  alertaController.previsualizar
);


// POST /alertas
// Crear una alerta de busqueda
alertaRouter.post(
  "/",
  alertaController.crear
);


// GET /alertas/:codigo
// Consultar una alerta y sus novedades
alertaRouter.get(
  "/:codigo",
  alertaController.consultar
);


// PUT /alertas/:codigo
// Reemplazar los criterios de la alerta
alertaRouter.put(
  "/:codigo",
  alertaController.editar
);


// PATCH /alertas/:codigo/estado
// Pausar o reactivar una alerta
alertaRouter.patch(
  "/:codigo/estado",
  alertaController.cambiarEstado
);


// PATCH /alertas/:codigo/novedades/vistas
// Marcar una, varias o todas las novedades
alertaRouter.patch(
  "/:codigo/novedades/vistas",
  alertaController.marcarComoVistas
);


// DELETE /alertas/:codigo
// Eliminar una alerta y sus novedades
alertaRouter.delete(
  "/:codigo",
  alertaController.eliminar
);
