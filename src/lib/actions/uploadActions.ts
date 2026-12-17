"use server";

/**
 * src/lib/actions/uploadActions.ts
 *
 * Next.js Server Actions for marksheet upload and cancellation.
 *
 * Security model:
 *  - User identity comes exclusively from the server-side session cookie,
 *    never from any value supplied by the browser.
 *  - All database writes and Storage operations use the admin client
 *    (service-role key) so that RLS never blocks a legitimate server action.
 *  - The admin client is imported from a server-only module; the secret key
 *    is never accessible to client-side code.
 *  - Partial state (db row without file, file without db row) is cleaned up
 *    before returning an error to the caller.
 */

import { cookies } from "next/headers";
import { createClient as createUserClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { isStorageError } from "@supabase/storage-js";
import type { Upload, UploadStatus } from "@/lib/database.types";

// ─── Constants ────────────────────────────────────────────────────────────────

const BUCKET = "marksheets";
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

/** MIME types accepted for upload, matched against the File object's type. */
const ALLOWED_MIME_TYPES: ReadonlySet<string> = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

// ─── Result types ─────────────────────────────────────────────────────────────

export type UploadResult =
  | { success: true;  uploadId: string; storagePath: string }
  | { success: false; error: string };

export type CancelResult =
  | { success: true }
  | { success: false; error: string };

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Retrieves the authenticated user's ID from the session cookie.
 * Because auth.users.id == profiles.id by design (the signup trigger
 * creates a matching profiles row), this value is also the profile_id.
 *
 * Throws if there is no valid session.
 */
async function getProfileId(): Promise<string> {
  const cookieStore = await cookies();
  const userClient  = createUserClient(cookieStore);

  const {
    data: { user },
    error,
  } = await userClient.auth.getUser();

  if (error || !user) {
    throw new Error("Not authenticated");
  }

  return user.id; // equals profiles.id
}

/**
 * Strips every character that is not a letter, digit, hyphen, underscore,
 * or dot, then caps the result at 200 characters.
 *
 * This prevents path traversal and shell-special characters from ever
 * appearing in the storage object path.
 */
function sanitiseFilename(raw: string): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_")   // collapse repeated underscores
    .slice(0, 200)             // hard cap
    || "upload";               // fallback if everything was stripped
}

// ─── Action: uploadMarksheet ──────────────────────────────────────────────────

/**
 * Accepts a marksheet file from the browser via a FormData payload,
 * validates it, uploads it to the private Storage bucket, and creates
 * a corresponding row in the uploads table.
 *
 * FormData fields expected:
 *   file           – the File object
 *   semesterNumber – integer 1–20 as a string
 *
 * The profile_id is read from the server session; it is never taken
 * from FormData.
 */
