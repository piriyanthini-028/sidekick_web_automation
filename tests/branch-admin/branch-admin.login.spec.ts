import { defineLoginTests } from '../shared/login.tests';

/** Branch Admin login / logout (shared login tests) — AUTH-01..05. */
defineLoginTests('branch-admin', {
  valid: 'AUTH-01',
  wrongPassword: 'AUTH-02',
  protectedRedirect: 'AUTH-03',
  forgotPassword: 'AUTH-04',
  logout: 'AUTH-05',
});
