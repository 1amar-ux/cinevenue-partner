/**
 * CineVenue Partner — Shared Business Categories
 */

export const PARTNER_CATEGORIES = {
  THEATRE_PARTNER: 'THEATRE_PARTNER',
  EVENT_ORGANIZER: 'EVENT_ORGANIZER',
  PRODUCTION_HOUSE: 'PRODUCTION_HOUSE',
  ENTERTAINMENT_PARTNER: 'ENTERTAINMENT_PARTNER',
  EVENT_MANAGEMENT: 'EVENT_MANAGEMENT'
} as const;

export type PartnerCategory = typeof PARTNER_CATEGORIES[keyof typeof PARTNER_CATEGORIES];

export const CATEGORY_LABELS: Record<PartnerCategory, string> = {
  THEATRE_PARTNER: 'Cinema & Multiplex Partner',
  EVENT_ORGANIZER: 'Live Events & Concerts Organizer',
  PRODUCTION_HOUSE: 'Film & Media Production House',
  ENTERTAINMENT_PARTNER: 'Theme Parks & Attractions',
  EVENT_MANAGEMENT: 'Event Infrastructure & Management'
};
