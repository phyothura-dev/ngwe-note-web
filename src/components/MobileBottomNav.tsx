import { useState } from 'react';
import { LayoutGrid, X, Download, LogOut } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useScrollLock } from '../hooks/useScrollLock';
import { MOBILE_BOTTOM_TABS, SIDEBAR_GROUPS, type RouteId } from '../routes/routeConfig';
import type { UserProfile } from '../types';

interface MobileBottomNavProps {
  currentRoute: RouteId;
  onNavigate: (route: RouteId) => void;
  profile: UserProfile | null;
  isInstallable?: boolean;
  onInstallApp?: () => void;
  onSignOut: () => void;
}

export default function MobileBottomNav({
  currentRoute,
  onNavigate,
  profile,
  isInstallable = false,
  onInstallApp,
  onSignOut,
}: MobileBottomNavProps) {
  const { t } = useLanguage();
  const [moreOpen, setMoreOpen] = useState(false);
  useScrollLock(moreOpen);

  const primaryIds = new Set(MOBILE_BOTTOM_TABS.map((tab) => tab.id));
  const isMoreRouteActive = !primaryIds.has(currentRoute);

  const handleSelect = (routeId: RouteId) => {
    onNavigate(routeId);
    setMoreOpen(false);
  };

  return (
    <>
      {/* More Menu Bottom Sheet */}
      {moreOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end">
          <div
            onClick={() => setMoreOpen(false)}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
          />
          <div className="relative z-10 rounded-t-3xl border-t border-line bg-card px-5 pt-3 pb-[calc(1.75rem+env(safe-area-inset-bottom))] shadow-2xl max-h-[85dvh] overflow-y-auto overscroll-contain">
            {/* Drag Handle */}
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" />

            {/* Profile Header */}
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-line/70">
              <div className="flex items-center gap-3 min-w-0">
                {profile?.photoURL ? (
                  <img
                    src={profile.photoURL}
                    alt={profile.fullName || 'User'}
                    className="h-10 w-10 rounded-full object-cover border border-line flex-shrink-0"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft text-brand-text font-bold text-sm border border-brand-border flex-shrink-0">
                    {profile?.fullName?.[0]?.toUpperCase() || 'U'}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink truncate">
                    {profile?.fullName || 'User'}
                  </p>
                  <p className="text-xs text-muted truncate">
                    {profile?.email || ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="p-2 rounded-xl text-muted hover:bg-muted-surface cursor-pointer"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Grouped Routes */}
            <div className="space-y-4">
              {SIDEBAR_GROUPS.map((group) => {
                const secondaryItems = group.items.filter((item) => !primaryIds.has(item.id));
                if (secondaryItems.length === 0) return null;

                return (
                  <div key={group.id}>
                    <p className="text-xs font-semibold text-muted mb-2 px-1">
                      {t.nav[group.labelKey]}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {secondaryItems.map((item) => {
                        const Icon = item.icon;
                        const active = currentRoute === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelect(item.id)}
                            className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl p-3 text-center transition-all cursor-pointer border ${
                              active
                                ? 'bg-brand-soft border-brand-border text-brand-text'
                                : 'bg-muted-surface/60 border-line/70 text-ink hover:bg-muted-surface'
                            }`}
                          >
                            <Icon className="w-5 h-5" />
                            <span className="text-[11px] font-semibold leading-tight line-clamp-2">
                              {t.nav[item.labelKey]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* App Actions */}
            <div className="mt-5 pt-4 border-t border-line/70 flex items-center gap-2.5">
              {isInstallable && onInstallApp && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onInstallApp();
                  }}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-soft py-2.5 text-xs font-semibold text-brand-text cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{t.nav.installApp}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onSignOut();
                }}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-danger-border bg-danger-soft py-2.5 text-xs font-semibold text-danger-text cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{t.nav.signOut}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Bottom Navigation Bar */}
      <nav
        id="mobile-bottom-nav"
        aria-label="Mobile Navigation"
        className="fixed bottom-0 inset-x-0 z-40 lg:hidden border-t border-line bg-card/95 backdrop-blur-lg shadow-[0_-4px_20px_rgba(43,32,36,0.05)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.3)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_BOTTOM_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentRoute === tab.id;
            return (
              <button
                key={tab.id}
                id={`mobile-nav-${tab.id}`}
                type="button"
                onClick={() => handleSelect(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 px-1 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-brand-text'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <div
                  className={`flex items-center justify-center w-8 h-6 rounded-full transition-colors ${
                    isActive ? 'bg-brand-soft' : ''
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.25 : 1.9} />
                </div>
                <span className="text-[10px] font-semibold truncate max-w-full leading-none">
                  {t.nav[tab.labelKey]}
                </span>
              </button>
            );
          })}

          {/* 5th Tab: More */}
          <button
            id="mobile-nav-more"
            type="button"
            onClick={() => setMoreOpen((prev) => !prev)}
            className={`flex flex-col items-center justify-center gap-1 px-1 transition-colors cursor-pointer ${
              moreOpen || isMoreRouteActive
                ? 'text-brand-text'
                : 'text-muted hover:text-ink'
            }`}
          >
            <div
              className={`flex items-center justify-center w-8 h-6 rounded-full transition-colors ${
                moreOpen || isMoreRouteActive ? 'bg-brand-soft' : ''
              }`}
            >
              <LayoutGrid className="w-[18px] h-[18px]" strokeWidth={moreOpen || isMoreRouteActive ? 2.25 : 1.9} />
            </div>
            <span className="text-[10px] font-semibold truncate max-w-full leading-none">
              {t.nav.more}
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}
