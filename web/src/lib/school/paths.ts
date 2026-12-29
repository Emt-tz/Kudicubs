/** School portal pages that need no session. Shared by the proxy and the tests. */
export const PUBLIC_SCHOOL_PATHS = ["/school/signin", "/school/no-access", "/school/signed-out"] as const;

export type SchoolRole = "admin" | "teacher";
