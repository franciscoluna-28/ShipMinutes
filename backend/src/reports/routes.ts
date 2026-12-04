import type { FastifyPluginAsync } from "fastify";
import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import type { TypeBoxReply, TypeBoxRequest } from "@/shared/fastify";
import { reportsService } from "@/reports/service";
import { GetReportRoute, ListReportsRoute } from "@/reports/schemas";
import { renderNotFoundPage, renderReportPage } from "@/reports/page";

export async function listReports(
  req: TypeBoxRequest<typeof ListReportsRoute>,
  _reply: TypeBoxReply<typeof ListReportsRoute>,
) {
  return reportsService.listReports({
    projectId: req.query.projectId,
    limit: req.query.limit ?? 20,
  });
}

export async function getReport(
  req: TypeBoxRequest<typeof GetReportRoute>,
  _reply: TypeBoxReply<typeof GetReportRoute>,
) {
  return reportsService.getReport(req.params.id);
}

export const reportRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.get("/reports", { schema: ListReportsRoute }, listReports);
  app.get("/reports/:id", { schema: GetReportRoute }, getReport);
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const publicReportRoutes: FastifyPluginAsync = async (app) => {
  app.get("/r/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    if (!UUID_RE.test(id)) {
      return reply
        .code(404)
        .type("text/html; charset=utf-8")
        .send(renderNotFoundPage());
    }
    try {
      const report = await reportsService.getReport(id);
      return reply
        .type("text/html; charset=utf-8")
        .send(renderReportPage(report));
    } catch (error) {
      if ((error as { statusCode?: number }).statusCode === 404) {
        return reply
          .code(404)
          .type("text/html; charset=utf-8")
          .send(renderNotFoundPage());
      }
      throw error;
    }
  });
};
