import { WifiOff, RefreshCw, Sun, Moon, Languages, Download } from 'lucide-react';
import { UserProfile } from '../types';
import type { ResolvedTheme } from '../hooks/useTheme';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../contexts/CurrencyContext';
import { CURRENCY_LIST, type CurrencyCode } from '../utils/currency';
import { getRouteTitle, type RouteId } from '../routes/routeConfig';
import CustomSelect from './CustomSelect';

interface HeaderProps {
  currentRoute: RouteId;
  profile: UserProfile | null;
  totalIncomeForMonth?: number;
  totalExpenseForMonth?: number;
  isInstallable?: boolean;
  onInstallApp?: () => void;
  isOnline?: boolean;
  isUpdateAvailable?: boolean;
  onUpdateApp?: () => void;
  resolvedTheme?: ResolvedTheme;
  onToggleTheme?: () => void;
}

export default function Header({
  currentRoute,
  profile: _profile,
  isInstallable = false,
  onInstallApp,
  isOnline = true,
  isUpdateAvailable = false,
  onUpdateApp,
  resolvedTheme = 'light',
  onToggleTheme,
}: HeaderProps) {
  const { language, toggleLanguage, t } = useLanguage();
  const { displayCurrency, setDisplayCurrency } = useCurrency();

  return (
    <header
      id="app-header"
      className="sticky top-0 z-30 flex h-14 sm:h-16 w-full items-center justify-between border-b border-line bg-paper/95 backdrop-blur-md px-4 sm:px-6 md:px-8 transition-colors duration-200"
    >
      {/* Mobile Logo & Page Title */}
      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
        <img
          src="/logo.png"
          alt="Ngwe Note"
          className="h-8 w-8 rounded-lg object-contain border border-line lg:hidden flex-shrink-0"
        />
        <h1 id="header-page-title" className="font-serif-display text-lg sm:text-xl font-semibold text-ink tracking-tight truncate">
          {getRouteTitle(currentRoute, t)}
        </h1>
      </div>

      {/* Status Badges & Theme Toggle */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {!isOnline && (
          <div
            id="badge-offline"
            className="flex items-center gap-1.5 bg-danger-soft border border-danger-border rounded-md px-2.5 py-1 text-xs font-semibold text-danger-text"
          >
            <WifiOff className="w-3.5 h-3.5" />
            <span>{t.header.offline}</span>
          </div>
        )}

        {isInstallable && onInstallApp && (
          <button
            id="btn-header-pwa-install"
            type="button"
            onClick={onInstallApp}
            title={t.nav.installApp}
            aria-label={t.nav.installApp}
            className="flex lg:hidden h-9 items-center gap-1.5 rounded-md border border-brand-border bg-brand-soft px-2.5 text-xs font-semibold text-brand-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/45 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="hidden sm:inline">{t.nav.installApp}</span>
          </button>
        )}

        {isUpdateAvailable && onUpdateApp && (
          <button
            id="btn-pwa-update"
            type="button"
            onClick={onUpdateApp}
            className="flex items-center gap-1.5 bg-brand hover:bg-brand-hover text-white rounded-md px-2.5 py-1 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            <span>{t.header.updateAvailable}</span>
          </button>
        )}

        <CustomSelect
          id="select-header-currency"
          value={displayCurrency}
          onChange={(val) => setDisplayCurrency(val as CurrencyCode)}
          options={CURRENCY_LIST.map((c) => ({
            value: c.code,
            label: `${c.code} (${c.shortLabel})`,
          }))}
          size="sm"
          menuAlign="right"
          ariaLabel={t.profile.displayCurrency}
          buttonClassName="bg-card font-semibold text-xs min-w-[92px]"
        />

        <button
          id="btn-header-lang-toggle"
          type="button"
          onClick={toggleLanguage}
          title={t.header.switchLanguage}
          aria-label={`${language === 'mm' ? 'MM' : 'EN'} — ${t.header.switchLanguage}`}
          className="flex h-9 items-center gap-1.5 rounded-md border border-line bg-card px-2.5 text-xs font-semibold text-ink hover:bg-blush/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/45 transition-colors cursor-pointer"
        >
          <Languages className="h-3.5 w-3.5 text-brand-text" />
          <span>{language === 'mm' ? 'MM' : 'EN'}</span>
        </button>

        {onToggleTheme && (
          <button
            id="btn-header-theme-toggle"
            type="button"
            onClick={onToggleTheme}
            title={resolvedTheme === 'dark' ? t.header.switchToLight : t.header.switchToDark}
            aria-label={resolvedTheme === 'dark' ? t.header.switchToLight : t.header.switchToDark}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-card text-muted dark:text-amber-400 hover:bg-blush/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/45 transition-colors cursor-pointer"
          >
            {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        )}
      </div>
    </header>
  );
}

