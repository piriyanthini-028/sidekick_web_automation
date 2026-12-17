import { defineLoginTests } from '../shared/login.tests';

/** Sitrek Admin login / logout (shared login tests) — ADM_001, ADM_002, SM_01..SM_09. */
defineLoginTests('sitrek-admin', {
  pageLoads: 'SM_01',
  valid: 'ADM_001 / SM_02',
  enterKey: 'SM_03',
  wrongPassword: 'SM_04',
  wrongEmail: 'SM_05',
  blank: 'SM_06',
  usernameEmpty: 'SM_07',
  passwordEmpty: 'SM_08',
  bothWrong: 'ADM_002',
  logout: 'ADM_001(logout) / SM_09',
});
