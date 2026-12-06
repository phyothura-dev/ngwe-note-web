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
      className="sticky top-0 z-30 flex h-14 sm:h-16 w-full items-center justify-between border-b border-[#ecdeda] dark:border-[#33292c] bg-[#fff9f7]/95 dark:bg-[#161213]/95 backdrop-blur-md px-4 sm:px-6 md:px-8 transition-colors duration-200"
    >
      {/* Mobile Logo & Page Title */}
      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
        <img
          src="/logo.png"
          alt="Ngwe Note"
          className="h-8 w-8 rounded-lg object-contain border border-[#ecdeda] dark:border-[#33292c] lg:hidden flex-shrink-0"
        />
        <h1 id="header-page-title" className="font-serif-display text-lg sm:text-xl font-semibold text-[#2b2024] dark:text-[#f5ece9] tracking-tight truncate">
          {getRouteTitle(currentRoute, t)}
        </h1>
      </div>

      {/* Status Badges & Theme Toggle */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {!isOnline && (
          <div
            id="badge-offline"
            className="flex items-center gap-1.5 bg-[#fdecec] dark:bg-[#a63d40]/20 border border-[#f1d5d0] dark:border-[#a63d40]/40 rounded-md px-2.5 py-1 text-xs font-semibold text-[#a63d40] dark:text-[#e57373]"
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
            className="flex lg:hidden h-9 items-center gap-1.5 rounded-md border border-[#cde0d8] dark:border-[#25867d]/40 bg-[#e4eeea]/80 dark:bg-[#25867d]/20 px-2.5 text-xs font-semibold text-[#1d6b64] dark:text-[#4db6ac] hover:bg-[#d5e7df] dark:hover:bg-[#25867d]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25867d]/45 transition-colors cursor-pointer"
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
            className="flex items-center gap-1.5 bg-[#25867d] hover:bg-[#1d6b64] text-white rounded-md px-2.5 py-1 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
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
          buttonClassName="bg-[#fffdfc] dark:bg-[#1f191b] font-semibold text-xs min-w-[92px]"
        />

        <button
          id="btn-header-lang-toggle"
          type="button"
          onClick={toggleLanguage}
          title={t.header.switchLanguage}
          aria-label={`${language === 'mm' ? 'MM' : 'EN'} — ${t.header.switchLanguage}`}
          className="flex h-9 items-center gap-1.5 rounded-md border border-[#ecdeda] dark:border-[#33292c] bg-[#fffdfc] dark:bg-[#1f191b] px-2.5 text-xs font-semibold text-[#2b2024] dark:text-[#f5ece9] hover:bg-[#fdecec]/60 dark:hover:bg-[#261f22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25867d]/45 transition-colors cursor-pointer"
        >
          <Languages className="h-3.5 w-3.5 text-[#25867d] dark:text-[#4db6ac]" />
          <span>{language === 'mm' ? 'MM' : 'EN'}</span>
        </button>

        {onToggleTheme && (
          <button
            id="btn-header-theme-toggle"
            type="button"
            onClick={onToggleTheme}
            title={resolvedTheme === 'dark' ? t.header.switchToLight : t.header.switchToDark}
            aria-label={resolvedTheme === 'dark' ? t.header.switchToLight : t.header.switchToDark}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-[#ecdeda] dark:border-[#33292c] bg-[#fffdfc] dark:bg-[#1f191b] text-[#716164] dark:text-amber-400 hover:bg-[#fdecec]/60 dark:hover:bg-[#261f22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25867d]/45 transition-colors cursor-pointer"
          >
            {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        )}
      </div>
    </header>
  );
}

