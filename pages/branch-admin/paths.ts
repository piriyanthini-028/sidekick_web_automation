/**
 * Centralised route table for the Branch Admin area.
 *
 * All routes below were CONFIRMED against the live staging app by reading the
 * Branch-Admin sidebar links (label -> href). They remain overridable from `.env`
 * (BA_* vars) so a future route change is still a one-line, no-code-deploy fix.
 */
const env = (key: string, fallback: string): string => process.env[key] ?? fallback;

export const BA_PATHS = {
  dashboard: env('SIDEKICK_DASHBOARD_PATH', '/dashboards/analytics/'),
  clients: env('BA_CLIENTS_PATH', '/apps/client/list/'),
  users: env('BA_USERS_PATH', '/apps/user/list/'),
  roles: env('BA_ROLES_PATH', '/apps/roles/'),
  permissions: env('BA_PERMISSIONS_PATH', '/apps/permissions/'),

  // Branch-Admin-only modules — confirmed from the live sidebar.
  employees: env('BA_EMPLOYEES_PATH', '/apps/security/employees/'),
  sites: env('BA_SITES_PATH', '/apps/security/sites/'),
  siteQr: env('BA_SITE_QR_PATH', '/apps/security/qr/'),
  locationTransfer: env('BA_LOCATION_TRANSFER_PATH', '/apps/security/location-transfer/'),
  phonePool: env('BA_PHONE_POOL_PATH', '/apps/security/phone-pool/'),
  branchRelease: env('BA_BRANCH_RELEASE_PATH', '/apps/security/branch-release/'),
  branchVisits: env('BA_BRANCH_VISITS_PATH', '/apps/security/reports/'),
  incidentsOngoing: env('BA_INCIDENTS_ONGOING_PATH', '/apps/incident/list/'),
  incidentsHistory: env('BA_INCIDENTS_HISTORY_PATH', '/apps/incident/history/'),
  reports: env('BA_REPORTS_PATH', '/apps/reports/'),
  profile: env('BA_PROFILE_PATH', '/apps/user/profile/'),
  supportReport: env('BA_SUPPORT_REPORT_PATH', '/apps/support/report/'),
  supportEmergency: env('BA_SUPPORT_EMERGENCY_PATH', '/apps/support/emergency/'),
} as const;

export type BaPathKey = keyof typeof BA_PATHS;
