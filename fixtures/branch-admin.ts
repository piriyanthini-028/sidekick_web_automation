import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
// Reused Sitrek-Admin page objects whose routes are confirmed and shared with Branch Admin.
import { CustomerAdminPage } from '../pages/CustomerAdminPage';
import { UsersPage } from '../pages/UsersPage';
import { RolesPage } from '../pages/RolesPage';
import { PermissionsPage } from '../pages/PermissionsPage';
// Branch-Admin-specific page objects.
import { BranchAdminNav } from '../pages/branch-admin/BranchAdminNav';
import { BranchDashboardPage } from '../pages/branch-admin/BranchDashboardPage';
import { BranchEmployeesPage } from '../pages/branch-admin/BranchEmployeesPage';
import { CustomerSitesPage } from '../pages/branch-admin/CustomerSitesPage';
import { SiteQrPage } from '../pages/branch-admin/SiteQrPage';
import { LocationTransferPage } from '../pages/branch-admin/LocationTransferPage';
import { PhonePoolPage } from '../pages/branch-admin/PhonePoolPage';
import { BranchReleasePage } from '../pages/branch-admin/BranchReleasePage';
import { BranchVisitsPage } from '../pages/branch-admin/BranchVisitsPage';
import { IncidentsPage } from '../pages/branch-admin/IncidentsPage';
import { BaReportsPage } from '../pages/branch-admin/BaReportsPage';
import { ProfilePage } from '../pages/branch-admin/ProfilePage';
import { SupportPage } from '../pages/branch-admin/SupportPage';

/**
 * Fixture for the Branch Admin suite. Injects every Branch-Admin page object plus
 * the confirmed-route screens reused from the Sitrek-Admin suite (Clients, Users,
 * Roles, Permissions). Authenticated specs using this fixture run in the
 * `branch-admin` project (branch-admin stored session); the AUTH-* login specs
 * live under tests/auth/ and run in the no-session project instead.
 */
type BaPages = {
  loginPage: LoginPage;
  nav: BranchAdminNav;
  branchDashboard: BranchDashboardPage;
  clients: CustomerAdminPage;
  employees: BranchEmployeesPage;
  sites: CustomerSitesPage;
  siteQr: SiteQrPage;
  locationTransfer: LocationTransferPage;
  phonePool: PhonePoolPage;
  branchRelease: BranchReleasePage;
  branchVisits: BranchVisitsPage;
  incidents: IncidentsPage;
  reports: BaReportsPage;
  users: UsersPage;
  roles: RolesPage;
  permissionsPage: PermissionsPage;
  profile: ProfilePage;
  support: SupportPage;
};

export const test = base.extend<BaPages>({
  loginPage: async ({ page }, use) => { await use(new LoginPage(page)); },
  nav: async ({ page }, use) => { await use(new BranchAdminNav(page)); },
  branchDashboard: async ({ page }, use) => { await use(new BranchDashboardPage(page)); },
  clients: async ({ page }, use) => { await use(new CustomerAdminPage(page)); },
  employees: async ({ page }, use) => { await use(new BranchEmployeesPage(page)); },
  sites: async ({ page }, use) => { await use(new CustomerSitesPage(page)); },
  siteQr: async ({ page }, use) => { await use(new SiteQrPage(page)); },
  locationTransfer: async ({ page }, use) => { await use(new LocationTransferPage(page)); },
  phonePool: async ({ page }, use) => { await use(new PhonePoolPage(page)); },
  branchRelease: async ({ page }, use) => { await use(new BranchReleasePage(page)); },
  branchVisits: async ({ page }, use) => { await use(new BranchVisitsPage(page)); },
  incidents: async ({ page }, use) => { await use(new IncidentsPage(page)); },
  reports: async ({ page }, use) => { await use(new BaReportsPage(page)); },
  users: async ({ page }, use) => { await use(new UsersPage(page)); },
  roles: async ({ page }, use) => { await use(new RolesPage(page)); },
  permissionsPage: async ({ page }, use) => { await use(new PermissionsPage(page)); },
  profile: async ({ page }, use) => { await use(new ProfilePage(page)); },
  support: async ({ page }, use) => { await use(new SupportPage(page)); },
});

export { expect };
