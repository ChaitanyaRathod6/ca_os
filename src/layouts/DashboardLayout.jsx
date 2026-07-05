import { Outlet } from 'react-router-dom';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Toaster } from 'sonner';
import { Sidebar } from '../components/Sidebar';
import { Header } from '../components/Header';
import { Chatbot } from '../components/Chatbot';
import ConnectionAlert from '../components/shared/ConnectionAlert';

export const DashboardLayout = () => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-canvas">
      <Sidebar
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={setIsSidebarCollapsed}
      />

      <div
        className={`flex-1 flex flex-col overflow-hidden ml-0 ${isSidebarCollapsed ? 'lg:ml-[var(--sidebar-collapsed)]' : 'lg:ml-[var(--sidebar-width)]'}`}
      >
        <Header onMenuClick={() => setIsMobileOpen(true)} />

        <div className="px-6 py-1.5 bg-canvas-soft border-b border-line flex items-center justify-end">
          <ConnectionAlert />
        </div>

        <main className="flex-1 overflow-y-auto p-6 pb-16 custom-scrollbar touch-action-pan-y overscroll-contain">
          <Outlet />
        </main>
      </div>

      <Chatbot />

      <div className="fixed bottom-6 right-[88px] z-[9999] pointer-events-none select-none">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2.5 px-4 py-2 bg-white/90 backdrop-blur-xl rounded-full shadow-[0_8px_32px_rgba(139,92,246,0.15)] border border-white/50"
        >
          <span className="text-[10px] font-black text-slate-400 tracking-widest uppercase">
            Powered By
          </span>
          <img
            src="https://cdn.prod.website-files.com/690ec911550adb97c4a56495/69399fa4c6253325791cd9ce_pucho%20logo.webp"
            alt="Pucho.ai"
            className="h-4 w-auto object-contain"
          />
        </motion.div>
      </div>

      <Toaster position="bottom-right" richColors duration={6000} />
    </div>
  );
};