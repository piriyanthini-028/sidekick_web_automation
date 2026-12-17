import { defineLoginTests } from '../shared/login.tests';

/**
 * Organization Owner login / logout (shared login tests). Skips until
 * SIDEKICK_ORG_OWNER_USERNAME / SIDEKICK_ORG_OWNER_PASSWORD are set in .env.
 * Add the role's feature specs as sibling files under tests/org-owner/.
 */
defineLoginTests('org-owner');
