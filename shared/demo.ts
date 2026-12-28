/** The shared, read-only account behind "Lihat demo". The address can never receive email. */
export const DEMO_EMAIL = "demo@wedding-planner.invalid";

export const isDemoUser = (user: { email: string } | null | undefined) => user?.email === DEMO_EMAIL;
