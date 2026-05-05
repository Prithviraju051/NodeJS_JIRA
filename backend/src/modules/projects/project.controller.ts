/**
 * modules/projects/project.controller.ts — Project management handlers
 *
 * createProject    POST  /projects              super_admin only
 * getProjects      GET   /projects              scoped by role (see below)
 * getProject       GET   /projects/:id          any member of the project
 * addMember        POST  /projects/:id/members  super_admin or project admin
 * removeMember     DELETE /projects/:id/members/:userId  super_admin or project admin
 * setProjectAdmin  PATCH /projects/:id/admin    super_admin only
 * deleteProject    DELETE /projects/:id         super_admin only
 *
 * Role-scoped getProjects:
 *   super_admin → all projects
 *   admin       → only projects where they are the projectAdmin
 *   member      → only projects where they are in the members array
 */

import { Response } from 'express';
import { Project } from './project.model';
import { User } from '../users/user.model';
import { AuthRequest } from '../../types';
import { sendSuccess, sendError } from '../../utils/response';

/** POST /projects — create a new project and optionally assign a project admin */
export const createProject = async (req: AuthRequest, res: Response): Promise<void> => {
  const { name, description, projectAdminId } = req.body;

  // Validate the project admin user exists before creating the project
  if (projectAdminId) {
    const pa = await User.findById(projectAdminId);
    if (!pa) { sendError(res, 'Project admin user not found', 404); return; }
  }

  const project = await Project.create({
    name,
    description,
    createdBy: req.user!._id,
    projectAdmin: projectAdminId || null,
    // Auto-add the project admin as the first member if provided
    members: projectAdminId ? [projectAdminId] : [],
  });
  sendSuccess(res, project, 201, 'Project created');
};

/** GET /projects — returns projects filtered by the caller's role */
export const getProjects = async (req: AuthRequest, res: Response): Promise<void> => {
  let filter = {};

  if (req.user!.role === 'admin') {
    // Project admin only sees projects they manage
    filter = { projectAdmin: req.user!._id };
  } else if (req.user!.role === 'member') {
    // Members only see projects they belong to
    filter = { members: req.user!._id };
  }
  // super_admin: no filter — sees everything

  const projects = await Project.find(filter)
    .populate('createdBy', 'name email')
    .populate('projectAdmin', 'name email')
    .populate('members', 'name email');
  sendSuccess(res, projects);
};

/** GET /projects/:id — fetch a single project; members are restricted to their own projects */
export const getProject = async (req: AuthRequest, res: Response): Promise<void> => {
  const project = await Project.findById(req.params.id)
    .populate('projectAdmin', 'name email')
    .populate('members', 'name email');
  if (!project) { sendError(res, 'Project not found', 404); return; }

  // Members can only view projects they belong to
  if (req.user!.role === 'member' && !project.members.map(String).includes(String(req.user!._id))) {
    sendError(res, 'Access denied', 403); return;
  }
  sendSuccess(res, project);
};

/** POST /projects/:id/members — add an existing user to the project's member list */
export const addMember = async (req: AuthRequest, res: Response): Promise<void> => {
  const { userId } = req.body;

  // Verify the user to be added actually exists
  const member = await User.findById(userId);
  if (!member) { sendError(res, 'User not found', 404); return; }

  // $addToSet prevents duplicate entries in the members array
  const project = await Project.findByIdAndUpdate(
    req.params.id,
    { $addToSet: { members: userId } },
    { new: true }
  ).populate('members', 'name email');
  if (!project) { sendError(res, 'Project not found', 404); return; }
  sendSuccess(res, project, 200, 'Member added');
};

/** DELETE /projects/:id/members/:userId — remove a user from the project */
export const removeMember = async (req: AuthRequest, res: Response): Promise<void> => {
  const project = await Project.findByIdAndUpdate(
    req.params.id,
    { $pull: { members: req.params.userId } }, // $pull removes the matching element
    { new: true }
  ).populate('members', 'name email');
  if (!project) { sendError(res, 'Project not found', 404); return; }
  sendSuccess(res, project, 200, 'Member removed');
};

/** PATCH /projects/:id/admin — assign or change the project admin (super_admin only) */
export const setProjectAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  const { userId } = req.body;

  const user = await User.findById(userId);
  if (!user) { sendError(res, 'User not found', 404); return; }

  // Also add the new admin to the members list if not already there
  const project = await Project.findByIdAndUpdate(
    req.params.id,
    { projectAdmin: userId, $addToSet: { members: userId } },
    { new: true }
  ).populate('projectAdmin', 'name email');
  if (!project) { sendError(res, 'Project not found', 404); return; }
  sendSuccess(res, project, 200, 'Project admin assigned');
};

/** DELETE /projects/:id — permanently delete a project (super_admin only) */
export const deleteProject = async (req: AuthRequest, res: Response): Promise<void> => {
  const project = await Project.findByIdAndDelete(req.params.id);
  if (!project) { sendError(res, 'Project not found', 404); return; }
  sendSuccess(res, null, 200, 'Project deleted');
};
