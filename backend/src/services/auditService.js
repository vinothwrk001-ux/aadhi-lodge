import { AuditLog } from '../models/index.js';

export const recordAuditLog = async ({
  propertyId,
  actor = null,
  actorRole = 'system',
  action,
  entityType,
  entityId,
  beforeState = null,
  afterState = null,
  ipAddress = '',
  userAgent = '',
  metadata = {}
}) => {
  try {
    await AuditLog.create({
      propertyId,
      actor,
      actorRole,
      action,
      entityType,
      entityId: String(entityId),
      beforeState,
      afterState,
      ipAddress,
      userAgent,
      metadata
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record audit entry:', err.message);
  }
};
