/**
 * Repository link shown in the top bar of the public demo. Unset by default, so
 * copies of the template never point at someone else's repository.
 */
export const DEMO_REPO_URL: string | null = process.env.NEXT_PUBLIC_DEMO_REPO_URL || null;
