import * as logRepo from './activityLog.repository.js';

/**
 * Activity log service — records admin actions for audit trail.
 *
 * Call from any service/controller:
 *   import * as activityLog from '../activityLog/activityLog.service.js';
 *   await activityLog.log({ userId, action: 'create', entity: 'product', entityId, description, req });
 */

export const getAll = (queryParams) => logRepo.findAll(queryParams);

/**
 * Log an activity.
 * @param {Object} params
 * @param {string} params.userId - Who performed the action
 * @param {string} params.action - 'create', 'update', 'delete', 'login', 'status_change'
 * @param {string} params.entity - 'product', 'order', 'user', etc.
 * @param {string} [params.entityId] - ID of affected document
 * @param {string} [params.description] - Human-readable description
 * @param {*} [params.oldValue] - Previous value (for updates)
 * @param {*} [params.newValue] - New value (for updates)
 * @param {Object} [params.req] - Express request (for IP/user agent)
 */
export const log = async ({ userId, action, entity, entityId, description = '', oldValue = null, newValue = null, req = null }) => {
  return logRepo.create({
    user: userId,
    action,
    entity,
    entityId: entityId || null,
    description,
    oldValue,
    newValue,
    ip: req?.ip || req?.headers?.['x-forwarded-for'] || '',
    userAgent: req?.headers?.['user-agent'] || '',
  });
};

/** Clean up logs older than X days (for cron job) */
export const cleanup = async (daysOld = 90) => {
  const cutoff = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);
  return logRepo.deleteOlderThan(cutoff);
};