export async function uploadMarksheet(
  formData: FormData
): Promise<UploadResult> {

  // ── 1. Authenticate ──────────────────────────────────────────────────────
  let profileId: string;
  try {
    profileId = await getProfileId();
  } catch {
    return { success: false, error: "Authentication required." };
  }

  // ── 2. Extract inputs ────────────────────────────────────────────────────
  const file = formData.get("file");
  const semesterRaw = formData.get("semesterNumber");

  if (!(file instanceof File)) {
    return { success: false, error: "No file provided." };
  }

  // ── 3. Validate file ─────────────────────────────────────────────────────
  if (file.size === 0) {
    return { success: false, error: "File is empty." };
  }

  if (file.size > MAX_BYTES) {
    return { success: false, error: "File exceeds the 10 MB size limit." };
  }

  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return {
      success: false,
      error: "Only PDF, JPEG, PNG and WebP files are accepted.",
    };
  }

  // ── 4. Validate semester number ──────────────────────────────────────────
  const semesterNumber = Number(semesterRaw);
  if (
    !Number.isInteger(semesterNumber) ||
    semesterNumber < 1 ||
    semesterNumber > 20
  ) {
    return { success: false, error: "Semester number must be between 1 and 20." };
  }

  const admin = createAdminClient();

  // ── 5. Insert the uploads row with a placeholder storage_path ────────────
  //
  // We insert first so that the UUID assigned by PostgreSQL becomes the
  // second segment of the storage path, tying the file to its db record.
  // The placeholder "__pending__" is replaced in step 7.
  // If the insert fails, nothing has been stored and no cleanup is needed.
  const { data: insertedRow, error: insertError } = await admin
    .from("uploads")
    .insert({
      profile_id:      profileId,
      storage_path:    "__pending__",   // replaced after upload succeeds
      original_name:   file.name,
      mime_type:       file.type,
      file_size_bytes: file.size,
      semester_number: semesterNumber,
      status:          "pending" satisfies UploadStatus,
      // ocr_output and error_message are left NULL — server-managed
    })
    .select("id")
    .single();

  if (insertError || !insertedRow) {
    return {
      success: false,
      error: "Failed to create upload record. Please try again.",
    };
  }

  const uploadId   = insertedRow.id as string;
  const filename   = sanitiseFilename(file.name);
  const storagePath = `${profileId}/${uploadId}/${filename}`;

  // ── 6. Upload the file to Storage ────────────────────────────────────────
  //
  // The admin client bypasses Storage RLS, so no INSERT policy is needed
  // for the authenticated role.
  const fileBuffer = await file.arrayBuffer();

  const { error: storageError } = await admin.storage
    .from(BUCKET)
    .upload(storagePath, fileBuffer, {
      contentType: file.type,
      upsert:      false,   // never overwrite — the upload_id is unique
    });

  if (storageError) {
    // ── Failure path A: file upload failed ──────────────────────────────
    // The db row exists but no object is in Storage.
    // Delete the row to prevent an orphaned "pending" record.
    await admin.from("uploads").delete().eq("id", uploadId);

    // Surface a specific message when the error is configuration-related
    // (e.g. the private "marksheets" bucket has not been provisioned), so the
    // problem is diagnosable rather than a generic "try again".
    const isMissingBucket = /bucket/i.test(storageError.message);
    return {
      success: false,
      error: isMissingBucket
        ? `Storage bucket "${BUCKET}" is not available. Please contact support.`
        : "File upload failed. Please try again.",
    };
  }

  // ── 7. Update the uploads row with the real storage_path ─────────────────
  const { error: updateError } = await admin
    .from("uploads")
    .update({ storage_path: storagePath })
    .eq("id", uploadId);

  if (updateError) {
    // ── Failure path B: storage_path update failed ───────────────────────
    // The file is in Storage but the row is inconsistent.
    // Remove the uploaded object, then delete the row.
    await admin.storage.from(BUCKET).remove([storagePath]);
    await admin.from("uploads").delete().eq("id", uploadId);

    return {
      success: false,
      error: "Failed to finalise upload record. Please try again.",
    };
  }

  return { success: true, uploadId, storagePath };
}

// ─── Action: cancelUpload ─────────────────────────────────────────────────────

/**
 * Cancels a pending marksheet upload.
 *
 * Steps:
 *  1. Authenticate and retrieve the student's profile_id from the session.
 *  2. Validate uploadId against the full UUID format regex.
 *  3. Fetch the uploads row — the WHERE clause enforces ownership.
 *  4. Reject if the status is not 'pending' (server-managed states cannot
 *     be cancelled by the student).
 *  5. If storage_path is a real path (not "__pending__"), delete the
 *     Storage object. If deletion fails, return an error immediately —
 *     the database record is NOT archived until the file is confirmed gone.
 *  6. Set status = 'archived' on the uploads row.
 *
 * The uploadId argument comes from the browser, but ownership is enforced
 * server-side by filtering on both id AND profile_id.
 */
