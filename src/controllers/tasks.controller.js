import { tasksService } from "../services/tasks.service.js";
import { emailQueue } from "../queue/emailQueue.js";

// @desc: List all tasks
export async function listTasks(req, res, next) {
  try {
    const {
      status,
      priority,
      assigneeId,
      dueFrom,
      dueTo,
      page = 1,
      limit = 20,
    } = req.query;
    const filters = {
      status,
      priority,
      assigneeId,
      dueFrom,
      dueTo,
    };
    const pagination = {
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 20,
    };
    const result = await tasksService.listTasks(
      req.organizationId,
      filters,
      pagination,
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}

// @desc: Create a task
export async function createTask(req, res, next) {
  try {
    const task = await tasksService.createTask(req.organizationId, req.body);
    res.status(201).json(task);
  } catch (err) {
    next(err);
  }
}

// @desc: Get a task by id
export async function getTask(req, res, next) {
  try {
    const task = await tasksService.getTask(req.organizationId, req.params.id);
    if (!task) {
      return res
        .status(404)
        .json({ error: "Task not found", code: "TASK_NOT_FOUND", details: {} });
    }
    res.json(task);
  } catch (err) {
    next(err);
  }
}

// @desc: Update a task
export async function updateTask(req, res, next) {
  try {
    const task = await tasksService.updateTask(
      req.organizationId,
      req.params.id,
      req.body,
    );
    res.json(task);
  } catch (err) {
    next(err);
  }
}

// @desc: Delete a task by id
export async function deleteTask(req, res, next) {
  try {
    await tasksService.softDeleteTask(req.organizationId, req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

// @desc: Assign a user. Only admin can assign a user
export async function assignUser(req, res, next) {
  try {
    const { userId } = req.body;
    const { task, assignment, assignee } = await tasksService.assignUser(
      req.organizationId,
      req.params.id,
      userId,
    );

    // Consistency strategy:
    // 1. Persist assignment in DB (source of truth).
    // 2. Then enqueue email job. If enqueue fails, assignment stays valid;
    //    we just log and can re-enqueue later.
    let job = null;
    try {
      job = await emailQueue.add(
        "task-assigned",
        {
          taskId: task.id,
          assigneeId: assignee.id,
          assigneeEmail: assignee.email,
          taskTitle: task.title,
        },
        {
          attempts: 3,
          backoff: { type: "exponential", delay: 1000 }, // 1s → 2s → 4s
          removeOnComplete: {
            age: 3600,
            count: 1000,
          },
        },
      );
    } catch (enqueueErr) {
      console.error("Failed to enqueue email job", enqueueErr);
    }

    res.status(201).json({ assignment, jobId: job ? job.id : null });
  } catch (err) {
    next(err);
  }
}

// @desc: Unassign a user. Only admin can unassign a user
export async function unassignUser(req, res, next) {
  try {
    const { userId } = req.body;
    await tasksService.unassignUser(req.organizationId, req.params.id, userId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
