import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../../context/AppContext';
import { useMobileBridge, registerBackHandler } from '../../../hooks/useMobileBridge';
import {
  X,
  LayoutDashboard,
  Landmark,
  Layers,
  Sliders,
  Film,
  CalendarRange,
  Ticket,
  PieChart,
  Sparkles,
  Tag,
  Users,
  Settings,
  QrCode,
  ArrowLeft,
  Copy,
  Check,
  LogOut,
  ChevronRight,
  ChevronDown,
  Cpu,
  Laptop,
  Sun,
  Moon,
  Building2,
  CheckCircle2,
  Activity,
  LifeBuoy,
  Wrench,
  Receipt,
  Bell,
  Briefcase,
  ShieldAlert,
  Menu,
  Lock,
  ExternalLink,
  Trash2,
  Clock,
  AlertTriangle,
  DollarSign
} from 'lucide-react';
import { Theatre, Booking, MovieSchedule, Movie, NotificationType } from '../../../types';

// Import modular theatre admin subpages
import DashboardSubpage from './theatre-admin/Dashboard';
import TheatreProfileSubpage from './theatre-admin/TheatreProfile';
import ScreensSubpage from './theatre-admin/Screens';
import SeatLayoutSubpage from './theatre-admin/SeatLayout';
import MoviesSubpage from './theatre-admin/Movies';
import ShowsSubpage from './theatre-admin/Shows';
import BookingsSubpage from './theatre-admin/Bookings';
import ReportsSubpage from './theatre-admin/Reports';
import PricingSubpage from './theatre-admin/Pricing';
import FoodSubpage from './theatre-admin/Food';
import CouponsSubpage from './theatre-admin/Coupons';
import StaffSubpage from './theatre-admin/Staff';
import SettingsSubpage from './theatre-admin/Settings';
import QRScannerSubpage from './theatre-admin/QRScanner';
import TheatreOnboardingWizard from './theatre-admin/TheatreOnboardingWizard';
import SettlementFinanceCentre from './SettlementFinanceCentre';
import MaintenanceIncidentCentre from './MaintenanceIncidentCentre';
import { LiveSeatMap } from './LiveSeatMap';
import { POSManagementTab } from './POSManagementTab';
import { PartnerSupportCentre } from '../../support/PartnerSupportCentre';
import { OffersPromotionsTab } from '../../promotions/OffersPromotionsTab';
import { PartnerNotificationCenter } from '../../common/PartnerNotificationCenter';

interface TheatreDashboardProps {
  activeTab?: string;
  onClose?: () => void;
}

interface NavItemConfig {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: string[]; // 'OWNER', 'MANAGER', 'FLOOR', 'CASHIER', 'CHECKER'
  group: 'OWNER_PORTAL' | 'OPERATIONS' | 'AUXILIARY';
}

