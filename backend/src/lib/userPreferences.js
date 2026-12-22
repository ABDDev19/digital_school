import { z } from "zod";

export const authPreferencesSchema = z.object({
  preferredLanguage: z.enum(["EN", "FA", "PS"]),
});
