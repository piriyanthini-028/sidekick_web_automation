/**
 * Central role registry for the multi-role E2E suite.
 *
 * Each role is self-contained: its specs live in tests/<key>/, its login/logout
 * spec is tests/<key>/<key>.login.spec.ts (runs with NO session), and its saved
 * session is auth/<key>-state.json. Adding a 5th role = add one entry here, create
 * tests/<key>/, and set its credentials in .env. The config and global setup both
 * read this array, so projects and auth are generated automatically.
 *
 * Credentials come ONLY from env (.env / CI secrets) — never hard-coded.
 */
export type RoleDef = {
  /** Folder + project key, kebab-case, e.g. 'branch-admin'. */
  key: string;
  /** Human label, e.g. 'Branch Admin'. */
  label: string;
  /** Primary env var names for this role's account. */
  userEnv: string;
  passEnv: string;
  /** Optional fallback account (used when the primary vars are unset). */
  fallbackUserEnv?: string;
  fallbackPassEnv?: string;
  /** Where the authenticated session is saved / loaded. */
  statePath: string;
  /** If true, the run fails fast when this role's credentials are missing. */
  required?: boolean;
  /** If true, this role also gets a mobile project for @responsive specs. */
  mobile?: boolean;
};

export const ROLES: RoleDef[] = [
  {
    key: 'sitrek-admin',
    label: 'Sitrek Admin',
    userEnv: 'SIDEKICK_USERNAME',
    passEnv: 'SIDEKICK_PASSWORD',
    statePath: 'auth/sitrek-admin-state.json',
    required: true,
    mobile: true,
  },
  {
    key: 'branch-admin',
    label: 'Branch Admin',
    userEnv: 'SIDEKICK_BRANCH_ADMIN_USERNAME',
    passEnv: 'SIDEKICK_BRANCH_ADMIN_PASSWORD',
    fallbackUserEnv: 'SIDEKICK_LIMITED_USERNAME',
    fallbackPassEnv: 'SIDEKICK_LIMITED_PASSWORD',
    statePath: 'auth/branch-admin-state.json',
  },
  {
    key: 'org-owner',
    label: 'Organization Owner',
    userEnv: 'SIDEKICK_ORG_OWNER_USERNAME',
    passEnv: 'SIDEKICK_ORG_OWNER_PASSWORD',
    statePath: 'auth/org-owner-state.json',
  },
  {
    key: 'security-employee',
    label: 'Security Employee',
    userEnv: 'SIDEKICK_SECURITY_EMPLOYEE_USERNAME',
    passEnv: 'SIDEKICK_SECURITY_EMPLOYEE_PASSWORD',
    statePath: 'auth/security-employee-state.json',
  },
];

export function roleByKey(key: string): RoleDef | undefined {
  return ROLES.find((r) => r.key === key);
}

/** Resolve a role's credentials from env (primary, then fallback), or null. */
export function roleCreds(role: RoleDef): { username: string; password: string } | null {
  const username = process.env[role.userEnv] ?? (role.fallbackUserEnv ? process.env[role.fallbackUserEnv] : undefined);
  const password = process.env[role.passEnv] ?? (role.fallbackPassEnv ? process.env[role.fallbackPassEnv] : undefined);
  if (username && password) return { username, password };
  return null;
}

/** Whether a role (by key) has usable credentials — used by specs to self-skip. */
export function hasRoleCreds(key: string): boolean {
  const role = roleByKey(key);
  return role ? roleCreds(role) !== null : false;
}