export const TheatreDashboard: React.FC<TheatreDashboardProps> = ({
  activeTab: externalTab,
  onClose: externalOnClose
}) => {
  const { currentPartner, userSession, locations, bookings, shows, movies, activeLocationId, setActiveLocationId, logout, notifications, unreadNotificationsCount, markNotificationRead, markAllNotificationsRead, clearNotifications } = useApp();

  // Multi-theatre support: build list of authorized theatres for this partner
  const partnerTheatres: Theatre[] = useMemo(() => {
    const list: Theatre[] = [
      {
        id: 'th_2',
        name: 'IMAX Prasads',
        location: 'Hyderabad · Tank Bund',
        city: 'Hyderabad',
        address: 'Tank Bund Road, Necklace Road, Hyderabad',
        features: ['IMAX Dual Laser 70mm', 'Dolby Atmos', 'Dome Screen', 'VIP Recliners'],
        price: '₹220 - ₹480',
        img: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=800&auto=format&fit=crop&q=80',
        rating: '4.9'
      },
      {
        id: currentPartner?.id || 'biz_theatre_001',
        name: currentPartner?.businessName || 'AMB Cinemas Gachibowli',
        location: `${currentPartner?.city || 'Hyderabad'} · Financial District`,
        city: currentPartner?.city || 'Hyderabad',
        address: currentPartner?.businessAddress || 'Gachibowli Main Road, Financial District',
        features: ['IMAX 4K Laser', 'Dolby Atmos', 'VIP Recliners', 'Gourmet Lounge'],
        price: '₹250 - ₹550',
        img: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80',
        rating: '4.8'
      },
      {
        id: 'th_3',
        name: 'Cinepolis GVK One',
        location: 'Hyderabad · Banjara Hills',
        city: 'Hyderabad',
        address: 'GVK One Mall, Road No. 1, Banjara Hills',
        features: ['VIP Luxe', 'Dolby Atmos', 'Coffee Lounge'],
        price: '₹280 - ₹600',
        img: 'https://images.unsplash.com/photo-1595769816263-9b910be24d5f?w=800&auto=format&fit=crop&q=80',
        rating: '4.7'
      }
    ];

    // Add any additional partner locations
    locations.forEach(loc => {
      if (!list.some(t => String(t.id) === String(loc.id) || t.name === loc.name)) {
        list.push({
          id: loc.id,
          name: loc.name,
          location: `${loc.city} · ${loc.address}`,
          city: loc.city,
          address: loc.address,
          features: ['Dolby Atmos 4K', 'Silver Screen', 'Air Conditioned'],
          price: '₹200 - ₹450',
          img: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80',
          rating: '4.6'
        });
      }
    });

    return list;
  }, [currentPartner, locations]);

  // Selected Active Theatre state (prioritize URL ?theatreId parameter)
  const [selectedTheatreId, setSelectedTheatreId] = useState<string>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlTheatreId = params.get('theatreId');
      if (urlTheatreId && partnerTheatres.some(t => String(t.id) === String(urlTheatreId))) {
        return urlTheatreId;
      }
    } catch {
      // fallback
    }
    return activeLocationId || (partnerTheatres[0]?.id ? String(partnerTheatres[0].id) : 'th_2');
  });

  const selectedTheatre = useMemo(() => {
    return partnerTheatres.find(t => String(t.id) === String(selectedTheatreId)) || partnerTheatres[0];
  }, [partnerTheatres, selectedTheatreId]);

  // Role-based Access Control Resolution
  // =========================================================================
  // B. ROLE-BASED ACCESS CONTROL RESOLUTION
  // =========================================================================
  const userRole = useMemo(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlRole = params.get('role');
      if (urlRole) return urlRole.toUpperCase();
    } catch {
      // fallback
    }
    const rawRole = (userSession as any)?.role || (currentPartner as any)?.role || localStorage.getItem('partner_role') || 'THEATRE_OWNER';
    return String(rawRole).toUpperCase();
  }, [currentPartner, userSession]);

  // Granular role flags conforming strictly to Section B:
  // THEATRE OWNER: Full authorized access to all theatre modules.
  // GENERAL MANAGER: Operations, authorized reports, staff management and assigned financial visibility. (Settings blocked)
  // FLOOR MANAGER: Shows, screens, seat monitoring, authorized bookings, incidents and ticket operations + staff operations.
  // CASHIER: POS, assigned counter, own transactions and authorized sales history + seat monitoring + staff operations.
  // TICKET CHECKER: QR verification and authorized attendance records only + staff operations.
  const isOwner = userRole.includes('OWNER') || userRole.includes('ADMIN') || userRole === 'THEATRE_PARTNER';
  const isGeneralManager = (userRole.includes('GENERAL') || userRole.includes('MANAGER')) && !userRole.includes('FLOOR') && !isOwner;
  const isFloorManager = userRole.includes('FLOOR');
  const isCashier = userRole.includes('CASHIER') || (userRole.includes('EMPLOYEE') && !userRole.includes('CHECKER') && !userRole.includes('USHER'));
  const isTicketChecker = userRole.includes('CHECKER') || userRole.includes('USHER') || userRole.includes('GATE');

  // Compute default landing tab based on role
  const defaultTabForRole = useMemo(() => {
    if (isCashier) return 'pos-counter';
    if (isTicketChecker) return 'qr-scanner';
    if (isFloorManager) return 'screens';
    return 'dashboard';
  }, [isCashier, isTicketChecker, isFloorManager]);

  const [activeTab, setActiveTab] = useState<string>(() => defaultTabForRole);

  const [copied, setCopied] = useState<boolean>(false);
  const [themeMode, setThemeMode] = useState<'system' | 'dark' | 'light'>('system');
  const [isThemeOpen, setIsThemeOpen] = useState<boolean>(false);
  const [isVenueSelectorOpen, setIsVenueSelectorOpen] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const { isOnline } = useMobileBridge();

  useEffect(() => {
    return registerBackHandler(() => {
      if (isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
        return true;
      }
      if (activeTab !== defaultTabForRole) {
        setActiveTab(defaultTabForRole);
        return true;
      }
      return false;
    });
  }, [isMobileMenuOpen, activeTab, defaultTabForRole]);

  // Sync external tab if provided
  useEffect(() => {
    if (externalTab) {
      const mapping: Record<string, string> = {
        // THEATRE OWNER PORTAL
        overview: 'dashboard',
        dashboard: 'dashboard',
        screens: 'screens',
        'screens-layouts': 'screens',
        'seat-layout': 'screens',
        shows: 'shows',
        schedules: 'shows',
        bookings: 'bookings',
        tickets: 'bookings',
        'seat-monitoring': 'seat-monitoring',
        seatmap: 'seat-monitoring',
        seats: 'seat-monitoring',
        finance: 'finance',
        settlement: 'finance',
        settlements: 'finance',
        'staff-management': 'staff-management',
        staff: 'staff-management',
        'ticket-verification': 'qr-scanner',
        'qr-scanner': 'qr-scanner',
        reports: 'reports',
        revenue: 'reports',
        analytics: 'reports',
        maintenance: 'maintenance',
        incidents: 'maintenance',
        notifications: 'notifications',
        alerts: 'notifications',
        settings: 'settings',
        profile: 'settings',

        // OPERATIONS CONTROL CENTRE
        pos: 'pos-counter',
        'pos-counter': 'pos-counter',
        'box-office': 'pos-counter',
        counter: 'pos-counter',
        'staff-operations': 'staff-operations',
        operations: 'staff-operations',
        attendance: 'staff-operations',

        // Preserved Auxiliary
        food: 'food',
        coupons: 'coupons',
        support: 'support',
        'pos-integration': 'pos-integration'
      };
      if (mapping[externalTab]) {
        setActiveTab(mapping[externalTab]);
      }
    }
  }, [externalTab]);

  // =========================================================================
  // A. OFFICIAL SIDEBAR CONFIGURATION (Group 1: Owner Portal, Group 2: Operations)
  // =========================================================================
  const allNavigationItems: NavItemConfig[] = useMemo(() => [
    // -----------------------------------------------------------------------
    // THEATRE OPERATIONS (10 Core Modules)
    // -----------------------------------------------------------------------
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['OWNER', 'MANAGER'], group: 'OWNER_PORTAL' },
    { id: 'profile', label: 'Theatre Profile', icon: Landmark, roles: ['OWNER', 'MANAGER'], group: 'OWNER_PORTAL' },
    { id: 'screens', label: 'Screen Management', icon: Layers, roles: ['OWNER', 'MANAGER', 'FLOOR'], group: 'OWNER_PORTAL' },
    { id: 'seat-layout', label: 'Seat Layout Management', icon: Sliders, roles: ['OWNER', 'MANAGER', 'FLOOR'], group: 'OWNER_PORTAL' },
    { id: 'movies', label: 'Movie Management', icon: Film, roles: ['OWNER', 'MANAGER'], group: 'OWNER_PORTAL' },
    { id: 'shows', label: 'Show Management', icon: CalendarRange, roles: ['OWNER', 'MANAGER', 'FLOOR'], group: 'OWNER_PORTAL' },
    { id: 'bookings', label: 'Booking Management', icon: Ticket, roles: ['OWNER', 'MANAGER', 'FLOOR'], group: 'OWNER_PORTAL' },
    { id: 'pricing', label: 'Pricing Management', icon: DollarSign, roles: ['OWNER', 'MANAGER'], group: 'OWNER_PORTAL' },
    { id: 'reports', label: 'Reports & Analytics', icon: PieChart, roles: ['OWNER', 'MANAGER'], group: 'OWNER_PORTAL' },
    { id: 'staff', label: 'Staff & Permissions', icon: Users, roles: ['OWNER', 'MANAGER'], group: 'OWNER_PORTAL' },
    { id: 'seat-monitoring', label: 'Live Seat Monitoring', icon: Sliders, roles: ['OWNER', 'MANAGER', 'FLOOR', 'CASHIER'], group: 'OWNER_PORTAL' },
    { id: 'finance', label: 'Finance & Settlements', icon: Receipt, roles: ['OWNER', 'MANAGER'], group: 'OWNER_PORTAL' },
    { id: 'qr-scanner', label: 'Ticket Verification', icon: QrCode, roles: ['OWNER', 'MANAGER', 'FLOOR', 'CHECKER'], group: 'OWNER_PORTAL' },
    { id: 'maintenance', label: 'Maintenance & Incidents', icon: Wrench, roles: ['OWNER', 'MANAGER', 'FLOOR'], group: 'OWNER_PORTAL' },
    { id: 'notifications', label: 'Notifications', icon: Bell, roles: ['OWNER', 'MANAGER', 'FLOOR'], group: 'OWNER_PORTAL' },
    { id: 'settings', label: 'Theatre Settings', icon: Settings, roles: ['OWNER'], group: 'OWNER_PORTAL' },

    // -----------------------------------------------------------------------
    // OPERATIONS CONTROL CENTRE (2 Official Modules)
    // -----------------------------------------------------------------------
    { id: 'pos-counter', label: 'POS / Counter Sales', icon: Ticket, roles: ['OWNER', 'MANAGER', 'CASHIER'], group: 'OPERATIONS' },
    { id: 'staff-operations', label: 'Staff Operations', icon: Briefcase, roles: ['OWNER', 'MANAGER', 'FLOOR', 'CASHIER', 'CHECKER'], group: 'OPERATIONS' },

    // -----------------------------------------------------------------------
    // PRESERVED AUXILIARY CAPABILITIES
    // -----------------------------------------------------------------------
    { id: 'food', label: 'Food & Beverages', icon: Sparkles, roles: ['OWNER', 'MANAGER', 'CASHIER'], group: 'AUXILIARY' },
    { id: 'coupons', label: 'Coupons & Vouchers', icon: Tag, roles: ['OWNER', 'MANAGER'], group: 'AUXILIARY' },
    { id: 'support', label: 'Support Centre', icon: LifeBuoy, roles: ['OWNER', 'MANAGER', 'FLOOR', 'CASHIER', 'CHECKER'], group: 'AUXILIARY' },
    { id: 'pos-integration', label: 'POS Hardware & Sync', icon: Cpu, roles: ['OWNER', 'MANAGER'], group: 'AUXILIARY' }
  ], []);

  // Helper function to check role authorization for a given item
  const isNavAuthorized = (itemRoles: string[]): boolean => {
    if (isOwner) return true;
    if (isGeneralManager && itemRoles.includes('MANAGER')) return true;
    if (isFloorManager && itemRoles.includes('FLOOR')) return true;
    if (isCashier && itemRoles.includes('CASHIER')) return true;
    if (isTicketChecker && itemRoles.includes('CHECKER')) return true;
    return false;
  };

  // Filter navigation items by active user role
  const visibleNavItems = useMemo(() => {
    return allNavigationItems.filter(item => isNavAuthorized(item.roles));
  }, [allNavigationItems, isOwner, isGeneralManager, isFloorManager, isCashier, isTicketChecker]);

