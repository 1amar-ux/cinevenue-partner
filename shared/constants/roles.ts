/**
 * CineVenue Partner — Shared Roles & Access Constants
 */

export const PARTNER_ROLES = {
  // Theatre Roles
  THEATRE_OWNER: 'THEATRE_OWNER',
  THEATRE_ADMIN: 'THEATRE_ADMIN',
  GENERAL_MANAGER: 'GENERAL_MANAGER',
  THEATRE_MANAGER: 'THEATRE_MANAGER',
  FLOOR_MANAGER: 'FLOOR_MANAGER',
  CASHIER: 'CASHIER',
  TICKET_CHECKER: 'TICKET_CHECKER',
  CHECKER: 'CHECKER',

  // Administrative
  ADMIN: 'ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',

  // Auxiliary Employee
  EMPLOYEE: 'EMPLOYEE'
} as const;

export type PartnerRole = typeof PARTNER_ROLES[keyof typeof PARTNER_ROLES];

export const THEATRE_OWNER_PORTAL_ROLES = ['OWNER', 'MANAGER', 'FLOOR', 'CASHIER', 'CHECKER'] as const;
export const OPERATIONS_CENTRE_ROLES = ['OWNER', 'MANAGER', 'FLOOR', 'CASHIER', 'CHECKER'] as const;
