import React from 'react';
import { WifiOff } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useMobileBridge } from '../hooks/useMobileBridge';
import { Header } from '../components/common/Header';
import { BottomNav } from '../components/common/BottomNav';
import { DeviceFrame } from '../components/common/DeviceFrame';
import { BrandIntro } from '../components/common/BrandIntro';

interface AppLayoutProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  activeTab,
  setActiveTab,
  children
}) => {
  const { userSession, currentPartner, showBrandIntro, setShowBrandIntro } = useApp();
  const { isOnline } = useMobileBridge();

  const isNavActive =
    userSession.type !== 'WELCOME' &&
    userSession.type !== 'ADMIN' &&
    userSession.type !== 'REGISTRATION' &&
    userSession.type !== 'STATUS_CHECK' &&
    Boolean(currentPartner && currentPartner.status === 'APPROVED');

  return (
    <>
      {/* Premium Cinematic Brand Intro Launch Sequence */}
      {showBrandIntro && (
        <BrandIntro onComplete={() => setShowBrandIntro(false)} />
      )}

      {!isOnline && (
        <div className="fixed top-0 left-0 right-0 z-[120] pt-safe bg-rose-950/95 border-b border-rose-500/40 text-rose-200 px-3 py-2 text-xs font-semibold flex items-center justify-center gap-2 shadow-lg">
          <WifiOff className="w-4 h-4 text-rose-400 shrink-0" />
          <span>Offline mode detected. Reconnect to sync live bookings and seat inventory.</span>
        </div>
      )}

      <DeviceFrame>
        <div className={`min-h-[100dvh] bg-zinc-950 text-zinc-100 flex flex-col pt-safe ${isNavActive ? 'pb-24 pb-safe' : 'pb-6 pb-safe'}`}>
          {/* Top Header Contract */}
          <Header />

          {/* Dynamic Main View */}
          <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6 overflow-x-hidden">
            {children}
          </main>

          {/* Dynamic Mobile Bottom Navigation */}
          <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
        </div>
      </DeviceFrame>
    </>
  );
};
