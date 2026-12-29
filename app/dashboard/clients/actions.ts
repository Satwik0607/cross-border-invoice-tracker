"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { clientSchema } from "@/lib/validations/client";

export type ClientActionState = {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  success?: boolean;
};

const clientIdSchema = z.uuid("Invalid client ID.");

function readOptionalString(value: FormDataEntryValue | null): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  return value.length > 0 ? value : undefined;
}

export async function createClientAction(
  _prevState: ClientActionState,
  formData: FormData,
): Promise<ClientActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to add a client." };
  }

  const rawName = formData.get("name");
  const rawEmail = formData.get("email");
  const rawCompany = formData.get("company");

  const parsed = clientSchema.safeParse({
    name: typeof rawName === "string" ? rawName : "",
    email: typeof rawEmail === "string" ? rawEmail : "",
    company: typeof rawCompany === "string" ? rawCompany : undefined,
    default_currency: readOptionalString(formData.get("default_currency")),
  });

  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  const { error } = await supabase.from("clients").insert({
    user_id: user.id,
    name: parsed.data.name,
    email: parsed.data.email,
    company: parsed.data.company,
    default_currency: parsed.data.default_currency,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/clients");
  revalidatePath("/dashboard");

  return { success: true };
}

export async function deleteClientAction(
  clientId: string,
): Promise<{ error?: string; success?: boolean }> {
  const parsedId = clientIdSchema.safeParse(clientId);
  if (!parsedId.success) {
    return { error: "Invalid client ID." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to delete a client." };
  }

  const { error } = await supabase
    .from("clients")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", user.id);

  if (error) {
    if (error.code === "23503") {
      return {
        error:
          "Cannot delete this client because they have existing invoices. Delete those invoices first.",
      };
    }
    return { error: error.message };
  }

  revalidatePath("/dashboard/clients");
  revalidatePath("/dashboard");

  return { success: true };
}
