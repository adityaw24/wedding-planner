export default defineEventHandler(async (event) => {
  const user = await getUser(event);
  return { user: user && { id: user.id, name: user.name, email: user.email } };
});
