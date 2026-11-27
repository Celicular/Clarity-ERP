import path from "path";

export function getClientIp(request) {
  let ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    request.headers.get("remote-addr") ||
    request.ip ||
    "Unknown IP";
  if (ip === "::1") ip = "127.0.0.1";
  return ip;
}

export function isAdmin(session) {
  return session?.role === "ADMIN";
}

export function isDept(session, deptName) {
  return session?.sub_role_dept === deptName || session?.department === deptName;
}

export const SAFE_UPLOAD_EXTENSIONS = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".webp",
  ".pdf", ".txt", ".csv", ".xls", ".xlsx",
  ".doc", ".docx", ".zip", ".mp4", ".mov", ".webm", ".ogg",
]);

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export function validateUploadFile(file, allowedExts = SAFE_UPLOAD_EXTENSIONS) {
  if (!file || typeof file === "string") {
    return { ok: false, error: "No file provided." };
  }
  const ext = path.extname(file.name || "").toLowerCase();
  if (!ext || !allowedExts.has(ext)) {
    return { ok: false, error: "File type not allowed." };
  }
  if (typeof file.size === "number" && file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "File exceeds 25 MB size limit." };
  }
  return { ok: true, ext };
}

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
