import { query } from "../config/db.js";

const ALLOWED_FIELDS = [
  "name",
  "legal_name",
  "tagline",
  "description",
  "logo_file_id",
  "website_url",
  "contact_email",
  "contact_phone",
  "country_code",
  "timezone",
  "default_currency",
  "address_line",
  "city",
  "branding",
  "settings",
];

const JSONB_FIELDS = ["branding", "settings"];

export const profileRepository = {
  async find() {
    const {
      rows: [row],
    } = await query("SELECT * FROM organization_profile WHERE id = 1");
    return row ?? null;
  },

  async update(patch) {
    const updates = [];
    const values = [];
    let i = 1;

    for (const key of ALLOWED_FIELDS) {
      if (patch[key] === undefined) continue;
      const isJson = JSONB_FIELDS.includes(key);
      const value = isJson ? JSON.stringify(patch[key]) : patch[key];
      updates.push(`${key} = $${i}${isJson ? "::jsonb" : ""}`);
      values.push(value);
      i++;
    }

    if (updates.length === 0) return this.find();

    const {
      rows: [row],
    } = await query(
      `UPDATE organization_profile
          SET ${updates.join(", ")},
              updated_at = NOW()
        WHERE id = 1
        RETURNING *`,
      values,
    );
    return row;
  },
};
