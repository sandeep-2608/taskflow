import { projectsService } from "../services/projects.service.js";

// @desc: List all projects
export async function listProjects(req, res, next) {
  try {
    const projects = await projectsService.listProjects(req.organizationId);
    res.json({ data: projects });
  } catch (err) {
    next(err);
  }
}

// @desc: Create a project
export async function createProject(req, res, next) {
  try {
    const project = await projectsService.createProject(
      req.organizationId,
      req.body,
    );
    res.status(201).json(project);
  } catch (err) {
    next(err);
  }
}

// @desc: Get a project by id
export async function getProject(req, res, next) {
  try {
    const project = await projectsService.getProject(
      req.organizationId,
      req.params.id,
    );
    if (!project) {
      return res.status(404).json({
        error: "Project not found",
        code: "PROJECT_NOT_FOUND",
        details: {},
      });
    }
    res.json(project);
  } catch (err) {
    next(err);
  }
}

// @desc: Update a project
export async function updateProject(req, res, next) {
  try {
    const project = await projectsService.updateProject(
      req.organizationId,
      req.params.id,
      req.body,
    );
    res.json(project);
  } catch (err) {
    next(err);
  }
}

// @desc: Delete a project by id
export async function deleteProject(req, res, next) {
  try {
    await projectsService.softDeleteProject(req.organizationId, req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

// @desc: Get project dashboard
export async function projectDashboard(req, res, next) {
  try {
    const dashboard = await projectsService.getDashboard(
      req.organizationId,
      req.params.id,
    );
    res.json(dashboard);
  } catch (err) {
    next(err);
  }
}
