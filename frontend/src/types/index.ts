export type PartnerCategory =
  | 'THEATRE_PARTNER'
  | 'EVENT_ORGANIZER'
  | 'EVENT_MANAGEMENT'
  | 'PRODUCTION_HOUSE'
  | 'ENTERTAINMENT_PARTNER';

export type ApprovalStatus =
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'MORE_INFO_REQUIRED'
  | 'APPROVED'
  | 'REJECTED'
  | 'SUSPENDED';

export type UserRole = 'OWNER' | 'MANAGER' | 'EMPLOYEE' | 'ADMIN';

export type Permission =
  | 'QR_SCANNING'
  | 'TICKET_VERIFICATION'
  | 'POS_BOOKING'
  | 'SHOW_TIMINGS'
  | 'VIEW_SCREENS'
  | 'CUSTOMER_ASSIST'
  | 'REVENUE_VIEW'
  | 'EMPLOYEE_ADMIN'
  | 'BANK_SETTINGS'
  | 'BUSINESS_SETTINGS';

export interface PartnerDocument {
  id: string;
  name: string;
  type: 'GST' | 'PAN' | 'BANK_CHEQUE' | 'TRADE_LICENSE' | 'IDENTITY_PROOF';
  fileUrl: string;
  uploadedAt: string;
  status: 'VERIFIED' | 'PENDING' | 'REJECTED';
}

export interface BankDetails {
  accountNumber: string;
  accountHolderName: string;
  ifscCode: string;
  bankName: string;
  branchName: string;
}

export interface PartnerBusiness {
  id: string;
  businessName: string;
  ownerName: string;
  category: PartnerCategory;
  status: ApprovalStatus;
  rejectionReason?: string;
  moreInfoRequiredText?: string;
  mobile: string;
  email: string;
  businessAddress: string;
  city: string;
  state: string;
  pinCode: string;
  gstNumber?: string;
  panNumber?: string;
  bankDetails: BankDetails;
  documents: PartnerDocument[];
  appliedAt: string;
  approvedAt?: string;
  activeLocationId?: string;
  resubmissionNotes?: string;
  theatresCount?: number;
  screensCount?: number;
  eventsCount?: number;
  grossRevenue?: number;
}

export interface SeatCategory {
  id: 'VIP' | 'PREMIUM' | 'EXECUTIVE' | 'CLASSIC';
  name: string;
  price: number;
  color: string;
}

export interface Seat {
  id: string;
  row: string;
  number: number;
  category: 'VIP' | 'PREMIUM' | 'EXECUTIVE' | 'CLASSIC';
  status: 'AVAILABLE' | 'BOOKED' | 'BLOCKED' | 'SELECTED';
  bookedBy?: string;
  ticketId?: string;
}

export interface Screen {
  id: string;
  locationId: string;
  name: string;
  format: 'IMAX 3D' | 'Dolby Atmos 4K' | 'VIP Lounge' | 'Standard 2D';
  rows: number;
  seatsPerRow: number;
  totalSeats: number;
  vipRows: number;
  premiumRows: number;
  executiveRows: number;
  classicRows: number;
  pricing: {
    VIP: number;
    PREMIUM: number;
    EXECUTIVE: number;
    CLASSIC: number;
  };
}

export interface TheatreLocation {
  id: string;
  partnerId: string;
  name: string;
  city: string;
  address: string;
  contactNumber: string;
  totalScreens: number;
  status: 'ACTIVE' | 'MAINTENANCE';
}

export interface CastMember {
  name: string;
  role?: string;
  image?: string;
  character?: string;
}

export interface CrewMember {
  name: string;
  role?: string;
  image?: string;
}

export interface Movie {
  id?: string | number;
  _id?: string | number;
  title: string;
  genre?: string;
  lang?: string;
  rating?: string | number;
  votes?: string | number;
  img?: string;
  langKey?: string;
  formats?: string[];
  actors?: string[];
  trailerUrl?: string;
  trailer?: string;
  releaseYear?: number | string;
  duration?: string;
  certificate?: string;
  certification?: string;
  additionalLanguages?: string[];
  distributor?: string;
  isActive?: boolean;
  description?: string;
  language?: string;
  releaseDate?: string;
  releaseTime?: string;
  bookingOpenAt?: string;
  bookingCloseAt?: string;
  releaseWindowEndAt?: string;
  releaseStatus?: string;
  advanceBookingEnabled?: boolean;
  videos?: any[];
  poster?: string;
  banner?: string;
  cast?: (string | CastMember)[];
  castMembers?: CastMember[];
  crewMembers?: CrewMember[];
  crew?: CrewMember[];
  director?: string;
  isSpotlight?: boolean;
  status?: string;
  reviews?: any[];
  offers?: any[];
}

