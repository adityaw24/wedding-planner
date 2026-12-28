/**
 * The address reported to analytics. Links such as /gabung/<token> work like a password,
 * and ?token= or ?next= can hold one, so tokens, ids and everything after the path are left out.
 */
export function publicUrl(url: string) {
  const { origin, pathname } = new URL(url);
  return origin + pathname
    .replace(/^\/(gabung|rundown)\/[^/]+/, "/$1/[token]")
    .replace(/^\/w\/[^/]+/, "/w/[id]");
}
