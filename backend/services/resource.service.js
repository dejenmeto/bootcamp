import { resourceRepository } from "../repositories/resource.repository.js";
import { fileRepository } from "../repositories/file.repository.js";
import { AppError } from "../utils/app-error.js";
import { signFileUrl } from "../utils/signed-url.js";

/**
 * Enrich a resource row with a signed URL when it has a file.
 * Never expose raw file_id without a signed_url — browsers can't
 * attach auth headers to <iframe>/<img>/<video>/<a download>.
 */
function enrichResource(resource) {
  if (!resource) return resource;
  return {
    ...resource,
    signed_url: resource.file_id ? signFileUrl(resource.file_id) : null,
  };
}

export const resourceService = {
  async create(data, userId) {
    if (!data.title?.trim()) throw AppError.badRequest("Title is required");

    if (data.resource_type === "video") {
      if (!data.external_url && !data.file_id) {
        throw AppError.badRequest(
          "Video requires either external_url or file_id",
        );
      }
    }
    if (data.file_id) {
      const file = await fileRepository.findById(data.file_id);
      if (!file) throw AppError.notFound("File not found");
    }

    const created = await resourceRepository.create({
      ...data,
      created_by: userId,
    });
    return enrichResource(created);
  },

  async getById(id) {
    const r = await resourceRepository.findById(id);
    if (!r) throw AppError.notFound("Resource not found");
    return enrichResource(r);
  },

  async update(id, data) {
    const r = await resourceRepository.findById(id);
    if (!r) throw AppError.notFound("Resource not found");
    const updated = await resourceRepository.update(id, data);
    return enrichResource(updated);
  },

  async delete(id) {
    const r = await resourceRepository.findById(id);
    if (!r) throw AppError.notFound("Resource not found");
    await resourceRepository.deleteById(id);
  },

  async attachToLesson(lessonId, resourceId, options) {
    const r = await resourceRepository.findById(resourceId);
    if (!r) throw AppError.notFound("Resource not found");
    const attached = await resourceRepository.attachToLesson(
      lessonId,
      resourceId,
      options,
    );
    return {
      ...attached,
      resource: enrichResource(r),
    };
  },

  async detachFromLesson(lessonId, resourceId) {
    await resourceRepository.detachFromLesson(lessonId, resourceId);
  },

  async reorder(lessonId, orderedIds) {
    await resourceRepository.reorderLessonResources(lessonId, orderedIds);
  },

  async listForLesson(lessonId) {
    const rows = await resourceRepository.listLessonResources(lessonId);
    return rows.map(enrichResource);
  },
};
