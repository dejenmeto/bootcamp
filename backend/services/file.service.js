import { storage } from "../config/storage.js";
import { fileRepository } from "../repositories/file.repository.js";
import { AppError } from "../utils/app-error.js";

const MAX_SIZE = 100 * 1024 * 1024; // 100 MB

export const fileService = {
  async upload({
    buffer,
    originalName,
    mimeType,
    uploadedBy,
    visibility = "private",
  }) {
    if (!buffer || buffer.length === 0) throw AppError.badRequest("Empty file");
    if (buffer.length > MAX_SIZE)
      throw AppError.badRequest("File too large (max 100 MB)");

    const stored = await storage.put({ buffer, originalName });
    const record = await fileRepository.create({
      uploaded_by: uploadedBy,
      original_name: originalName,
      storage_provider: storage.provider,
      storage_key: stored.storage_key,
      mime_type: mimeType || "application/octet-stream",
      file_size: stored.file_size,
      checksum: stored.checksum,
      visibility,
    });
    return record;
  },

  async getStream(id) {
    const file = await fileRepository.findById(id);
    if (!file) throw AppError.notFound("File not found");
    return { file, ...(await storage.getStream(file.storage_key)) };
  },

  async getMeta(id) {
    const file = await fileRepository.findById(id);
    if (!file) throw AppError.notFound("File not found");
    return file;
  },

  async delete(id) {
    const file = await fileRepository.findById(id);
    if (!file) throw AppError.notFound("File not found");
    await storage.delete(file.storage_key);
    await fileRepository.deleteById(id);
  },
};
