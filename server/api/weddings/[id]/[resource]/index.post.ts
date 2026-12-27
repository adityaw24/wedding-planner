export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "editor");
  const resource = requireResource(event);
  const values = await parseBody(event, resource.schema);
  await checkReferences(resource, weddingId, values);
  const rows = await useDb().insert(resource.table).values({ ...values, weddingId }).returning();
  setResponseStatus(event, 201);
  return (rows as unknown[])[0];
});
