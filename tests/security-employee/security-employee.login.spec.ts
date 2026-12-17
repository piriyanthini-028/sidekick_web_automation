import { defineLoginTests } from '../shared/login.tests';

/**
 * Security Employee login / logout (shared login tests). Skips until
 * SIDEKICK_SECURITY_EMPLOYEE_USERNAME / SIDEKICK_SECURITY_EMPLOYEE_PASSWORD are set in .env.
 * Add the role's feature specs as sibling files under tests/security-employee/.
 */
defineLoginTests('security-employee');
