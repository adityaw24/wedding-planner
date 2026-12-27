import { importGuestsSchema } from "../../../../shared/schemas";
import { guests } from "../../../db/schema";

export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "editor");
  const body = await parseBody(event, importGuestsSchema);
  await useDb().insert(guests).values(body.guests.map((g) => ({ ...g, weddingId })));
  return { imported: body.guests.length };
});
