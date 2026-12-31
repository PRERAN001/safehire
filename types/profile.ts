export type Profile = {
  displayName: string;
  headline: string;
  bio: string;
  photo: string;
};

export const PROFILE_LIMITS = {
  displayName: 60,
  headline: 100,
  bio: 400,
  photo: 180_000,
} as const;
