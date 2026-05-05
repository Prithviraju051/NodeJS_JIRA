/**
 * modules/tasks/task.validator.ts — Validation rules for task endpoints
 *
 * createTaskValidator  — ensures title is present and project ID is provided
 * updateStatusValidator — ensures the new status is one of the valid values
 *
 * Note: the actual status transition logic (e.g. todo → in-progress only)
 * is enforced in task.controller.ts using isValidStatusTransition().
 * These validators only check that the value is structurally valid.
 */

/** Validates the create task request body */
export const createTaskValidator = (body: Record<string, unknown>): string | null => {
  const { title, project } = body as { title: string; project: string };
  if (!title || String(title).trim().length < 2) return 'Task title must be at least 2 characters';
  if (!project) return 'Project ID is required';
  return null;
};

/** Validates the update status request body */
export const updateStatusValidator = (body: Record<string, unknown>): string | null => {
  const { status } = body as { status: string };
  if (!['todo', 'in-progress', 'done'].includes(status)) return 'Invalid status value';
  return null;
};
