/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppProvider } from './context/AppContext';
import { AppLayout } from './layouts/AppLayout';
import { AppRoutes } from './routes/AppRoutes';

const MainAppContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('overview');

  return (
    <AppLayout activeTab={activeTab} setActiveTab={setActiveTab}>
      <AppRoutes activeTab={activeTab} />
    </AppLayout>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainAppContent />
    </AppProvider>
  );
}
