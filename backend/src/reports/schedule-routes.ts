import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import type { TypeBoxReply, TypeBoxRequest } from "@/shared/fastify";
import { scheduleService } from "@/reports/schedule-service";
import {
  CreateScheduleRoute,
  DeleteScheduleRoute,
  ListSchedulesRoute,
  RunScheduleRoute,
  UpdateScheduleRoute,
} from "@/reports/schedule-schemas";

export async function listSchedules(
  _req: TypeBoxRequest<typeof ListSchedulesRoute>,
  _reply: TypeBoxReply<typeof ListSchedulesRoute>,
) {
  return scheduleService.listSchedules();
}

export async function createSchedule(
  req: TypeBoxRequest<typeof CreateScheduleRoute>,
  reply: TypeBoxReply<typeof CreateScheduleRoute>,
) {
  const schedule = await scheduleService.createSchedule(req.body);
  reply.code(201);
  return schedule;
}

export async function updateSchedule(
  req: TypeBoxRequest<typeof UpdateScheduleRoute>,
  _reply: TypeBoxReply<typeof UpdateScheduleRoute>,
) {
  return scheduleService.updateSchedule(req.params.id, req.body);
}

export async function deleteSchedule(
  req: TypeBoxRequest<typeof DeleteScheduleRoute>,
  reply: TypeBoxReply<typeof DeleteScheduleRoute>,
) {
  await scheduleService.deleteSchedule(req.params.id);
  reply.code(204);
}

export async function runSchedule(
  req: TypeBoxRequest<typeof RunScheduleRoute>,
  reply: TypeBoxReply<typeof RunScheduleRoute>,
) {
  const result = await scheduleService.runNow(req.params.id);
  reply.code(202);
  return result;
}

export const scheduleRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.get("/reports/schedules", { schema: ListSchedulesRoute }, listSchedules);
  app.post(
    "/reports/schedules",
    { schema: CreateScheduleRoute },
    createSchedule,
  );
  app.patch(
    "/reports/schedules/:id",
    { schema: UpdateScheduleRoute },
    updateSchedule,
  );
  app.delete(
    "/reports/schedules/:id",
    { schema: DeleteScheduleRoute },
    deleteSchedule,
  );
  app.post(
    "/reports/schedules/:id/run",
    { schema: RunScheduleRoute },
    runSchedule,
  );
};
