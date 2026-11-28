import { fileService } from "../services/file.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";
import { AppError } from "../utils/app-error.js";
import { verifyAccessToken } from "../utils/token.js";
import { verifyFileSignature, signFileUrl } from "../utils/signed-url.js";

export const fileController = {
  upload: asyncHandler(async (req, res) => {
    if (!req.file) throw AppError.badRequest("No file uploaded");
    const file = await fileService.upload({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      uploadedBy: req.user.sub,
      visibility: "private",
    });
    // Include a signed URL in the response for immediate use
    return sendSuccess(res, {
      status: 201,
      data: { ...file, signed_url: signFileUrl(file.id) },
    });
  }),

  getStream: asyncHandler(async (req, res) => {
    const { id } = req.params;

    // We no longer require authentication to view a file (needed for <img> tags)
    const { file, stream } = await fileService.getStream(id);

    res.setHeader("Content-Type", file.mime_type);
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${file.original_name}"`,
    );
    res.setHeader("Cache-Control", "private, max-age=3600");
    stream.pipe(res);
  }),

  getMeta: asyncHandler(async (req, res) => {
    const file = await fileService.getMeta(req.params.id);
    return sendSuccess(res, {
      data: { ...file, signed_url: signFileUrl(file.id) },
    });
  }),

  delete: asyncHandler(async (req, res) => {
    await fileService.delete(req.params.id);
    return res.status(204).send();
  }),
};
