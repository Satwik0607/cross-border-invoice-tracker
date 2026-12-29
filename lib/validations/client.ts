import { z } from "zod";

export const SUPPORTED_CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "INR",
  "CAD",
  "AUD",
  "JPY",
] as const;

export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export const clientSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name must be 100 characters or fewer."),
  email: z.string().trim().pipe(z.email("Enter a valid email address.")),
  company: z
    .string()
    .trim()
    .max(100, "Company must be 100 characters or fewer.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  default_currency: z
    .enum(SUPPORTED_CURRENCIES, { error: "Select a supported currency." })
    .default("USD"),
});

export type ClientInput = z.infer<typeof clientSchema>;

export interface ClientRecord {
  id: string;
  name: string;
  email: string;
  company: string | null;
  default_currency: SupportedCurrency;
  created_at: string;
}
