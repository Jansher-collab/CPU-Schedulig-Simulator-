import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";

export function MainLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const reduce = useReducedMotion();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }, [location.pathname, reduce]);

  return (
    <div className="min-h-screen bg-navy text-cloud">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="lg:pl-[280px] min-w-0">
        <Header onOpenMobile={() => setMobileOpen(true)} />
        <main className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="container-page">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={location.pathname}
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
        <footer className="px-4 sm:px-6 lg:px-8 pb-6">
          <div className="container-page border-t border-border pt-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-cloud-dim">
            <p>CPU Scheduling Simulator <span className="text-cloud-muted">· Phase 1 Foundation</span></p>
            <p>Built for clear, visual learning of CPU scheduling.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
