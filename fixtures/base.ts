import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import { SidebarNav } from '../pages/SidebarNav';
import { CustomerAdminPage } from '../pages/CustomerAdminPage';
import { BranchesPage } from '../pages/BranchesPage';
import { BranchAdminsPage } from '../pages/BranchAdminsPage';
import { InvoicesPage } from '../pages/InvoicesPage';
import { UsersPage } from '../pages/UsersPage';
import { RolesPage } from '../pages/RolesPage';
import { PermissionsPage } from '../pages/PermissionsPage';
import { SecurityBranchesPage } from '../pages/SecurityBranchesPage';
import { SecuritySettingsPage } from '../pages/SecuritySettingsPage';
import { EventsPage } from '../pages/EventsPage';
import { EventParticipantsPage } from '../pages/EventParticipantsPage';
import { EventCheckInPage } from '../pages/EventCheckInPage';

/**
 * Central fixture that injects every page object, so specs stay declarative:
 *   test('...', async ({ dashboard }) => { ... })
 */
type Pages = {
  loginPage: LoginPage;
  dashboard: DashboardPage;
  sidebar: SidebarNav;
  customerAdmin: CustomerAdminPage;
  branches: BranchesPage;
  branchAdmins: BranchAdminsPage;
  invoices: InvoicesPage;
  users: UsersPage;
  roles: RolesPage;
  permissionsPage: PermissionsPage;
  securityBranches: SecurityBranchesPage;
  securitySettings: SecuritySettingsPage;
  events: EventsPage;
  participants: EventParticipantsPage;
  checkIn: EventCheckInPage;
};

export const test = base.extend<Pages>({
  loginPage: async ({ page }, use) => { await use(new LoginPage(page)); },
  dashboard: async ({ page }, use) => { await use(new DashboardPage(page)); },
  sidebar: async ({ page }, use) => { await use(new SidebarNav(page)); },
  customerAdmin: async ({ page }, use) => { await use(new CustomerAdminPage(page)); },
  branches: async ({ page }, use) => { await use(new BranchesPage(page)); },
  branchAdmins: async ({ page }, use) => { await use(new BranchAdminsPage(page)); },
  invoices: async ({ page }, use) => { await use(new InvoicesPage(page)); },
  users: async ({ page }, use) => { await use(new UsersPage(page)); },
  roles: async ({ page }, use) => { await use(new RolesPage(page)); },
  permissionsPage: async ({ page }, use) => { await use(new PermissionsPage(page)); },
  securityBranches: async ({ page }, use) => { await use(new SecurityBranchesPage(page)); },
  securitySettings: async ({ page }, use) => { await use(new SecuritySettingsPage(page)); },
  events: async ({ page }, use) => { await use(new EventsPage(page)); },
  participants: async ({ page }, use) => { await use(new EventParticipantsPage(page)); },
  checkIn: async ({ page }, use) => { await use(new EventCheckInPage(page)); },
});

export { expect };
