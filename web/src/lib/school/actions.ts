"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Sign out and land on the School portal's signed-out page. (Sign-in reuses sendCode/verifyCode from lib/auth.) */
export async function signOutSchool(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/school/signed-out");
}
