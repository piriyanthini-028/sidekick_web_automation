/**
 * Branch Admin credentials — thin wrapper over the central role registry (auth/roles.ts)
 * kept so the existing Branch Admin specs can import these names unchanged.
 */
import { roleByKey, roleCreds } from './roles';

const branchAdmin = roleByKey('branch-admin')!;

export const BRANCH_ADMIN_STATE = branchAdmin.statePath;

export function branchAdminCreds(): { username: string; password: string } | null {
  return roleCreds(branchAdmin);
}

export function hasBranchAdminCreds(): boolean {
  return branchAdminCreds() !== null;
}
