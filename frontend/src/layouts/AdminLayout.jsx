import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BedDouble,
  Bell,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  Tag,
  Users,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';

const navItems = [
  { to: '/admin', end: true, label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/bookings', label: 'Bookings', icon: CalendarCheck2 },
  { to: '/admin/rooms', label: 'Rooms (9)', icon: BedDouble },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/pricing', label: 'Pricing & Tax', icon: Tag },
  { to: '/admin/notifications', label: 'WhatsApp Logs', icon: MessageSquare },
  { to: '/admin/reports', label: 'Reports', icon: FileBarChart2 },
  { to: '/admin/settings', label: 'Site & Settings', icon: Settings }
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F5F4EF] text-[#171A19] flex">
      {/* Desktop Collapsible iOS Sidebar */}
      <aside
        className={`hidden lg:flex flex-col justify-between bg-white/90 backdrop-blur-xl border-r border-[#E7E5DE] transition-all duration-300 sticky top-0 h-screen ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div>
          <div className="h-20 px-4 flex items-center justify-between border-b border-[#E7E5DE]">
            <Link to="/admin">
              <BrandLogo compact={collapsed} />
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="p-1.5 rounded-lg hover:bg-[#F0EEE8] text-[#777B77]"
              aria-label="Toggle Sidebar"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                      isActive
                        ? 'bg-[#151817] text-[#F8F7F3] shadow-sm'
                        : 'text-[#777B77] hover:text-[#171A19] hover:bg-[#F0EEE8]/70'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0 text-[#B99A64]" />
                  {!collapsed && <span>{item.label}</span>}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-[#E7E5DE] space-y-2">
          <Link
            to="/"
            target="_blank"
            className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-[#777B77] hover:bg-[#F0EEE8] hover:text-[#171A19]"
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Public Website</span>}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-[#C94B4B] hover:bg-[#C94B4B]/10"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Glass Header */}
        <header className="sticky top-0 z-30 h-16 ios-glass border-b border-[#E7E5DE] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenu(true)}
              className="lg:hidden p-2 rounded-xl bg-white border border-[#E7E5DE]"
              aria-label="Open Navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B99A64]">
                Aadhi Aanandha Palace
              </p>
              <p className="text-xs text-[#777B77] hidden sm:block">
                Lodge Operations & Booking Console
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/admin/notifications"
              className="p-2 rounded-full bg-white border border-[#E7E5DE] text-[#777B77] hover:text-[#171A19]"
              title="WhatsApp Notification Centre"
            >
              <Bell className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2.5 rounded-full bg-white border border-[#E7E5DE] pl-3 pr-2 py-1">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold leading-none">{user?.name}</p>
                <p className="text-[10px] text-[#777B77] uppercase mt-0.5">{user?.role}</p>
              </div>
              <div className="h-7 w-7 rounded-full bg-[#151817] text-[#B99A64] flex items-center justify-center text-xs font-semibold">
                {user?.name?.[0]?.toUpperCase() || 'A'}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>

        {/* Mobile Bottom Tab Bar */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 ios-glass border-t border-[#D2D2D7]/80 px-2 pt-1.5 pb-safe flex justify-around">
          {navItems.slice(0, 4).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-medium ${
                    isActive ? 'text-[#151817] font-semibold' : 'text-[#777B77]'
                  }`
                }
              >
                <Icon className="w-4 h-4 text-[#B99A64]" />
                <span>{item.label.split(' ')[0]}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Mobile Drawer */}
      {mobileMenu && (
        <div className="fixed inset-0 z-50 lg:hidden bg-black/40 backdrop-blur-sm flex">
          <div className="w-72 bg-white h-full p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#E7E5DE]">
                <BrandLogo compact />
                <button type="button" onClick={() => setMobileMenu(false)} className="p-1.5">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileMenu(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                          isActive ? 'bg-[#151817] text-white' : 'text-[#777B77]'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 text-[#B99A64]" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium text-[#C94B4B] bg-[#C94B4B]/10"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
          <div className="flex-1" onClick={() => setMobileMenu(false)} />
        </div>
      )}
    </div>
  );
}
