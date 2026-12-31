"use server";

import { revalidatePath } from "next/cache";
import { currentAccount } from "@/server/account-session";
import { getDb } from "@/server/db";
import { PROFILE_LIMITS, type Profile } from "@/types/profile";

export async function saveProfile(input: Profile) {
  const account = await currentAccount();
  if (!account) return { error: "Sign in again to save your profile." };

  if (!input || typeof input.displayName !== "string" || typeof input.headline !== "string" ||
    typeof input.bio !== "string" || typeof input.photo !== "string") {
    return { error: "Check your profile details and try again." };
  }

  const profile = {
    displayName: input.displayName.trim(),
    headline: input.headline.trim(),
    bio: input.bio.trim(),
    photo: input.photo,
  };
  if (!profile.displayName || profile.displayName.length > PROFILE_LIMITS.displayName ||
    profile.headline.length > PROFILE_LIMITS.headline || profile.bio.length > PROFILE_LIMITS.bio) {
    return { error: "Enter a display name and check the field lengths." };
  }
  if (profile.photo && (profile.photo.length > PROFILE_LIMITS.photo ||
    !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(profile.photo))) {
    return { error: "Choose another photo and try again." };
  }

  const result = await (await getDb()).collection("users").updateOne(
    { id: account.id }, { $set: { profile } },
  );
  if (!result.matchedCount) return { error: "Your account could not be found." };

  revalidatePath("/");
  return { profile };
}
