import { LogOut, Download, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { UserProfile } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { PRIMARY_ROUTE, SIDEBAR_GROUPS, type RouteId } from '../routes/routeConfig';

interface SidebarProps {
  currentRoute: RouteId;
  onNavigate: (route: RouteId) => void;
  profile: UserProfile | null;
  onSignOut: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  isInstallable?: boolean;
  onInstallApp?: () => void;
}

export default function Sidebar({
  currentRoute,
  onNavigate,
  profile,
  onSignOut,
  isCollapsed = false,
  onToggleCollapse,
  isInstallable = false,
  onInstallApp,
}: SidebarProps) {
  const { t } = useLanguage();
  const navItems = [PRIMARY_ROUTE, ...SIDEBAR_GROUPS.flatMap((group) => group.items)];

  return (
    <aside
      id="app-sidebar"
      className={`hidden lg:flex flex-col border-r border-[#ecdeda] dark:border-[#33292c] bg-[#fffdfc] dark:bg-[#1f191b] transition-all duration-200 ease-in-out flex-shrink-0 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Header/Logo */}
      <div
        id="sidebar-header"
        className={`flex h-16 items-center border-b border-[#ecdeda] dark:border-[#33292c] bg-[#fffdfc] dark:bg-[#1f191b] ${
          isCollapsed ? 'justify-center px-0' : 'justify-between px-5'
        }`}
      >
        <div className={`flex items-center gap-3 min-w-0 ${isCollapsed ? 'hidden' : ''}`}>
          <img
            src="/logo.png"
            alt="Ngwe Note"
            className="h-9 w-9 rounded-lg object-contain shadow-xs border border-[#ecdeda] dark:border-[#33292c] flex-shrink-0"
          />
          <div className="flex flex-col min-w-0">
            <span className="font-serif-display text-[18px] font-semibold text-[#2b2024] dark:text-[#f5ece9] tracking-tight leading-tight truncate">
              Ngwe Note
            </span>
            <span className="text-[10px] font-semibold text-[#25867d] dark:text-[#4db6ac] tracking-[0.14em] uppercase">
              {t.nav.financeHub}
            </span>
          </div>
        </div>

        {onToggleCollapse && (
          <button
            id="btn-toggle-sidebar-collapse"
            type="button"
            onClick={onToggleCollapse}
            className="flex h-9 w-9 items-center justify-center rounded-md text-[#716164] dark:text-[#b0a2a5] hover:bg-[#faf6f4] dark:hover:bg-[#261f22] hover:text-[#2b2024] dark:hover:text-[#f5ece9] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25867d]/45 cursor-pointer flex-shrink-0"
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
          </button>
        )}
      </div>

      {/* Flat Navigation Items */}
      <nav aria-label="Main navigation" className="flex-1 space-y-1 px-3 py-4 overflow-y-auto scrollbar-thin">
        {navItems.map((item) => {
          const IconComponent = item.icon;
          const isActive = currentRoute === item.id;
          return (
            <button
              id={`sidebar-item-${item.id}`}
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              title={isCollapsed ? t.nav[item.labelKey] : undefined}
              aria-current={isActive ? 'page' : undefined}
              className={`flex w-full min-h-[42px] items-center gap-3 rounded-lg px-3.5 py-2 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25867d]/45 cursor-pointer ${
                isCollapsed ? 'justify-center px-0' : ''
              } ${
                isActive
                  ? 'bg-[#e4eeea]/85 dark:bg-[#25867d]/20 text-[#1d6b64] dark:text-[#4db6ac] font-semibold'
                  : 'text-[#716164] dark:text-[#b0a2a5] hover:bg-[#faf6f4] dark:hover:bg-[#261f22] hover:text-[#2b2024] dark:hover:text-[#f5ece9]'
              }`}
            >
              <IconComponent
                className={`h-[18px] w-[18px] flex-shrink-0 ${
                  isActive ? 'text-[#25867d] dark:text-[#4db6ac]' : 'text-[#8c7677] dark:text-[#8c7e81]'
                }`}
              />
              <span className={`truncate ${isCollapsed ? 'hidden' : ''}`}>{t.nav[item.labelKey]}</span>
              {isActive && !isCollapsed && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#25867d] dark:bg-[#4db6ac] flex-shrink-0" />
              )}
            </button>
          );
        })}
      </nav>

      {/* User Profile Info & Actions (Compact Editorial Footer) */}
      <div className={`border-t border-[#ecdeda] dark:border-[#33292c] bg-[#faf6f4]/70 dark:bg-[#1a1517] ${isCollapsed ? 'p-2.5 space-y-2' : 'p-3 space-y-2.5'}`}>
        {isInstallable && onInstallApp && (
          <button
            id="sidebar-btn-install"
            type="button"
            onClick={onInstallApp}
            title={isCollapsed ? t.nav.installApp : undefined}
            aria-label={t.nav.installApp}
            className={`flex w-full items-center gap-2 rounded-md text-xs font-semibold text-[#1d6b64] dark:text-[#4db6ac] bg-[#e4eeea]/80 dark:bg-[#25867d]/20 hover:bg-[#d5e7df] dark:hover:bg-[#25867d]/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25867d]/45 cursor-pointer border border-[#cde0d8] dark:border-[#25867d]/40 ${
              isCollapsed ? 'h-9 justify-center px-0' : 'h-9 px-3 justify-center'
            }`}
          >
            <Download className="h-3.5 w-3.5 flex-shrink-0" />
            <span className={isCollapsed ? 'hidden' : 'truncate'}>{t.nav.installApp}</span>
          </button>
        )}

        <div className={`flex items-center ${isCollapsed ? 'flex-col gap-2' : 'gap-2'}`}>
          <button
            id="sidebar-btn-profile"
            type="button"
            onClick={() => onNavigate('profile')}
            title={isCollapsed ? profile?.fullName || t.nav.profile : t.nav.profile}
            className={`flex items-center gap-2.5 min-w-0 rounded-lg p-1.5 text-left hover:bg-[#f2e8e4]/70 dark:hover:bg-[#261f22] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25867d]/45 cursor-pointer ${
              isCollapsed ? 'justify-center' : 'flex-1'
            }`}
          >
            <img
              id="sidebar-user-avatar"
              src={
                profile?.photoURL
                  ? profile.photoURL.replace(/api\.dicebear\.com\/(7\.x|9\.x)\/(adventurer|initials)\/svg/, 'api.dicebear.com/10.x/micah/svg')
                  : `https://api.dicebear.com/10.x/micah/svg?seed=${encodeURIComponent(profile?.fullName || 'User')}`
              }
              referrerPolicy="no-referrer"
              alt="Profile"
              className="h-8 w-8 rounded-full border border-[#ecdeda] dark:border-[#33292c] bg-[#fffdfc] dark:bg-[#261f22] object-cover flex-shrink-0"
            />
            <div className={`flex-1 min-w-0 ${isCollapsed ? 'hidden' : ''}`}>
              <p className="truncate text-xs font-semibold text-[#2b2024] dark:text-[#f5ece9] leading-tight">
                {profile?.fullName || 'User'}
              </p>
              <p className="truncate text-[11px] text-[#716164] dark:text-[#b0a2a5] leading-tight mt-0.5">
                {profile?.email || 'user@example.com'}
              </p>
            </div>
          </button>

          <button
            id="sidebar-btn-signout"
            type="button"
            onClick={onSignOut}
            title={t.nav.signOut}
            aria-label={t.nav.signOut}
            className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md text-[#a63d40] dark:text-[#e57373] hover:bg-[#fdecec] dark:hover:bg-[#a63d40]/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a63d40]/40 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
