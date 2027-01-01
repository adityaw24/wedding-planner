/** What may be attached to a vendor. The type follows from the name, since browsers do not know every type. */
const TYPES: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

const MB = 1024 * 1024;
export const MAX_FILE_SIZE = 10 * MB;
export const MAX_WEDDING_FILES_SIZE = 100 * MB;
export const MAX_WEDDING_FILES = 100;
export const FILE_ACCEPT = Object.keys(TYPES).map((extension) => `.${extension}`).join(",");

export const fileType = (name: string) => {
  const extension = /\.([a-z]+)$/i.exec(name)?.[1]?.toLowerCase() ?? "";
  return Object.hasOwn(TYPES, extension) ? TYPES[extension]! : null;
};

/** PDFs and pictures open in the browser; the rest is downloaded. */
export const opensInBrowser = (type: string) => type === "application/pdf" || (type.startsWith("image/") && type !== "image/heic");

/** Why a file cannot be uploaded, or null when it can. */
export function fileProblem({ name, size }: { name: string; size: number }) {
  if (!fileType(name)) return "Jenis file tidak didukung. Pakai PDF, foto, Word, atau Excel.";
  if (size < 1) return "File kosong.";
  if (size > MAX_FILE_SIZE) return "File terlalu besar. Maksimal 10 MB.";
  return null;
}

export const formatFileSize = (bytes: number) => bytes < MB / 10
  ? `${Math.max(1, Math.round(bytes / 1024))} KB`
  : `${(bytes / MB).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB`;