export interface Show {
  id: string;
  locationId: string;
  screenId: string;
  screenName: string;
  movieId: string;
  movieTitle: string;
  moviePoster: string;
  date: string; // YYYY-MM-DD
  time: string; // e.g., "14:30"
  prices: {
    VIP: number;
    PREMIUM: number;
    EXECUTIVE: number;
    CLASSIC: number;
  };
  totalSeats: number;
  availableSeats: number;
}

export interface Booking {
  id: string;
  ticketCode?: string;
  showId?: string;
  movieTitle: string;
  screenName?: string;
  locationName?: string;
  theatreName?: string;
  showDate?: string;
  showTime?: string;
  timeSlot?: string;
  seats: string[];
  categoryName?: string;
  totalAmount?: number;
  totalPrice?: number;
  customerName?: string;
  userName?: string;
  userId?: string;
  customerPhone?: string;
  mobileNumber?: string;
  userPhone?: string;
  userEmail?: string;
  paymentMethod?: any;
  paymentStatus?: string;
  status?: any;
  date?: string;
  bookingDate?: string;
  bookedAt?: string;
  scannedAt?: string;
  scannedBy?: string;
  qrCodeData?: string;
  qrCode?: string;
  qrToken?: string;
}

export interface Employee {
  id: string;
  partnerId: string;
  name: string;
  phone: string;
  email: string;
  role: UserRole;
  designation: string;
  permissions: Permission[];
  status: 'INVITED' | 'ACTIVE' | 'SUSPENDED';
  assignedLocationIds: string[];
  invitedAt: string;
  acceptedAt?: string;
}

export interface EventTicketTier {
  id: string;
  name: string;
  price: number;
  capacity: number;
  sold: number;
}

export interface CineEvent {
  id: string;
  partnerId: string;
  title: string;
  category: string;
  poster: string;
  venue: string;
  city: string;
  date: string;
  time: string;
  ticketTiers: EventTicketTier[];
  totalSeats: number;
  soldSeats: number;
  revenue: number;
  status: 'DRAFT' | 'PUBLISHED' | 'COMPLETED' | 'CANCELLED';
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: string;
  action: string;
  details: string;
  ipAddress: string;
}

export interface Settlement {
  id: string;
  partnerId: string;
  period: string;
  grossEarnings: number;
  platformFee: number;
  gstDeduction: number;
  netPayout: number;
  status: 'PAID' | 'PROCESSING' | 'PENDING';
  payoutDate?: string;
  transactionRef?: string;
}


export interface Theatre {
  id: number | string;
  name: string;
  location: string;
  address?: string;
  city?: string;
  district?: string;
  state?: string;
  pincode?: string;
  features?: string[];
  price?: string;
  img?: string;
  image?: string;
  rating?: number | string;
  screens?: any[];
  facilities?: string[];
  bankRouting?: string;
  lastSettleDate?: string;
  customAllocPercent?: number;
  seatRows?: string[];
  seatsPerRow?: number;
  premiumRows?: string[];
  blockedSeats?: string[];
  seatPrices?: { [row: string]: number };
}

export interface MovieSchedule {
  id: string;
  movieTitle: string;
  theatreName: string;
  timeSlot: string;
  pricePerSeat: number;
  date: string;
  isDeployed?: boolean;
  isActive?: boolean;
  screenName?: string;
  interval?: number;
  bookingWindow?: string;
}

export type BankVerificationStatus =
  | 'Not Added'
  | 'Pending Verification'
  | 'Verified'
  | 'Rejected'
  | 'Suspended';

