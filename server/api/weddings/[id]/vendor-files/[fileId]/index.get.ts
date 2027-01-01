import { opensInBrowser } from "../../../../../../shared/files";

export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "viewer");
  const file = await requireVendorFile(event, weddingId);
  if (!file.uploaded) throw notFound();
  setHeader(event, "cache-control", "no-store");
  return sendRedirect(event, await downloadLink(fileKey(file), file.name, file.type, opensInBrowser(file.type)));
});
