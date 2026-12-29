import { z } from "zod";
import { SUPPORTED_CURRENCIES } from "./client";

export const INVOICE_STATUSES = ["draft", "sent", "paid", "overdue"] as const;

export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const invoiceStatusSchema = z.enum(INVOICE_STATUSES, {
  error: "Select a valid invoice status.",
});

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function isoDateSchema(label: string) {
  return z
    .string()
    .trim()
    .refine(isValidIsoDate, `${label} must be a valid YYYY-MM-DD date.`);
}

export const invoiceItemSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, "Description is required.")
    .max(200, "Description must be 200 characters or fewer."),
  quantity: z
    .number({ error: "Quantity must be a number." })
    .finite("Quantity must be a valid number.")
    .positive("Quantity must be greater than 0."),
  unit_price: z
    .number({ error: "Unit price must be a number." })
    .finite("Unit price must be a valid number.")
    .min(0, "Unit price cannot be negative."),
});

export const createInvoiceSchema = z
  .object({
    client_id: z.uuid("Select a valid client."),
    invoice_number: z
      .string()
      .trim()
      .min(1, "Invoice number is required.")
      .max(50, "Invoice number must be 50 characters or fewer."),
    issue_date: isoDateSchema("Issue date"),
    due_date: isoDateSchema("Due date"),
    invoice_currency: z.enum(SUPPORTED_CURRENCIES, {
      error: "Select a supported invoice currency.",
    }),
    home_currency: z.enum(SUPPORTED_CURRENCIES, {
      error: "Select a supported home currency.",
    }),
    tax_percent: z
      .number({ error: "Tax percentage must be a number." })
      .finite("Tax percentage must be a valid number.")
      .min(0, "Tax percentage cannot be negative.")
      .max(100, "Tax percentage cannot exceed 100%.")
      .default(0),
    notes: z
      .string()
      .trim()
      .max(1000, "Notes must be 1000 characters or fewer.")
      .optional()
      .transform((value) => (value && value.length > 0 ? value : null)),
    items: z
      .array(invoiceItemSchema)
      .min(1, "Add at least one line item."),
  })
  .refine((data) => data.due_date >= data.issue_date, {
    message: "Due date must be on or after the issue date.",
    path: ["due_date"],
  });

export type InvoiceItemInput = z.infer<typeof invoiceItemSchema>;
export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;
