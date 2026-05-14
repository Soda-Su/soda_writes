"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { MEMBER_COOKIE } from "@/lib/auth";
import { readStore } from "@/lib/store";

export async function signInAction(formData: FormData) {
  const memberId = String(formData.get("memberId") ?? "");
  const store = await readStore();
  const member = store.members.find((item) => item.id === memberId);

  if (!member) {
    redirect("/login");
  }

  const cookieStore = await cookies();
  cookieStore.set(MEMBER_COOKIE, member.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/"
  });

  redirect("/");
}

