"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fetchFxRate } from "@/lib/fx";
import {
  calculateInvoiceTotals,
  calculateLineTotal,
  toMinorUnits,
} from "@/lib/money";
import { createClient } from "@/lib/supabase/server";
import {
  createInvoiceSchema,
  invoiceStatusSchema,
  type InvoiceStatus,
} from "@/lib/validations/invoice";

export type CreateInvoiceActionResult = {
  success?: boolean;
  id?: string;
  error?: string;
  fieldErrors?: Record<string, string[]>;
};

export type InvoiceMutationResult = {
  success?: boolean;
  error?: string;
};

const invoiceIdSchema = z.uuid("Invalid invoice ID.");

export async function createInvoiceAction(
  input: unknown,
): Promise<CreateInvoiceActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to create an invoice." };
  }

  const parsed = createInvoiceSchema.safeParse(input);
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return {
      error: parsed.error.issues[0]?.message ?? "Please check your invoice details.",
      fieldErrors,
    };
  }

  const data = parsed.data;

  const { data: clientRow, error: clientError } = await supabase
    .from("clients")
    .select("id")
    .eq("id", data.client_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (clientError || !clientRow) {
    return { error: "Selected client was not found." };
  }

  let fx: { rate: number; date: string };
  try {
    fx = await fetchFxRate(data.invoice_currency, data.home_currency);
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : "Unable to fetch the live FX rate. Please try again.",
    };
  }

  let computedItems: {
    description: string;
    quantity: number;
    unit_price_minor: number;
    line_total_minor: number;
    sort_order: number;
  }[];
  let taxBps: number;
  let totals: {
    subtotalMinor: number;
    taxMinor: number;
    totalMinor: number;
    homeTotalMinor: number;
  };

  try {
    computedItems = data.items.map((item, index) => {
      const unitPriceMinor = toMinorUnits(item.unit_price, data.invoice_currency);
      const lineTotalMinor = calculateLineTotal(item.quantity, unitPriceMinor);

      return {
        description: item.description,
        quantity: item.quantity,
        unit_price_minor: unitPriceMinor,
        line_total_minor: lineTotalMinor,
        sort_order: index,
      };
    });

    taxBps = Math.round(data.tax_percent * 100);
    totals = calculateInvoiceTotals(
      computedItems.map((item) => ({
        quantity: item.quantity,
        unitPriceMinor: item.unit_price_minor,
      })),
      taxBps,
      fx.rate,
      data.invoice_currency,
      data.home_currency,
    );
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : "Failed to calculate invoice totals.",
    };
  }

  const { data: invoice, error: invoiceError } = await supabase
    .from("invoices")
    .insert({
      user_id: user.id,
      client_id: data.client_id,
      invoice_number: data.invoice_number,
      status: "draft",
      issue_date: data.issue_date,
      due_date: data.due_date,
      invoice_currency: data.invoice_currency,
      home_currency: data.home_currency,
      fx_rate: fx.rate,
      fx_date: fx.date,
      subtotal_minor: totals.subtotalMinor,
      tax_bps: taxBps,
      tax_minor: totals.taxMinor,
      total_minor: totals.totalMinor,
      home_total_minor: totals.homeTotalMinor,
      notes: data.notes,
    })
    .select("id")
    .single();

  if (invoiceError || !invoice) {
    if (invoiceError?.code === "23505") {
      return { error: "An invoice with this number already exists." };
    }
    return { error: invoiceError?.message ?? "Failed to create invoice." };
  }

  const { error: itemsError } = await supabase.from("invoice_items").insert(
    computedItems.map((item) => ({
      invoice_id: invoice.id,
      user_id: user.id,
      ...item,
    })),
  );

  if (itemsError) {
    await supabase
      .from("invoices")
      .delete()
      .eq("id", invoice.id)
      .eq("user_id", user.id);

    return {
      error: `Failed to save invoice line items: ${itemsError.message}`,
    };
  }

  revalidatePath("/dashboard/invoices");
  revalidatePath("/dashboard");

  return { success: true, id: invoice.id };
}

export async function updateInvoiceStatusAction(
  invoiceId: string,
  status: InvoiceStatus,
): Promise<InvoiceMutationResult> {
  const parsedId = invoiceIdSchema.safeParse(invoiceId);
  if (!parsedId.success) {
    return { error: "Invalid invoice ID." };
  }

  const parsedStatus = invoiceStatusSchema.safeParse(status);
  if (!parsedStatus.success) {
    return { error: "Invalid invoice status." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to update an invoice." };
  }

  const { error } = await supabase
    .from("invoices")
    .update({ status: parsedStatus.data })
    .eq("id", parsedId.data)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/invoices");
  revalidatePath("/dashboard");

  return { success: true };
}

export async function deleteInvoiceAction(
  invoiceId: string,
): Promise<InvoiceMutationResult> {
  const parsedId = invoiceIdSchema.safeParse(invoiceId);
  if (!parsedId.success) {
    return { error: "Invalid invoice ID." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to delete an invoice." };
  }

  const { error } = await supabase
    .from("invoices")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/invoices");
  revalidatePath("/dashboard");

  return { success: true };
}
