import { notificationRepository } from "../repositories/notification.repository.js";

export const auditService = {
  async list(query) {
    const limit = Math.min(500, Number(query.limit) || 100);
    const offset = Number(query.offset) || 0;
    return notificationRepository.listAudit({
      actorId: query.actorId,
      entityType: query.entityType,
      entityId: query.entityId,
      action: query.action,
      from: query.from,
      to: query.to,
      limit,
      offset,
    });
  },
};
