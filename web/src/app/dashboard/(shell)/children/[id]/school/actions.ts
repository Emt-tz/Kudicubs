"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The parent agrees to share this child's learning with the class behind the code. The database re-checks ownership. */
export async function joinClass(formData: FormData): Promise<void> {
  const child = String(formData.get("child") ?? "");
  const code = String(formData.get("code") ?? "").slice(0, 20);
  if (!UUID.test(child)) redirect("/dashboard");
  const path = `/dashboard/children/${child}/school`;
  if (formData.get("agree") !== "on") redirect(`${path}?${new URLSearchParams({ code, err: "agree" })}`);
  const supabase = await createClient();
  const { error } = await supabase.rpc("parent_join_class", { p_child: child, p_code: code });
  revalidatePath(path);
  redirect(error ? `${path}?err=failed` : `${path}?joined=1`);
}
