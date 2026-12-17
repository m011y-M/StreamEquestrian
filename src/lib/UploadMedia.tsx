"use client";

import { useState } from "react";
import { createUploadIntent, markUploadUploaded, type MediaActionResult } from "@/app/media/actions";
import { createExternalVideo } from "@/app/media/actions";
import { createSupabaseBrowserClient } from "./supabase-browser";

export default function UploadMedia() {
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [mode, setMode] = useState<"upload" | "external">("upload");

  async function upload(formData: FormData) {
    const file = formData.get("file");
    if (!(file instanceof File)) {
      setMessage("Choose a media file.");
      return;
    }
    setUploading(true);
    const result = await createUploadIntent({
      title: String(formData.get("title") ?? ""),
      disciplineSlug: String(formData.get("disciplineSlug") ?? ""),
      contentType: file.type,
      sizeBytes: file.size,
    }) as MediaActionResult;
    if (!result.ok || !result.upload) {
      setMessage(result.message);
      setUploading(false);
      return;
    }

    try {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) throw new Error("Storage unavailable");
      const { error } = await supabase.storage
        .from("media-original")
        .uploadToSignedUrl(result.upload.path, result.upload.token, file, {
          contentType: file.type,
          upsert: false,
        });
      if (error) throw error;
      const completed = await markUploadUploaded(result.upload.intentId) as MediaActionResult;
      setMessage(completed.message);
    } catch {
      setMessage("The upload failed. No media was published.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
    <div className="tabs" aria-label="Media submission type">
      <button type="button" className={mode === "upload" ? "active" : ""} onClick={() => setMode("upload")}>File upload</button>
      <button type="button" className={mode === "external" ? "active" : ""} onClick={() => setMode("external")}>YouTube link</button>
    </div>
    {mode === "upload" ? (
    <form action={upload} className="auth-form">
      <label>Title<input name="title" required minLength={1} maxLength={160} /></label>
      <label>Discipline
        <select name="disciplineSlug" defaultValue="">
          <option value="">General</option>
          <option value="polo">Polo</option>
          <option value="eventing">Eventing</option>
          <option value="show-jumping">Show jumping</option>
          <option value="dressage">Dressage</option>
          <option value="hunting">Hunting</option>
          <option value="endurance">Endurance</option>
          <option value="other">Other</option>
        </select>
      </label>
      <label>Media file<input name="file" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" required /></label>
      <button className="button dark" type="submit" disabled={uploading}>{uploading ? "Uploading..." : "Submit media"}</button>
      {message && <p role="status">{message}</p>}
    </form>
    ) : (
      <ExternalVideoForm onResult={setMessage} />
    )}
    </>
  );
}

function ExternalVideoForm({ onResult }: { onResult: (message: string) => void }) {
  async function submit(formData: FormData) {
    const result = await createExternalVideo({
      title: String(formData.get("title") ?? ""),
      disciplineSlug: String(formData.get("disciplineSlug") ?? "") || undefined,
      videoUrl: String(formData.get("videoUrl") ?? ""),
    }) as MediaActionResult;
    onResult(result.message);
  }
  return (
    <form action={submit} className="auth-form">
      <label>Title<input name="title" required minLength={1} maxLength={160} /></label>
      <label>Discipline
        <select name="disciplineSlug" defaultValue="">
          <option value="">General</option>
          <option value="polo">Polo</option>
          <option value="eventing">Eventing</option>
          <option value="show-jumping">Show jumping</option>
          <option value="dressage">Dressage</option>
          <option value="hunting">Hunting</option>
          <option value="endurance">Endurance</option>
          <option value="other">Other</option>
        </select>
      </label>
      <label>Public YouTube or Instagram URL
        <input name="videoUrl" type="url" required placeholder="https://www.youtube.com/watch?v=... or https://www.instagram.com/p/..." />
      </label>
      <button className="button dark" type="submit">Submit video</button>
    </form>
  );
}
