import {
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  WalletCards,
  PieChart,
  HandCoins,
  Globe,
  Send,
  ReceiptText,
  Languages,
  Sun,
  Moon,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import type { ResolvedTheme } from '../hooks/useTheme';
import { Button, Card, Badge } from './ui';

interface LandingPageProps {
  onGetStarted: () => void;
  onSignIn: () => void;
  resolvedTheme?: ResolvedTheme;
  onToggleTheme?: () => void;
}

export default function LandingPage({
  onGetStarted,
  onSignIn,
  resolvedTheme = 'light',
  onToggleTheme,
}: LandingPageProps) {
  const { language, toggleLanguage, t } = useLanguage();

  const features = [
    {
      icon: ReceiptText,
      title: t.landing.f1Title,
      desc: t.landing.f1Desc,
      iconBg: 'bg-brand-soft text-brand-text border-brand-border',
    },
    {
      icon: WalletCards,
      title: t.landing.f2Title,
      desc: t.landing.f2Desc,
      iconBg: 'bg-emerald-50 dark:bg-emerald-950/60 text-success-text border-emerald-200 dark:border-emerald-900',
    },
    {
      icon: PieChart,
      title: t.landing.f3Title,
      desc: t.landing.f3Desc,
      iconBg: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900',
    },
    {
      icon: HandCoins,
      title: t.landing.f4Title,
      desc: t.landing.f4Desc,
      iconBg: 'bg-danger-soft text-danger-text border-danger-border',
    },
    {
      icon: Globe,
      title: t.landing.f5Title,
      desc: t.landing.f5Desc,
      iconBg: 'bg-brand-soft text-brand-text border-brand-border',
    },
    {
      icon: Send,
      title: t.landing.f6Title,
      desc: t.landing.f6Desc,
      iconBg: 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-900',
    },
  ];

  return (
    <div className="min-h-screen bg-paper text-ink transition-colors duration-200">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 sm:h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo.png"
              alt="Ngwe Note"
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl border border-line object-contain bg-white flex-shrink-0"
            />
            <span className="font-serif-display text-base sm:text-lg font-semibold text-ink tracking-tight truncate">
              Ngwe Note
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <button
              id="btn-landing-lang-toggle"
              type="button"
              onClick={toggleLanguage}
              title={t.header.switchLanguage}
              aria-label={`${language === 'mm' ? 'MM' : 'EN'} — ${t.header.switchLanguage}`}
              className="flex h-9 items-center gap-1 sm:gap-1.5 rounded-xl border border-line bg-card px-2 sm:px-2.5 text-xs font-semibold text-ink hover:bg-muted-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/45 transition-colors cursor-pointer"
            >
              <Languages className="h-3.5 w-3.5 text-brand-text flex-shrink-0" />
              <span>{language === 'mm' ? 'MM' : 'EN'}</span>
            </button>

            {onToggleTheme && (
              <button
                id="btn-landing-theme-toggle"
                type="button"
                onClick={onToggleTheme}
                aria-label={resolvedTheme === 'dark' ? t.header.switchToLight : t.header.switchToDark}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-card text-muted hover:text-ink hover:bg-muted-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/45 transition-colors cursor-pointer"
              >
                {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            )}

            <Button
              id="btn-landing-nav-signin"
              variant="outline"
              size="sm"
              onClick={onSignIn}
              className="hidden sm:inline-flex"
            >
              {t.landing.signIn}
            </Button>

            <Button
              id="btn-landing-nav-signup"
              size="sm"
              onClick={onGetStarted}
              className="whitespace-nowrap px-2.5 sm:px-3"
            >
              {t.landing.getStarted}
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-14 pb-12 sm:pb-16 space-y-12 sm:space-y-20">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-4 sm:space-y-6">
            <Badge variant="brand" shape="pill" size="md" bordered>
              <Sparkles className="w-3.5 h-3.5" />
              {t.landing.badge}
            </Badge>

            <h1 className="font-serif-display text-2xl sm:text-4xl lg:text-[44px] font-semibold text-ink leading-[1.35] sm:leading-[1.25] tracking-tight">
              {t.landing.heroTitle}{' '}
              <span className="text-brand-text">{t.landing.heroHighlight}</span>
            </h1>

            <p className="text-sm sm:text-base text-muted leading-relaxed max-w-xl">
              {t.landing.heroSubtitle}
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
              <Button
                id="btn-landing-hero-get-started"
                size="lg"
                onClick={onGetStarted}
                rightIcon={<ArrowRight className="w-4 h-4" />}
                className="w-full sm:w-auto"
              >
                {t.landing.getStarted}
              </Button>
              <Button
                id="btn-landing-hero-signin"
                variant="outline"
                size="lg"
                onClick={onSignIn}
                className="w-full sm:w-auto"
              >
                {t.landing.signIn}
              </Button>
            </div>
          </div>

          {/* Right Editorial Product Preview */}
          <div className="lg:col-span-6">
            <Card padding="none" className="p-4 sm:p-6 bg-gradient-to-br from-brand-soft/40 via-card to-card space-y-4 sm:space-y-5">
              {/* Preview Top Balance */}
              <div className="flex items-start justify-between gap-2 sm:gap-3">
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                    {t.landing.previewBalanceLabel}
                  </span>
                  <p className="mt-1.5 font-serif-display text-xl sm:text-3xl font-semibold text-ink tabular-nums break-words">
                    Ks 2,485,000.00
                  </p>
                </div>
                <Badge variant="brand" shape="pill" bordered className="flex-shrink-0 whitespace-nowrap">
                  MMK · USD
                </Badge>
              </div>

              {/* Preview Income / Expense Pair */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <div className="rounded-xl border border-line bg-card p-3 sm:p-3.5 min-w-0">
                  <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-muted">
                    <span className="truncate">{t.landing.previewIncomeLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-success-text flex-shrink-0" />
                  </div>
                  <p className="mt-1.5 text-sm sm:text-lg font-bold text-success-text tabular-nums truncate">
                    +Ks 1,350,000
                  </p>
                </div>

                <div className="rounded-xl border border-line bg-card p-3 sm:p-3.5 min-w-0">
                  <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-muted">
                    <span className="truncate">{t.landing.previewExpenseLabel}</span>
                    <ArrowDownRight className="w-3.5 h-3.5 text-danger-text flex-shrink-0" />
                  </div>
                  <p className="mt-1.5 text-sm sm:text-lg font-bold text-danger-text tabular-nums truncate">
                    -Ks 425,000
                  </p>
                </div>
              </div>

              {/* Preview Budget & Goal Progress Bars */}
              <div className="space-y-3 pt-1">
                <div className="rounded-xl border border-line bg-card p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-ink">{t.landing.previewBudgetLabel}</span>
                    <span className="font-semibold text-brand-text tabular-nums">62%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted-surface overflow-hidden">
                    <div className="h-full w-[62%] rounded-full bg-brand" />
                  </div>
                </div>

                <div className="rounded-xl border border-line bg-card p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-ink">{t.landing.previewGoalLabel}</span>
                    <span className="font-semibold text-success-text tabular-nums">78%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted-surface overflow-hidden">
                    <div className="h-full w-[78%] rounded-full bg-emerald-500" />
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* Features Grid */}
        <section className="space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2.5">
            <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-ink">
              {t.landing.featuresHeading}
            </h2>
            <p className="text-sm text-muted leading-relaxed">
              {t.landing.featuresSubheading}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <Card key={feat.title} padding="md" className="space-y-3">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${feat.iconBg}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-ink">{feat.title}</h3>
                  <p className="text-xs text-muted leading-relaxed">{feat.desc}</p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Bottom CTA */}
        <section>
          <Card padding="none" className="p-5 sm:p-8 bg-gradient-to-r from-brand-soft/70 via-card to-brand-soft/40 text-center space-y-4">
            <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-ink">
              {t.landing.ctaTitle}
            </h2>
            <p className="text-xs sm:text-sm text-muted max-w-lg mx-auto leading-relaxed">
              {t.landing.ctaSubtitle}
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 pt-1">
              <Button
                id="btn-landing-bottom-get-started"
                size="lg"
                onClick={onGetStarted}
                rightIcon={<ArrowRight className="w-4 h-4" />}
                className="w-full sm:w-auto"
              >
                {t.landing.getStarted}
              </Button>
              <Button
                id="btn-landing-bottom-signin"
                variant="outline"
                size="lg"
                onClick={onSignIn}
                className="w-full sm:w-auto"
              >
                {t.landing.signIn}
              </Button>
            </div>
          </Card>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line py-6 px-4 text-center text-xs text-subtle">
        {t.landing.footerNote}
      </footer>
    </div>
  );
}
