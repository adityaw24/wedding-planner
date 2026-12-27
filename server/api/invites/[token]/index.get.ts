import { eq } from "drizzle-orm";
import { invites, weddings } from "../../../db/schema";

export default defineEventHandler(async (event) => {
  const [invite] = await useDb()
    .select({ title: weddings.title, role: invites.role })
    .from(invites)
    .innerJoin(weddings, eq(weddings.id, invites.weddingId))
    .where(validInvite(getRouterParam(event, "token") ?? ""));
  if (!invite) throw invalidInvite();
  return invite;
});
