import { prisma } from "../config/db.js";

// Functions to be used in projects controller
export const projectsService = {
  async listProjects(organizationId) {
    return prisma.project.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: "desc" },
    });
  },

  async createProject(organizationId, data) {
    if (!data.name) {
      const err = new Error("Project name is required");
      err.status = 400;
      err.code = "VALIDATION_ERROR";
      throw err;
    }
    return prisma.project.create({
      data: {
        name: data.name,
        description: data.description || null,
        organizationId,
      },
    });
  },

  async getProject(organizationId, projectId) {
    return prisma.project.findFirst({
      where: { id: projectId, organizationId, deletedAt: null },
    });
  },

  async updateProject(organizationId, projectId, data) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, organizationId, deletedAt: null },
    });
    if (!project) {
      const err = new Error("Project not found");
      err.status = 404;
      err.code = "PROJECT_NOT_FOUND";
      throw err;
    }
    return prisma.project.update({
      where: { id: project.id },
      data: {
        name: data.name ?? project.name,
        description: data.description ?? project.description,
      },
    });
  },

  async softDeleteProject(organizationId, projectId) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, organizationId, deletedAt: null },
    });
    if (!project) {
      const err = new Error("Project not found");
      err.status = 404;
      err.code = "PROJECT_NOT_FOUND";
      throw err;
    }
    await prisma.project.update({
      where: { id: project.id },
      data: { deletedAt: new Date() },
    });
  },

  async getDashboard(organizationId, projectId) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, organizationId, deletedAt: null },
    });
    if (!project) {
      const err = new Error("Project not found");
      err.status = 404;
      err.code = "PROJECT_NOT_FOUND";
      throw err;
    }

    const counts = await prisma.task.groupBy({
      by: ["status"],
      where: { projectId: project.id, deletedAt: null },
      _count: { _all: true },
    });

    const result = {
      projectId: project.id,
      statusCounts: {
        todo: 0,
        in_progress: 0,
        review: 0,
        done: 0,
      },
    };

    counts.forEach((row) => {
      result.statusCounts[row.status] = row._count._all;
    });

    return result;
  },
};
