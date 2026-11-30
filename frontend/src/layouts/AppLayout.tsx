import React from 'react';
import { useApp } from '../context/AppContext';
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

      <DeviceFrame>
        <div className={`min-h-screen bg-zinc-950 text-zinc-100 flex flex-col ${isNavActive ? 'pb-24' : 'pb-6'}`}>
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