export interface TheatreBankAccount {
  id: string;
  theatreId: number | string;
  theatreName?: string;
  accountHolderName: string;
  bankName: string;
  encryptedAccountNumber?: string;
  maskedAccountNumber: string;
  ifscCode: string;
  accountType: 'Current' | 'Savings';
  branchName: string;
  branchAddress?: string;
  beneficiaryName: string;
  pan?: string;
  gstin?: string;
  upiId?: string;
  verificationStatus: BankVerificationStatus;
  isPrimary: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
  verificationNotes?: string;
  createdBy: string;
  createdAt: string;
  updatedBy?: string;
  updatedAt?: string;
  isActive: boolean;
}

export interface TheatreSettlementRecord {
  id: string;
  theatreId: number | string;
  theatreName: string;
  bankAccountId?: string;
  maskedAccountNumber?: string;
  ifscCode?: string;
  beneficiaryName?: string;
  bankName?: string;
  periodStart: string;
  periodEnd: string;
  grossSales: number;
  commission: number;
  taxes: number;
  netAmount: number;
  status: 'PENDING' | 'PROCESSING' | 'SETTLED' | 'FAILED' | 'ON_HOLD';
  utr?: string;
  settlementDate: string;
  initiatedBy?: string;
  idempotencyKey?: string;
}

export interface EventOrganizer {
  id: string;
  name: string;
  email: string;
  passwordHash?: string;
  contact?: string;
  bankRouting: string;
  commissionPercent: number;
  avatar: string;
}

export interface EventCategory {
  name: string;
  price: number;
  availableSeats: number;
}

export interface EventReview {
  id: string;
  userName: string;
  userEmail: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  venueName: string;
  venueAddress: string;
  city: string;
  latitude?: number;
  longitude?: number;
  date: string;
  time: string;
  image: string;
  categories: EventCategory[];
  reviews?: EventReview[];
  featured?: boolean;
  organizerId: string;
  isPaid?: boolean;
}

export interface EventRegistration {
  id: string;
  eventId: string;
  eventTitle: string;
  venueName: string;
  city?: string;
  date: string;
  time: string;
  eventDate?: string;
  eventTime?: string;
  userName: string;
  userEmail: string;
  mobileNumber?: string;
  categoryName: string;
  ticketPrice: number;
  quantity: number;
  totalPrice: number;
  status: 'Pending' | 'Confirmed' | 'Cancelled';
  paymentMethod?: string;
  bookingDate: string;
  organizerApproved?: boolean;
  superadminApproved?: boolean;
}

export type NotificationType =
  | 'BOOKING'
  | 'CANCELLATION'
  | 'SETTLEMENT'
  | 'SHOW_CHANGE'
  | 'EVENT_UPDATE'
  | 'ADMIN_REQUEST'
  | 'STATUS_CHANGE'
  | 'ANNOUNCEMENT';

export interface PartnerNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  actionUrl?: string;
  targetRole?: string;
}

export type TicketCategory =
  | 'PAYMENTS_SETTLEMENTS'
  | 'TECHNICAL_SUPPORT'
  | 'BOOKING_DISCREPANCY'
  | 'DOCUMENT_VERIFICATION'
  | 'FEATURE_REQUEST'
  | 'OTHER';

export type TicketPriority = 'URGENT' | 'HIGH' | 'NORMAL';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export interface TicketMessage {
  id: string;
  senderName: string;
  senderRole: 'PARTNER' | 'SUPPORT_ADMIN';
  message: string;
  timestamp: string;
}

export interface SupportTicket {
  id: string;
  partnerId: string;
  partnerName: string;
  category: TicketCategory;
  priority: TicketPriority;
  subject: string;
  description: string;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  messages: TicketMessage[];
}

export type PromotionType = 'PERCENT_DISCOUNT' | 'FLAT_DISCOUNT' | 'BUY_ONE_GET_ONE' | 'EARLY_BIRD';
export type PromotionStatus = 'PENDING_APPROVAL' | 'ACTIVE' | 'REJECTED' | 'EXPIRED';

export interface PromotionCampaign {
  id: string;
  partnerId: string;
  partnerName: string;
  campaignName: string;
  code: string;
  type: PromotionType;
  discountValue: number;
  minPurchaseAmount?: number;
  maxDiscountCap?: number;
  startDate: string;
  endDate: string;
  maxUsageLimit: number;
  currentRedemptions: number;
  revenueGenerated: number;
  status: PromotionStatus;
  adminNotes?: string;
  createdAt: string;
}


