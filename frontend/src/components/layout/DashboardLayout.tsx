import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Clock,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useSessionTimeout } from '../../hooks/useSessionTimeout';
import { cn, formatRemainingTime } from '../../lib/utils';
import { authApi } from '../../services/auth.service';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../store/toastStore';
import { useUiStore } from '../../store/uiStore';
import { Avatar } from '../ui/Avatar';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface NavSection {
  title: string;
  items: {
    to: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Overview',
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Recruitment',
    items: [{ to: '/candidates', label: 'Candidates', icon: UserPlus }],
  },
  {
    title: 'Organization',
    items: [
      { to: '/employees', label: 'Employees', icon: Users },
      { to: '/attendance', label: 'Attendance', icon: UserCheck },
      { to: '/leaves', label: 'Leaves', icon: CalendarDays },
    ],
  },
];

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/dashboard': {
    title: 'HR Overview',
    subtitle: 'Live workforce metrics, recruitment pipeline, and daily leave snapshot',
  },
  '/candidates': {
    title: 'Candidates',
    subtitle: 'Manage applicants, download resumes, and promote selected talent to employees',
  },
  '/employees': {
    title: 'Employees',
    subtitle: 'Employee directory, role assignments, and department filtering',
  },
  '/attendance': {
    title: 'Attendance',
    subtitle: 'Track daily employee attendance statuses and assigned work tasks',
  },
  '/leaves': {
    title: 'Leaves',
    subtitle: 'Approve requests, download supporting documents, and view approved leave calendar',
  },
};

export const DashboardLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, clearSession } = useAuthStore();
  const { mobileSidebarOpen, setMobileSidebarOpen } = useUiStore();
  const { remainingMs, isExpiringSoon } = useSessionTimeout();
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const pageMeta = ROUTE_TITLES[location.pathname] || {
    title: 'Vighnotech HRMS',
    subtitle: 'Human Resource Management Dashboard',
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await authApi.logout();
    } catch {
      // Clear local session regardless of server response
    } finally {
      clearSession(null);
      setLoggingOut(false);
      setLogoutModalOpen(false);
      setMobileSidebarOpen(false);
      toast.info('Signed Out', 'You have been securely logged out.');
      navigate('/login', { replace: true });
    }
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200/80">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-[#4D007D] text-white flex items-center justify-center font-extrabold text-sm shadow-sm">
            VT
          </div>
          <div>
            <p className="text-sm font-extrabold text-slate-900 tracking-tight leading-none">
              VIGHNOTECH
            </p>
            <p className="text-[11px] font-semibold text-[#4D007D] mt-0.5 tracking-wide">
              HRMS Portal
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title}>
            <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {section.title}
            </p>
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileSidebarOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                        isActive
                          ? 'bg-[#4D007D] text-white shadow-sm'
                          : 'text-slate-600 hover:bg-violet-50 hover:text-[#4D007D]'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Session Info & Logout */}
      <div className="p-3.5 border-t border-slate-100 space-y-2.5">
        <div
          className={cn(
            'rounded-xl px-3 py-2.5 border text-xs',
            isExpiringSoon
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-slate-50 border-slate-200/80 text-slate-600'
          )}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="h-3.5 w-3.5 text-[#4D007D]" />
              2h HR Session
            </span>
            <span className="font-mono font-bold text-slate-900">
              {formatRemainingTime(remainingMs)}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Auto-logout on expiration</p>
        </div>

        <button
          type="button"
          onClick={() => setLogoutModalOpen(true)}
          className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F9FC]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {pageMeta.title}
              </h1>
              <p className="hidden md:block text-xs text-slate-500 truncate">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Compact session countdown visible on mobile/tablet header */}
            <div
              title="Remaining time before automatic 2-hour session logout"
              className={cn(
                'hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border',
                isExpiringSoon
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-violet-50/70 border-violet-200/70 text-[#4D007D]'
              )}
            >
              <Clock className="h-3.5 w-3.5" />
              <span className="font-mono">{formatRemainingTime(remainingMs)}</span>
            </div>

            {/* User Profile Pill */}
            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
              <Avatar name={user?.fullName || 'HR Admin'} size="sm" />
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-semibold text-slate-900 max-w-[140px] truncate">
                  {user?.fullName}
                </p>
                <p className="text-[11px] text-slate-500 max-w-[140px] truncate">
                  {user?.email}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Outlet */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Logout Confirmation */}
      <ConfirmDialog
        open={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={handleLogout}
        loading={loggingOut}
        title="Sign Out of HRMS"
        description="Are you sure you want to end your current HR session? You will need to sign in again to access the dashboard."
        confirmLabel="Logout"
        variant="danger"
      />
    </div>
  );
};
