import { prisma } from "../config/db.js";

// Builds filters for tasks
function buildTaskFilters(organizationId, filters) {
  const where = {
    deletedAt: null,
    project: {
      organizationId,
      deletedAt: null,
    },
  };

  if (filters.status) {
    where.status = filters.status;
  }
  if (filters.priority) {
    where.priority = filters.priority;
  }
  if (filters.assigneeId) {
    where.assignments = {
      some: { userId: filters.assigneeId },
    };
  }
  if (filters.dueFrom || filters.dueTo) {
    where.dueDate = {};
    if (filters.dueFrom) {
      where.dueDate.gte = new Date(filters.dueFrom);
    }
    if (filters.dueTo) {
      where.dueDate.lte = new Date(filters.dueTo);
    }
  }

  return where;
}

// Functions to be used in tasks controller
export const tasksService = {
  async listTasks(organizationId, filters, pagination) {
    const where = buildTaskFilters(organizationId, filters);

    const page = pagination.page || 1;
    const limit = pagination.limit || 20;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      prisma.task.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.task.count({ where }),
    ]);

    return { data, total, page, limit };
  },

  async createTask(organizationId, data) {
    if (!data.title || !data.projectId) {
      const err = new Error("Title and projectId are required");
      err.status = 400;
      err.code = "VALIDATION_ERROR";
      throw err;
    }

    // Ensure project belongs to org → enforces multi-tenant isolation
    const project = await prisma.project.findFirst({
      where: { id: data.projectId, organizationId, deletedAt: null },
    });
    if (!project) {
      const err = new Error("Project not found");
      err.status = 404;
      err.code = "PROJECT_NOT_FOUND";
      throw err;
    }

    return prisma.task.create({
      data: {
        title: data.title,
        description: data.description || null,
        status: data.status || "todo",
        priority: data.priority || "medium",
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        projectId: project.id,
      },
    });
  },

  async getTask(organizationId, taskId) {
    return prisma.task.findFirst({
      where: {
        id: taskId,
        deletedAt: null,
        project: {
          organizationId,
          deletedAt: null,
        },
      },
    });
  },

  async updateTask(organizationId, taskId, data) {
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        deletedAt: null,
        project: { organizationId, deletedAt: null },
      },
    });
    if (!task) {
      const err = new Error("Task not found");
      err.status = 404;
      err.code = "TASK_NOT_FOUND";
      throw err;
    }

    return prisma.task.update({
      where: { id: task.id },
      data: {
        title: data.title ?? task.title,
        description: data.description ?? task.description,
        status: data.status ?? task.status,
        priority: data.priority ?? task.priority,
        dueDate: data.dueDate ? new Date(data.dueDate) : task.dueDate,
      },
    });
  },

  async softDeleteTask(organizationId, taskId) {
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        deletedAt: null,
        project: { organizationId, deletedAt: null },
      },
    });
    if (!task) {
      const err = new Error("Task not found");
      err.status = 404;
      err.code = "TASK_NOT_FOUND";
      throw err;
    }
    await prisma.task.update({
      where: { id: task.id },
      data: { deletedAt: new Date() },
    });
  },

  async assignUser(organizationId, taskId, userId) {
    if (!userId) {
      const err = new Error("userId is required");
      err.status = 400;
      err.code = "VALIDATION_ERROR";
      throw err;
    }

    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        deletedAt: null,
        project: { organizationId, deletedAt: null },
      },
    });
    if (!task) {
      const err = new Error("Task not found");
      err.status = 404;
      err.code = "TASK_NOT_FOUND";
      throw err;
    }

    // Ensure assignee is in same org
    const membership = await prisma.orgMember.findFirst({
      where: { userId, organizationId },
      include: { user: true },
    });
    if (!membership) {
      const err = new Error("Assignee must belong to the same organization");
      err.status = 400;
      err.code = "ASSIGNEE_INVALID";
      throw err;
    }

    // Upsert prevents duplicates; DB unique constraint enforces this as well
    const assignment = await prisma.taskAssignment.upsert({
      where: {
        taskId_userId: { taskId: task.id, userId },
      },
      update: {},
      create: {
        taskId: task.id,
        userId,
      },
    });

    return { task, assignment, assignee: membership.user };
  },

  async unassignUser(organizationId, taskId, userId) {
    if (!userId) {
      const err = new Error("userId is required");
      err.status = 400;
      err.code = "VALIDATION_ERROR";
      throw err;
    }

    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        deletedAt: null,
        project: { organizationId, deletedAt: null },
      },
    });
    if (!task) {
      const err = new Error("Task not found");
      err.status = 404;
      err.code = "TASK_NOT_FOUND";
      throw err;
    }

    await prisma.taskAssignment.deleteMany({
      where: { taskId: task.id, userId },
    });
  },
};
