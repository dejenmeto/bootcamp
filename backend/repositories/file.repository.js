import { query } from "../config/db.js";

export const fileRepository = {
  async create({
    uploaded_by,
    original_name,
    storage_provider,
    storage_key,
    mime_type,
    file_size,
    checksum,
    visibility = "private",
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO stored_files
         (uploaded_by, original_name, storage_provider, storage_key,
          mime_type, file_size, checksum, visibility)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        uploaded_by,
        original_name,
        storage_provider,
        storage_key,
        mime_type,
        file_size,
        checksum,
        visibility,
      ],
    );
    return row;
  },

  async findById(id) {
    const {
      rows: [row],
    } = await query(
      "SELECT * FROM stored_files WHERE id = $1 AND status = $2",
      [id, "active"],
    );
    return row ?? null;
  },

  async deleteById(id) {
    const {
      rows: [row],
    } = await query(
      `UPDATE stored_files
          SET status = 'deleted'
        WHERE id = $1
        RETURNING *`,
      [id],
    );
    return row ?? null;
  },
};
