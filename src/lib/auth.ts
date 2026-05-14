import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { readStore } from "@/lib/store";
import { Member } from "@/lib/types";

export const MEMBER_COOKIE = "soda-member-id";

export async function getCurrentMember(): Promise<Member | null> {
  const cookieStore = await cookies();
  const memberId = cookieStore.get(MEMBER_COOKIE)?.value;
  if (!memberId) {
    return null;
  }

  const store = await readStore();
  return store.members.find((member) => member.id === memberId) ?? null;
}

export async function requireMember(): Promise<Member> {
  const member = await getCurrentMember();
  if (!member) {
    redirect("/login");
  }
  return member;
}

