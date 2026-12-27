type Me = { id: string; name: string; email: string };

export const useMe = () => useState<Me | null>("me", () => null);
