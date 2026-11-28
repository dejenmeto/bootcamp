import { z } from "zod";

export const setPermissionsSchema = z.object({
  permissions: z
    .array(z.string().trim().min(1))
    .max(200, "Too many permissions"),
});