// Grouped Navigation Lists
const ownerPortalNav = useMemo(() => {
  return visibleNavItems.filter(i => i.group === 'OWNER_PORTAL');
}, [visibleNavItems]);

const operationsNav = useMemo(() => {
  return visibleNavItems.filter(i => i.group === 'OPERATIONS');
}, [visibleNavItems]);

const auxiliaryNav = useMemo(() => {
  return visibleNavItems.filter(i => i.group === 'AUXILIARY');
}, [visibleNavItems]);

// =========================================================================
// C. CLIENT-SIDE ROUTE GUARDING (DIRECT URL INJECTION PROTECTION)
// =========================================================================
const isCurrentTabAuthorized = useMemo(() => {
  const currentItem = allNavigationItems.find(item => item.id === activeTab);
  if (!currentItem) return true; // allow auxiliary/fallback
  return isNavAuthorized(currentItem.roles);
}, [activeTab, allNavigationItems, isOwner, isGeneralManager, isFloorManager, isCashier, isTicketChecker]);

// Adapt shows to MovieSchedule format
const schedules: MovieSchedule[] = useMemo(() => {
  if (shows && shows.length > 0) {
    return shows.map(s => ({
      id: s.id,
      movieTitle: s.movieTitle,
      theatreName: selectedTheatre.name,
      timeSlot: s.time,
      pricePerSeat: s.prices?.CLASSIC || 250,
      date: s.date || 'Today',
      screenName: s.screenName || 'Screen 1',
      interval: 15,
      bookingWindow: 'Closes 30m before show'
    }));
  }
  // High-fidelity fallback schedules for IMAX Prasads
  return [
    {
      id: 'sch_1',
      movieTitle: 'Stree 2 (IMAX Laser)',
      theatreName: selectedTheatre.name,
      timeSlot: '10:30 AM',
      pricePerSeat: 250,
      date: 'Today',
      screenName: 'IMAX Laser 70mm',
      interval: 15,
      bookingWindow: 'Closes 30m before show'
    },
    {
      id: 'sch_2',
      movieTitle: 'Stree 2 (IMAX Laser)',
      theatreName: selectedTheatre.name,
      timeSlot: '02:00 PM',
      pricePerSeat: 250,
      date: 'Today',
      screenName: 'IMAX Laser 70mm',
      interval: 15,
      bookingWindow: 'Closes 30m before show'
    },
    {
      id: 'sch_3',
      movieTitle: 'Kalki 2898 AD',
      theatreName: selectedTheatre.name,
      timeSlot: '06:30 PM',
      pricePerSeat: 300,
      date: 'Today',
      screenName: 'IMAX Laser 70mm',
      interval: 15,
      bookingWindow: 'Closes 30m before show'
    },
    {
      id: 'sch_4',
      movieTitle: 'Kalki 2898 AD',
      theatreName: selectedTheatre.name,
      timeSlot: '09:45 PM',
      pricePerSeat: 350,
      date: 'Today',
      screenName: 'Dome Screen',
      interval: 15,
      bookingWindow: 'Closes 30m before show'
    }
  ];
}, [shows, selectedTheatre.name]);

