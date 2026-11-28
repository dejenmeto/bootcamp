import { notificationService } from "../services/notification.service.js";
import { auditService } from "../services/audit.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";

export const notificationController = {
  list: asyncHandler(async (req, res) => {
    const data = await notificationService.listForUser(req.user.sub, req.query);
    return sendSuccess(res, { data });
  }),

  unreadCount: asyncHandler(async (req, res) => {
    const count = await notificationService.unreadCount(req.user.sub);
    return sendSuccess(res, { data: { count } });
  }),

  markRead: asyncHandler(async (req, res) => {
    const n = await notificationService.markRead(req.params.id, req.user.sub);
    return sendSuccess(res, { data: n });
  }),

  markAllRead: asyncHandler(async (req, res) => {
    const count = await notificationService.markAllRead(req.user.sub);
    return sendSuccess(res, { data: { marked: count } });
  }),

  getPreferences: asyncHandler(async (req, res) => {
    const prefs = await notificationService.getPreferences(req.user.sub);
    return sendSuccess(res, { data: prefs });
  }),

  updatePreference: asyncHandler(async (req, res) => {
    const pref = await notificationService.updatePreference(
      req.user.sub,
      req.params.type,
      req.body,
    );
    return sendSuccess(res, { data: pref });
  }),

  broadcast: asyncHandler(async (req, res) => {
    const result = await notificationService.broadcast(req.body, req.user.sub);
    return sendSuccess(res, { data: result });
  }),
};

export const auditController = {
  list: asyncHandler(async (req, res) => {
    const data = await auditService.list(req.query);
    return sendSuccess(res, { data });
  }),
};