export async function cancelUpload(
  uploadId: string
): Promise<CancelResult> {

  // ── 1. Authenticate ──────────────────────────────────────────────────────
  let profileId: string;
  try {
    profileId = await getProfileId();
  } catch {
    return { success: false, error: "Authentication required." };
  }

  // ── 2. Validate the uploadId input ───────────────────────────────────────
  // Validate the full UUID v4 format: 8-4-4-4-12 hex digits.
  // This rejects path traversal attempts, empty strings, and any value
  // that could not be a valid PostgreSQL UUID primary key.
  const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (typeof uploadId !== "string" || !UUID_RE.test(uploadId)) {
    return { success: false, error: "Invalid upload ID." };
  }

  const admin = createAdminClient();

  // ── 3. Fetch the row — ownership enforced by both id and profile_id ──────
  const { data: row, error: fetchError } = await admin
    .from("uploads")
    .select("id, profile_id, storage_path, status")
    .eq("id", uploadId)
    .eq("profile_id", profileId)   // student can only see their own rows
    .single<Pick<Upload, "id" | "profile_id" | "storage_path" | "status">>();

  if (fetchError || !row) {
    // Not found or not owned by this student — return the same message
    // to avoid leaking whether a row exists for a different student.
    return { success: false, error: "Upload not found." };
  }

  // ── 4. Only pending uploads may be cancelled ─────────────────────────────
  if (row.status !== "pending") {
    return {
      success: false,
      error: `Cannot cancel an upload with status '${row.status}'.`,
    };
  }

  // ── 5. Delete the Storage object ─────────────────────────────────────────
  //
  // Two cases where we skip the Storage delete entirely:
  //   a) storage_path is falsy — guards against future schema relaxation.
  //   b) storage_path is "__pending__" — the file never reached Storage
  //      because the upload action failed before step 6.
  //
  // For all other paths we attempt deletion and inspect the error carefully:
  //
  //   • Success (no error)             → proceed to archive.
  //   • Not-found (object already gone) → treat as already deleted; proceed
  //     to archive. Detected via:
  //       - error.code === "NoSuchKey"  (S3-compatible path)
  //       - error.status === 404 AND error.code is absent  (Supabase path)
  //     This is the same logic the storage-js library uses internally.
  //   • Any other error                → return an error; leave row pending.
  //     Archiving while the file still exists creates an unrecoverable orphan.
  if (row.storage_path && row.storage_path !== "__pending__") {
    const { error: storageRemoveError } = await admin.storage
      .from(BUCKET)
      .remove([row.storage_path]);

    if (storageRemoveError) {
      const isNotFound =
        isStorageError(storageRemoveError) &&
        (storageRemoveError.message.toLowerCase().includes("not found") ||
          // StorageApiError has .status (number) and .statusCode (string).
          // The library's own internal check is:
          //   error.code === "NoSuchKey" || (error.status === 404 && !error.code)
          // We replicate that here using the publicly typed fields.
          ("status" in storageRemoveError &&
            storageRemoveError.status === 404));

      if (!isNotFound) {
        console.error(
          "[cancelUpload] Storage remove failed for upload",
          uploadId,
          storageRemoveError.message
        );
        return {
          success: false,
          error:
            "Could not delete the uploaded file. The upload has not been cancelled. " +
            "Please try again or contact support.",
        };
      }

      // Object was already gone — safe to proceed with archiving.
      console.info(
        "[cancelUpload] Storage object already absent for upload",
        uploadId,
        "— proceeding to archive."
      );
    }
  }

  // ── 6. Archive the database row ───────────────────────────────────────────
  // The uploads table BEFORE UPDATE trigger and RLS UPDATE policy on the
  // authenticated role restrict what students can write directly.
  // Here we use the admin client, which bypasses both, so we can set any
  // valid status value from the CHECK constraint.
  const { error: archiveError } = await admin
    .from("uploads")
    .update({ status: "archived" satisfies UploadStatus })
    .eq("id", uploadId)
    .eq("profile_id", profileId);  // double-checked on the write path

  if (archiveError) {
    return {
      success: false,
      error: "Failed to archive upload record. Please try again.",
    };
  }

  return { success: true };
}