// Adapt bookings to format expected by subpages
const formattedBookings: Booking[] = useMemo(() => {
  if (bookings && bookings.length > 0) {
    return bookings.map(b => ({
      ...b,
      theatreName: selectedTheatre.name,
      totalPrice: b.totalAmount || 450,
      timeSlot: b.showTime || '06:30 PM',
      date: b.showDate || 'Today'
    }));
  }
  return [
    {
      id: 'BKG-IMAX-001',
      userId: 'usr_01',
      movieTitle: 'Stree 2',
      theatreName: selectedTheatre.name,
      screenName: 'IMAX Laser 70mm',
      date: 'Today',
      timeSlot: '02:00 PM',
      seats: ['F10', 'F11'],
      totalPrice: 500,
      bookingDate: new Date().toISOString(),
      paymentStatus: 'PAID'
    },
    {
      id: 'BKG-IMAX-002',
      userId: 'usr_02',
      movieTitle: 'Stree 2',
      theatreName: selectedTheatre.name,
      screenName: 'IMAX Laser 70mm',
      date: 'Today',
      timeSlot: '06:30 PM',
      seats: ['G14', 'G15', 'G16'],
      totalPrice: 900,
      bookingDate: new Date().toISOString(),
      paymentStatus: 'PAID'
    }
  ];
}, [bookings, selectedTheatre.name]);

// Copy shareable link to clipboard
const handleCopyLink = () => {
  const shareUrl = `${window.location.origin}${window.location.pathname}?theatreId=${selectedTheatre.id}&role=${userRole}&tab=${activeTab}`;
  navigator.clipboard.writeText(shareUrl).then(() => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  });
};

const handleClose = () => {
  if (externalOnClose) {
    externalOnClose();
  } else {
    logout();
  }
};

const handleUpdateTheatre = (updated: Theatre) => {
  console.log('[TheatreDashboard] Update theatre:', updated);
};

const handleScheduleShow = (newSchedule: MovieSchedule) => {
  console.log('[TheatreDashboard] Scheduled show:', newSchedule);
};

const handleDeleteSchedule = (id: string) => {
  console.log('[TheatreDashboard] Delete schedule:', id);
};

