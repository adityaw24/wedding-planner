import { buildChecklist } from "../../../shared/checklist";
import { today } from "../../../shared/dates";
import { createWeddingSchema } from "../../../shared/schemas";
import { members, tasks, weddings } from "../../db/schema";

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const { useTemplate, ...values } = await parseBody(event, createWeddingSchema);
  const id = await useDb().transaction(async (tx) => {
    const [wedding] = await tx.insert(weddings).values(values).returning({ id: weddings.id });
    const weddingId = wedding!.id;
    await tx.insert(members).values({ weddingId, userId: user.id, role: "owner" });
    if (useTemplate) {
      await tx.insert(tasks).values(buildChecklist(values.weddingDate, today()).map((t) => ({ ...t, weddingId })));
    }
    return weddingId;
  });
  setResponseStatus(event, 201);
  return { id };
});
