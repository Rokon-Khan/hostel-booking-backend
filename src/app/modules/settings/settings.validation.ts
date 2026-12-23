import z from "zod";

// Coerces a multipart string value into a parsed JSON array, or passes through an existing array
const jsonArray = (itemSchema: z.ZodTypeAny) =>
  z.preprocess((val) => {
    if (Array.isArray(val)) return val;
    if (typeof val === "string") {
      try {
        const parsed = JSON.parse(val);
        return Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        return [val];
      }
    }
    return val;
  }, z.array(itemSchema).optional());

// Coerces "true"/"false" strings from multipart into booleans
const coercedBoolean = z.preprocess((val) => {
  if (typeof val === "string") {
    if (val === "true") return true;
    if (val === "false") return false;
  }
  return val;
}, z.boolean().optional());

export const settingsSchema = z.object({
  site_name: z.string().min(1, "Site name is required"),
  site_logo_url: z.url("Invalid URL").optional(),
  site_favicon_url: z.url("Invalid URL").optional(),
  contact_email: z.email("Invalid email address").optional(),
  contact_phone: z.string().optional(),
  address: z.string().optional(),
  vat_number: z.string().optional(),
  tax_id: z.string().optional(),
  company_reg_number: z.string().optional(),
  company_details: z.string().optional(),
  facebook_url: jsonArray(z.string()),
  twitter_url: jsonArray(z.string()),
  instagram_url: jsonArray(z.string()),
  youTube_url: jsonArray(z.string()),
  linkedin_url: jsonArray(z.string()),
  currency: z.string().optional(),
  timezone: z.string().optional(),
  date_format: z.string().optional(),
  language: z.string().optional(),
  maintenance_mode: coercedBoolean,
  delivery_charges: z.preprocess(
    (value) => {
      if (typeof value === "string") {
        try {
          value = JSON.parse(value);
        } catch {
          return value;
        }
      }
      if (!Array.isArray(value) && value && typeof value === "object") {
        value = [value];
      }
      return value;
    },
    z
      .array(
        z.object({
          id: z.coerce.number().optional(),
          zone: z.string().min(1, "Zone is required"),
          amount: z.coerce.number(),
          free_delivery_threshold: z.coerce.number().optional(),
        }),
      )
      .optional(),
  ),
});

export const updateSettingsSchema = settingsSchema.partial();
