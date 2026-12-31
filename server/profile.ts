import { PROFILE_LIMITS, type Profile } from "@/types/profile";
import { getDb } from "./db";

export function readProfile(value: unknown, fallback: string): Profile {
  const stored = value && typeof value === "object" ? value as Partial<Profile> : {};
  return {
    displayName: typeof stored.displayName === "string" && stored.displayName.trim()
      ? stored.displayName : fallback.slice(0, PROFILE_LIMITS.displayName),
    headline: typeof stored.headline === "string" ? stored.headline : "",
    bio: typeof stored.bio === "string" ? stored.bio : "",
    photo: typeof stored.photo === "string" ? stored.photo : "",
  };
}

export async function accountDisplayName(account: { id: string; name?: string | null; email?: string | null }) {
  const user = await (await getDb()).collection("users").findOne(
    { id: account.id }, { projection: { "profile.displayName": 1 } },
  );
  return readProfile(user?.profile, account.name || account.email || "Participant").displayName;
}
