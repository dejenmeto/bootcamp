import { api } from "./api.js";

export const checklistService = {
  getForStudent: (batchId, checklistId) =>
    api.get(`/learning/batches/${batchId}/checklists/${checklistId}`),

  toggleItem: (batchId, checklistId, itemId, isCompleted) =>
    api.patch(
      `/learning/batches/${batchId}/checklists/${checklistId}/items/${itemId}`,
      {
        is_completed: isCompleted,
      },
    ),
};
