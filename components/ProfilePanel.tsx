"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { BriefcaseBusiness, Mail, Pencil, UserRound } from "lucide-react";
import { saveProfile } from "@/app/profile-actions";
import { PROFILE_LIMITS, type Profile } from "@/types/profile";

async function preparePhoto(file: File) {
  const image = await createImageBitmap(file);
  try {
    const size = Math.min(image.width, image.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.min(size, 320);
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Photo preparation is unavailable.");
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, (image.width - size) / 2, (image.height - size) / 2,
      size, size, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    image.close();
  }
}

export default function ProfilePanel({ profile, email, role }: {
  profile: Profile;
  email: string;
  role: "Interviewer" | "Interviewee";
}) {
  const [draft, setDraft] = useState<Profile | null>(null);
  const [busy, setBusy] = useState<"photo" | "save" | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (saved && !busy) editButton.current?.focus();
  }, [saved, busy]);
  const visibleProfile = draft ?? profile;
  const initials = visibleProfile.displayName.trim().split(/\s+/u).slice(0, 2)
    .map(word => Array.from(word)[0] ?? "").join("").toUpperCase();

  function closeEditor() {
    setDraft(null);
    setError("");
    editButton.current?.focus();
  }

  async function selectPhoto(file: File) {
    setError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
      setError("Choose a JPG, PNG, or WebP image up to 10 MB.");
      return;
    }
    setBusy("photo");
    try {
      const photo = await preparePhoto(file);
      if (photo.length > PROFILE_LIMITS.photo) throw new Error();
      setDraft(current => current && { ...current, photo });
    } catch {
      setError("This photo could not be prepared. Try another image.");
    } finally {
      setBusy(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || busy) return;
    setBusy("save");
    setError("");
    try {
      const result = await saveProfile(draft);
      if (result.error) {
        setError(result.error);
        return;
      }
      closeEditor();
      setSaved(true);
    } catch {
      setError("Your profile could not be saved. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  const RoleIcon = role === "Interviewer" ? BriefcaseBusiness : UserRound;
  return (
    <section className="profile-card" aria-labelledby="profile-name">
      <div className="profile-banner" aria-hidden="true" />
      <div className="profile-content">
        <div className="profile-heading">
          <div className="profile-avatar" aria-hidden="true">
            {visibleProfile.photo ? <img src={visibleProfile.photo} alt="" /> : initials || <UserRound size={30} />}
          </div>
          <button type="button" ref={editButton} className="profile-button" aria-expanded={Boolean(draft)}
            onClick={() => {
              if (draft) closeEditor();
              else {
                setDraft(profile);
                setSaved(false);
              }
            }} disabled={busy !== null}>
            <Pencil size={15} /> {draft ? "Close editor" : "Edit profile"}
          </button>
        </div>
        <div className="profile-identity">
          <div>
            <h1 id="profile-name">{profile.displayName}</h1>
            {profile.headline && <p className="profile-headline">{profile.headline}</p>}
          </div>
          <div className="profile-details">
            <span className="profile-role"><RoleIcon size={15} /> {role}</span>
            {email && <span><Mail size={15} /> {email}</span>}
          </div>
        </div>
        {profile.bio && <p className="profile-bio">{profile.bio}</p>}
        {draft && <form className="profile-editor" onSubmit={submit}>
          <fieldset disabled={busy !== null}>
            <div className="profile-editor-fields">
              <label>Display name
                <input autoFocus required autoComplete="name" maxLength={PROFILE_LIMITS.displayName} value={draft.displayName}
                  onChange={event => setDraft({ ...draft, displayName: event.target.value })} />
              </label>
              <label>Headline
                <input placeholder="e.g. Frontend engineer" maxLength={PROFILE_LIMITS.headline} value={draft.headline}
                  onChange={event => setDraft({ ...draft, headline: event.target.value })} />
              </label>
              <label className="profile-bio-field">Bio
                <textarea rows={3} maxLength={PROFILE_LIMITS.bio} value={draft.bio}
                  onChange={event => setDraft({ ...draft, bio: event.target.value })} />
              </label>
            </div>
            <div className="profile-photo-controls">
              <label className="profile-button profile-upload">
                {busy === "photo" ? "Preparing photo…" : "Upload profile photo"}
                <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp"
                  onChange={event => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) void selectPhoto(file);
                  }} />
              </label>
              {draft.photo && <button type="button" className="text-link text-sm"
                onClick={() => setDraft({ ...draft, photo: "" })}>Remove photo</button>}
            </div>
            {error && <p role="alert" className="mt-3 text-sm text-alert">{error}</p>}
            <div className="profile-editor-actions">
              <button type="submit" className="profile-button bg-action text-on-action">
                {busy === "save" ? "Saving…" : "Save profile"}
              </button>
              <button type="button" className="profile-button" onClick={closeEditor}>Cancel</button>
            </div>
          </fieldset>
        </form>}
        {saved && <p role="status" className="mt-3 text-sm text-secondary">Profile saved.</p>}
      </div>
    </section>
  );
}