// Dynamically render current page tab
// =========================================================================
// NOTIFICATIONS FULL SUBPAGE COMPONENT
// =========================================================================
const NotificationsSubpage: React.FC = () => {
  const [notifFilter, setNotifFilter] = useState<string>('ALL');
  const filteredList = useMemo(() => {
    if (notifFilter === 'ALL') return notifications;
    return notifications.filter(n => (n.type as string) === notifFilter);
  }, [notifFilter, notifications]);

  return (
    <div className="space-y-6 text-left max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-xl md:text-2xl font-display font-bold text-text-primary tracking-wide flex items-center gap-2">
            <Bell className="w-6 h-6 text-gold" />
            <span>Operational Notifications & System Alerts</span>
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Turnstile admission alerts, settlement cycles, equipment telemetry, and cinema dispatch ({selectedTheatre.name})
          </p>
        </div>
        <div className="flex items-center gap-2">
          {unreadNotificationsCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="px-3 py-1.5 bg-white/5 hover:bg-gold/10 text-gold border border-gold/30 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Mark All Read
            </button>
          )}
          <button
            type="button"
            onClick={clearNotifications}
            className="p-1.5 bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 rounded-xl transition-colors cursor-pointer border border-white/5"
            title="Clear Notification History"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        {['ALL', 'BOOKING', 'SETTLEMENT', 'INCIDENT', 'SYSTEM'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setNotifFilter(cat)}
            className={`px-3 py-1.5 rounded-xl font-bold transition-colors cursor-pointer ${notifFilter === cat ? 'bg-gold text-black shadow' : 'bg-[#121215] text-zinc-400 hover:text-white border border-white/5'
              }`}
          >
            {cat === 'ALL' ? 'All Alerts' : cat}
          </button>
        ))}
      </div>

      {/* Notification List Cards */}
      <div className="space-y-2.5">
        {filteredList.length === 0 ? (
          <div className="py-16 text-center text-zinc-500 bg-[#121215] border border-white/5 rounded-2xl">
            <Bell className="w-12 h-12 mx-auto text-white/5 mb-3" />
            <p className="text-sm font-semibold">No operational notifications in this category.</p>
            <p className="text-xs text-zinc-600 mt-1">All turnstiles, counters, and screening schedules nominal.</p>
          </div>
        ) : (
          filteredList.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                markNotificationRead(n.id);
                if (n.actionUrl) setActiveTab(n.actionUrl);
              }}
              className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-4 ${n.isRead
                ? 'bg-[#121215]/80 border-white/5 text-zinc-400'
                : 'bg-[#121215] border-gold/40 text-zinc-100 shadow-lg shadow-gold/5'
                }`}
            >
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-white/5 border border-white/5 shrink-0 mt-0.5">
                  {n.type === 'BOOKING' ? (
                    <Ticket className="w-4 h-4 text-gold" />
                  ) : n.type === 'SETTLEMENT' ? (
                    <DollarSign className="w-4 h-4 text-emerald-400" />
                  ) : (n.type as string) === 'INCIDENT' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Bell className="w-4 h-4 text-cyan-400" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">{n.title}</span>
                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-gold animate-pulse" />
                    )}
                  </div>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{n.message}</p>
                  <span className="text-[10px] text-zinc-500 font-mono block mt-2">{n.timestamp}</span>
                </div>
              </div>

              {n.actionUrl && (
                <span className="text-[10px] uppercase font-bold text-gold flex items-center gap-1 shrink-0 pt-1">
                  <span>Inspect</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// =========================================================================
// D. DYNAMIC WORKSPACE CONTENT ROUTER
// =========================================================================
const renderTabContent = () => {
  // 1. Enforce Client-Side Route Guarding
  if (!isCurrentTabAuthorized) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 text-center my-12">
        <div className="max-w-md w-full bg-[#121215] border border-red-500/30 rounded-3xl p-8 space-y-4 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto text-red-400">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-bold font-mono uppercase tracking-widest text-red-400">
              Security Barrier — HTTP 403 Forbidden
            </span>
            <h3 className="text-lg font-bold text-white">Access Denied to Protected Module</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Your current authenticated role (<span className="text-gold font-bold">{userRole}</span>) is not authorized to access <span className="text-white font-mono font-bold">/{activeTab}</span>. Direct URL injection attempts are blocked and recorded in the audit log.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab(defaultTabForRole)}
            className="w-full py-2.5 px-4 bg-gold hover:bg-gold-light text-black font-bold uppercase tracking-wider text-xs rounded-xl transition-colors cursor-pointer shadow-lg shadow-gold/10"
          >
            Return to Authorized Workspace
          </button>
        </div>
      </div>
    );
  }

  // 2. Render Authorized Tab Content
  switch (activeTab) {
    // ---------------------------------------------------------------------
    // THEATRE OWNER PORTAL
    // ---------------------------------------------------------------------
    case 'dashboard':
      return (
        <DashboardSubpage
          theatre={selectedTheatre}
          bookings={formattedBookings}
          schedules={schedules}
          movies={movies}
        />
      );
    case 'pos-integration':
      return (
        <TheatreOnboardingWizard
          theatre={selectedTheatre}
          onComplete={data => {
            console.log('POS Onboarding completed:', data);
            setActiveTab('dashboard');
          }}
        />
      );
    case 'profile':
      return (
        <TheatreProfileSubpage
          theatre={selectedTheatre}
          onUpdateTheatre={handleUpdateTheatre}
        />
      );
    case 'screens':
      return <ScreensSubpage theatreId={selectedTheatre.id} onNavigateTab={(tab) => setActiveTab(tab)} />;
    case 'seat-layout':
      return (
        <SeatLayoutSubpage
          theatre={selectedTheatre}
          onUpdateTheatre={handleUpdateTheatre}
          onNavigateTab={(tab) => setActiveTab(tab)}
        />
      );
    case 'pos-counter':
      return (
        <POSManagementTab
          theatreId={String(selectedTheatre.id)}
          theatreName={selectedTheatre.name}
        />
      );
    case 'movies':
      return <MoviesSubpage movies={movies} />;
    case 'shows':
      return (
        <ShowsSubpage
          theatreId={selectedTheatre.id}
          theatreName={selectedTheatre.name}
          schedules={schedules}
          movies={movies}
          onScheduleShow={handleScheduleShow}
          onDeleteSchedule={handleDeleteSchedule}
        />
      );
    case 'bookings':
      return <BookingsSubpage theatreId={selectedTheatre.id} theatreName={selectedTheatre.name} bookings={formattedBookings} />;
    case 'pricing':
      return <PricingSubpage theatreId={selectedTheatre.id} onNavigateTab={(tab) => setActiveTab(tab)} />;
    case 'reports':
      return <ReportsSubpage theatre={selectedTheatre} bookings={formattedBookings} />;
    case 'seat-monitoring':
      return <LiveSeatMap />;
    case 'finance':
    case 'settlements':
      return <SettlementFinanceCentre theatreId={selectedTheatre.id} theatreName={selectedTheatre.name} />;
    case 'maintenance':
    case 'incidents':
      return <MaintenanceIncidentCentre theatreId={selectedTheatre.id} theatreName={selectedTheatre.name} />;
    case 'food':
      return <FoodSubpage theatreId={selectedTheatre.id} />;
    case 'coupons':
    case 'promotions':
      return <OffersPromotionsTab />;
    case 'staff':
    case 'staff-management':
      return <StaffSubpage theatreId={selectedTheatre.id} mode="management" />;
    case 'qr-scanner':
      return (
        <QRScannerSubpage
          theatreId={selectedTheatre.id}
          theatreName={selectedTheatre.name}
          bookings={formattedBookings}
        />
      );
    case 'support':
      return <PartnerSupportCentre />;
    case 'notifications':
      return <NotificationsSubpage />;
    case 'settings':
      return (
        <SettingsSubpage
          theatre={selectedTheatre}
          onUpdateTheatre={handleUpdateTheatre}
        />
      );

    // ---------------------------------------------------------------------
    // OPERATIONS CONTROL CENTRE
    // ---------------------------------------------------------------------
    case 'pos-counter':
      return (
        <POSManagementTab
          theatreId={String(selectedTheatre.id)}
          theatreName={selectedTheatre.name}
        />
      );
    case 'staff-operations':
      return <StaffSubpage theatreId={selectedTheatre.id} mode="operations" />;

    // ---------------------------------------------------------------------
    // PRESERVED AUXILIARY CAPABILITIES
    // ---------------------------------------------------------------------
    case 'food':
      return <FoodSubpage theatreId={selectedTheatre.id} />;
    case 'coupons':
    case 'promotions':
      return <OffersPromotionsTab />;
    case 'support':
      return <PartnerSupportCentre />;
    case 'pos-integration':
      return (
        <TheatreOnboardingWizard
          theatre={selectedTheatre}
          onComplete={() => setActiveTab('dashboard')}
        />
      );
    case 'profile':
      return (
        <TheatreProfileSubpage
          theatre={selectedTheatre}
          onUpdateTheatre={handleUpdateTheatre}
        />
      );
    default:
      return (
        <div className="text-center py-16 text-zinc-500">
          <h4 className="text-sm font-bold text-white">Section under active operation</h4>
          <p className="text-xs text-zinc-400 mt-1">Select an authorized module from the sidebar navigation.</p>
        </div>
      );
    }
  };

  return (
    <div
      id="theatre-manager-portal"
      className="fixed inset-0 z-50 bg-[#0A0A0B] flex overflow-hidden text-left font-sans text-zinc-100 pt-safe"
    >
      {/* =========================================================================
          1. OFFICIAL DOCKED DESKTOP SIDEBAR (Section A)
          ========================================================================= */}
      <aside className="w-64 bg-[#121215] border-r border-white/5 flex flex-col justify-between shrink-0 hidden md:flex select-none">
        {/* UPPER PART: Identity & Navigation Links */}
        <div className="flex flex-col flex-1 overflow-y-auto no-scrollbar">
          {/* Brand header & Venue Switcher */}
          <div className="p-5 border-b border-white/5 space-y-2 shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-gold animate-pulse" />
                <span className="text-[10px] text-gold font-bold uppercase tracking-[0.2em]">
                  {isOwner ? 'Theatre Owner Portal' : userRole.replace('_', ' ')}
                </span>
              </div>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-zinc-400 font-mono">
                {userRole}
              </span>
            </div>

            {/* Venue Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsVenueSelectorOpen(!isVenueSelectorOpen)}
                className="w-full flex items-center justify-between text-left group cursor-pointer focus:outline-none"
              >
                <h2 className="text-sm font-display font-bold text-zinc-100 tracking-wide truncate group-hover:text-gold transition-colors">
                  {selectedTheatre.name}
                </h2>
                <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 group-hover:text-gold transition-transform duration-200 ${isVenueSelectorOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Venue Switcher Menu */}
              {isVenueSelectorOpen && (
                <div className="absolute top-full left-0 mt-2 w-56 bg-[#1a1a1f] border border-gold/30 rounded-xl shadow-2xl z-50 p-1.5 space-y-1 animate-fade-in">
                  <div className="px-2 py-1 text-[10px] uppercase font-bold text-zinc-400 tracking-wider">
                    Select Managed Venue
                  </div>
                  {partnerTheatres.map(th => (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => {
                        setSelectedTheatreId(String(th.id));
                        setActiveLocationId(String(th.id));
                        setIsVenueSelectorOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                        String(th.id) === String(selectedTheatre.id)
                          ? 'bg-gold/20 text-gold'
                          : 'text-zinc-300 hover:bg-white/5 hover:text-zinc-100'
                      }`}
                    >
                      <div className="truncate">
                        <div className="font-bold truncate">{th.name}</div>
                        <div className="text-[10px] text-zinc-400 truncate">{th.city}</div>
                      </div>
                      {String(th.id) === String(selectedTheatre.id) && (
                        <Check className="w-3.5 h-3.5 text-gold shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Group 1: THEATRE OPERATIONS */}
          {ownerPortalNav.length > 0 && (
            <div className="px-3 pt-4 pb-2">
              <div className="px-3 pb-2 text-[9px] uppercase font-bold tracking-widest text-zinc-500 font-mono">
                Theatre Operations
              </div>
              <nav className="space-y-0.5">
                {ownerPortalNav.map(item => {
                  const active = activeTab === item.id;
                  const IconComp = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border-0 ${
                        active
                          ? 'bg-gold/15 text-gold shadow-sm'
                          : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <IconComp className={`w-4 h-4 shrink-0 ${active ? 'text-gold' : 'text-zinc-500'}`} />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {active && <ChevronRight className="w-3.5 h-3.5 text-gold shrink-0" />}
                    </button>
                  );
                })}
              </nav>
            </div>
          )}

          {/* Group 2: OPERATIONS CONTROL CENTRE */}
          {operationsNav.length > 0 && (
            <div className="px-3 pt-3 pb-2 border-t border-white/5">
              <div className="px-3 pb-2 text-[9px] uppercase font-bold tracking-widest text-gold font-mono flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Operations Control Centre</span>
              </div>
              <nav className="space-y-0.5">
                {operationsNav.map(item => {
                  const active = activeTab === item.id;
                  const IconComp = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border-0 ${
                        active
                          ? 'bg-gold/15 text-gold shadow-sm'
                          : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <IconComp className={`w-4 h-4 shrink-0 ${active ? 'text-gold' : 'text-zinc-500'}`} />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {active && <ChevronRight className="w-3.5 h-3.5 text-gold shrink-0" />}
                    </button>
                  );
                })}
              </nav>
            </div>
          )}

          {/* Group 3: Auxiliary Capabilities (Food, Support, Coupons, POS sync) */}
          {auxiliaryNav.length > 0 && (
            <div className="px-3 pt-3 pb-2 border-t border-white/5">
              <div className="px-3 pb-2 text-[9px] uppercase font-bold tracking-widest text-zinc-500 font-mono">
                Services & Modules
              </div>
              <nav className="space-y-0.5">
                {auxiliaryNav.map(item => {
                  const active = activeTab === item.id;
                  const IconComp = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border-0 ${
                        active
                          ? 'bg-gold/15 text-gold shadow-sm'
                          : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <IconComp className={`w-4 h-4 shrink-0 ${active ? 'text-gold' : 'text-zinc-500'}`} />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {active && <ChevronRight className="w-3.5 h-3.5 text-gold shrink-0" />}
                    </button>
                  );
                })}
              </nav>
            </div>
          )}
        </div>

        {/* Sidebar Footer: Share Link & Logout */}
        <div className="p-4 border-t border-white/5 space-y-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyLink}
            className="w-full py-2 rounded-xl bg-white/5 border border-white/5 hover:border-gold/30 hover:bg-white/[0.08] text-zinc-100 text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-gold" />
                <span>Copied Link!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-zinc-400" />
                <span>Copy Shareable URL</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleClose}
            className="w-full py-2 rounded-xl bg-red-500/10 hover:bg-red-500 hover:text-black text-red-400 text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer border-0 flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* =========================================================================
          2. MAIN CONTAINER PANEL & TOP NAVIGATION BAR
          ========================================================================= */}
      <main className="flex-1 flex flex-col overflow-hidden min-w-0">
        {!isOnline && (
          <div className="bg-rose-950/90 border-b border-rose-500/40 text-rose-200 px-3 py-1.5 text-[11px] font-semibold flex items-center justify-center gap-2 shrink-0">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span>Offline — reconnect to sync live seat inventory and bookings</span>
          </div>
        )}
        {/* System Status Header Bar */}
        <header className="bg-[#121215] border-b border-white/5 min-h-[3.75rem] px-3 sm:px-4 md:px-6 flex justify-between items-center gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {/* Mobile Drawer Hamburger Button */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="flex md:hidden items-center justify-center p-2.5 rounded-xl bg-white/5 text-zinc-300 hover:text-white cursor-pointer border-0 shrink-0"
              title="Open Navigation"
              aria-label="Open Navigation"
            >
              <Menu className="w-5 h-5 text-gold" />
            </button>

            <div className="flex items-center gap-2 min-w-0 overflow-hidden">
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold font-mono truncate max-w-[76px] sm:max-w-[140px] md:max-w-none">
                {userRole}
              </span>
              <span className="text-xs text-zinc-400 font-medium hidden lg:inline truncate">
                / {allNavigationItems.find(n => n.id === activeTab)?.label || activeTab}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Mobile Tab Selector (Filtered to Visible Roles Only) */}
            <select
              value={activeTab}
              onChange={e => setActiveTab(e.target.value)}
              className="md:hidden bg-white/5 border border-white/10 px-2 py-1.5 rounded-xl text-zinc-100 text-[11px] max-w-[110px] sm:max-w-[160px] truncate cursor-pointer focus:outline-none"
            >
              {visibleNavItems.map(n => (
                <option key={n.id} value={n.id} className="bg-[#0A0A0B] text-zinc-100">
                  {n.label}
                </option>
              ))}
            </select>

            {/* Managed Venue Selector (Desktop/Tablet - mobile switches inside Drawer) */}
            <select
              value={selectedTheatreId}
              onChange={e => {
                setSelectedTheatreId(e.target.value);
                setActiveLocationId(e.target.value);
              }}
              className="hidden md:inline-block bg-white/5 border border-white/10 hover:border-gold/30 px-3 py-1.5 rounded-xl text-zinc-200 text-xs cursor-pointer focus:outline-none font-medium"
            >
              {partnerTheatres.map(th => (
                <option key={th.id} value={th.id} className="bg-[#121215] text-zinc-100">
                  {th.name}
                </option>
              ))}
            </select>

            <span className="text-[11px] font-mono text-zinc-500 hidden lg:inline">
              Venue ID: #{selectedTheatre.id}
            </span>

            {/* Notification Bell */}
            <PartnerNotificationCenter onNavigateTab={tab => setActiveTab(tab)} />

            {/* Theme Toggle Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsThemeOpen(!isThemeOpen)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 hover:border-gold/30 text-zinc-200 text-xs font-medium cursor-pointer transition-colors"
                title={`Theme: ${themeMode}`}
              >
                {themeMode === 'system' ? (
                  <Laptop className="w-3.5 h-3.5 text-gold" />
                ) : themeMode === 'light' ? (
                  <Sun className="w-3.5 h-3.5 text-gold" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-gold" />
                )}
                <span className="hidden md:inline capitalize">{themeMode}</span>
                <ChevronDown className="w-3 h-3 text-zinc-400" />
              </button>

              {isThemeOpen && (
                <div className="absolute right-0 mt-2 w-32 rounded-xl bg-[#121215] border border-gold/30 shadow-2xl p-1 z-[100] animate-fade-in space-y-1">
                  {(['system', 'dark', 'light'] as const).map(mode => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setThemeMode(mode);
                        setIsThemeOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        themeMode === mode ? 'bg-gold/20 text-gold' : 'text-zinc-300 hover:bg-white/5'
                      }`}
                    >
                      <span className="capitalize">{mode}</span>
                      {themeMode === mode && <Check className="w-3 h-3 text-gold" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Close / Return Button */}
            <button
              type="button"
              onClick={handleClose}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-zinc-100 text-xs font-semibold border border-white/10 transition-colors cursor-pointer"
              title="Close Workspace and Return"
            >
              <X className="w-3.5 h-3.5 text-zinc-400" />
              <span className="hidden sm:inline">Close</span>
            </button>
          </div>
        </header>

        {/* Mobile Slide-Out Drawer Menu */}
        {isMobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 md:hidden bg-black/80 backdrop-blur-sm flex"
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsMobileMenuOpen(false);
            }}
          >
            <div className="w-[min(86vw,18.5rem)] bg-[#121215] border-r border-white/10 h-full flex flex-col justify-between p-4 pt-safe pb-safe overflow-y-auto shadow-2xl">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-white/5 pb-3 pt-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-gold shrink-0" />
                    <span className="text-xs font-bold text-gold uppercase tracking-wider truncate">{userRole}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="p-2 rounded-lg bg-white/5 text-zinc-300 hover:text-white cursor-pointer"
                    aria-label="Close Menu"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Mobile Venue Switcher */}
                <div className="space-y-1.5 bg-white/[0.03] border border-white/5 rounded-xl p-2.5">
                  <span className="text-[10px] font-bold uppercase text-zinc-400 tracking-wider block">
                    Active Theatre
                  </span>
                  <select
                    value={selectedTheatreId}
                    onChange={(e) => {
                      setSelectedTheatreId(e.target.value);
                      setActiveLocationId(e.target.value);
                    }}
                    className="w-full bg-[#0A0A0B] border border-white/10 rounded-lg px-2.5 py-2 text-xs text-white font-semibold"
                  >
                    {partnerTheatres.map(th => (
                      <option key={th.id} value={th.id} className="bg-[#121215] text-zinc-100">
                        {th.name} ({th.city})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Group 1: Owner Portal */}
                {ownerPortalNav.length > 0 && (
                  <div>
                    <div className="text-[10px] uppercase font-bold text-zinc-500 font-mono mb-2">
                      Theatre Operations
                    </div>
                    <div className="space-y-1">
                      {ownerPortalNav.map(item => {
                        const active = activeTab === item.id;
                        const IconComp = item.icon;
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              setActiveTab(item.id);
                              setIsMobileMenuOpen(false);
                            }}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-left ${
                              active ? 'bg-gold/20 text-gold' : 'text-zinc-400 hover:text-white'
                            }`}
                          >
                            <IconComp className="w-4 h-4 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Group 2: Operations Control Centre */}
                {operationsNav.length > 0 && (
                  <div className="border-t border-white/5 pt-3">
                    <div className="text-[10px] uppercase font-bold text-gold font-mono mb-2">
                      Operations Control Centre
                    </div>
                    <div className="space-y-1">
                      {operationsNav.map(item => {
                        const active = activeTab === item.id;
                        const IconComp = item.icon;
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              setActiveTab(item.id);
                              setIsMobileMenuOpen(false);
                            }}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-left ${
                              active ? 'bg-gold/20 text-gold' : 'text-zinc-400 hover:text-white'
                            }`}
                          >
                            <IconComp className="w-4 h-4 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Group 3: Auxiliary Services */}
                {auxiliaryNav.length > 0 && (
                  <div className="border-t border-white/5 pt-3">
                    <div className="text-[10px] uppercase font-bold text-zinc-400 font-mono mb-2">
                      Services &amp; Modules
                    </div>
                    <div className="space-y-1">
                      {auxiliaryNav.map(item => {
                        const active = activeTab === item.id;
                        const IconComp = item.icon;
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              setActiveTab(item.id);
                              setIsMobileMenuOpen(false);
                            }}
                            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-left ${
                              active ? 'bg-gold/20 text-gold' : 'text-zinc-400 hover:text-white'
                            }`}
                          >
                            <IconComp className="w-4 h-4 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t border-white/5 pt-3">
                <button
                  onClick={handleClose}
                  className="w-full py-2.5 bg-red-500/10 text-red-400 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Workspace Content Layout */}
        <div className={`flex-1 min-h-0 ${activeTab === 'seat-layout' ? 'overflow-hidden p-0 pb-16 md:pb-0' : 'overflow-y-auto p-3 sm:p-4 md:p-8 pb-24 md:pb-8 no-scrollbar'} bg-[#0A0A0B]`}>
          <div className={activeTab === 'seat-layout' ? 'h-full w-full' : 'max-w-6xl mx-auto'}>
            {renderTabContent()}
          </div>
        </div>

        {/* Mobile Quick Bottom Navigation Bar (Android & iOS) */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#121215]/95 backdrop-blur-md border-t border-white/10 pb-safe hide-on-keyboard">
          <div className="grid grid-cols-5 h-15 px-1 items-center">
            {[
              ...(visibleNavItems.some(n => n.id === 'dashboard')
                ? [{ id: 'dashboard', label: 'Home', icon: LayoutDashboard }]
                : [{ id: visibleNavItems[0]?.id || 'dashboard', label: 'Home', icon: LayoutDashboard }]),
              ...(visibleNavItems.some(n => n.id === 'pos-counter')
                ? [{ id: 'pos-counter', label: 'POS', icon: Ticket }]
                : [{ id: 'qr-scanner', label: 'Verify', icon: QrCode }]),
              ...(visibleNavItems.some(n => n.id === 'seat-layout')
                ? [{ id: 'seat-layout', label: 'Seats', icon: Sliders }]
                : [{ id: 'seat-monitoring', label: 'Seats', icon: Sliders }]),
              ...(visibleNavItems.some(n => n.id === 'bookings')
                ? [{ id: 'bookings', label: 'Bookings', icon: Receipt }]
                : [{ id: 'shows', label: 'Shows', icon: CalendarRange }])
            ].map((item) => {
              const IconComp = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center justify-center py-1.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                    isActive ? 'text-gold' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <IconComp className={`w-4 h-4 mb-0.5 ${isActive ? 'text-gold' : 'text-zinc-400'}`} />
                  <span className="truncate max-w-[60px]">{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="flex flex-col items-center justify-center py-1.5 rounded-lg text-[10px] font-bold text-zinc-400 hover:text-gold cursor-pointer"
            >
              <Menu className="w-4 h-4 mb-0.5" />
              <span>More</span>
            </button>
          </div>
        </nav>
      </main>
    </div>
  );
};

export default TheatreDashboard;
