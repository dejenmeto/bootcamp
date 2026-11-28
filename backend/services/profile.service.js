import { profileRepository } from "../repositories/profile.repository.js";
import { AppError } from "../utils/app-error.js";

const PUBLIC_FIELDS = [
  "id",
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
];

export const profileService = {
  async get() {
    const profile = await profileRepository.find();
    if (!profile) throw AppError.notFound("Profile not initialized");
    return profile;
  },

  async getPublic() {
    const profile = await this.get();
    const result = {};
    for (const key of PUBLIC_FIELDS) result[key] = profile[key];
    return result;
  },

  async update(patch) {
    await this.get();
    return profileRepository.update(patch);
  },
};
