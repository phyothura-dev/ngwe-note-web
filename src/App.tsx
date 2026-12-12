import { useState, useEffect, useCallback, useMemo } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from './lib/firebase';
import { useUserData } from './hooks/useUserData';
import { usePWA } from './hooks/usePWA';
import { useTheme } from './hooks/useTheme';
import { clearCachedPrefix } from './hooks/useCachedState';
import { useLanguage } from './contexts/LanguageContext';
import { CurrencyProvider } from './contexts/CurrencyContext';

// layout & routing components
import Auth from './components/Auth';
import LandingPage from './components/LandingPage';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import MobileBottomNav from './components/MobileBottomNav';
import QuickAddSheet from './components/QuickAddSheet';
import { ToastContainer, Toast } from './components/Toast';
import { Plus } from 'lucide-react';
import { LoadingState, ErrorState, Button, ErrorBoundary } from './components/ui';
import AppRoutes from './routes/AppRoutes';
import { isValidRouteId, getRouteTitle, type RouteId } from './routes/routeConfig';

import { isDateInCurrentMonth } from './utils/finance';

function parseHashRoute(): { route: RouteId; isNotFound: boolean } {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  if (hash) {
    if (isValidRouteId(hash)) return { route: hash, isNotFound: false };
    return { route: 'dashboard', isNotFound: true };
  }
  const tabParam = new URLSearchParams(window.location.search).get('tab')?.trim();
  if (tabParam) {
    if (isValidRouteId(tabParam)) return { route: tabParam, isNotFound: false };
    return { route: 'dashboard', isNotFound: true };
  }
  return { route: 'dashboard', isNotFound: false };
}

export default function App() {
  const { t } = useLanguage();
  // auth state
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [unauthView, setUnauthView] = useState<'landing' | 'signin' | 'signup'>(() => {
    try {
      if (window.matchMedia('(display-mode: standalone)').matches) {
        return 'signin';
      }
    } catch {
      // ignore matchMedia errors
    }
    return 'landing';
  });

  // navigation state synced with URL hash (#/dashboard, #/budgets, etc.)
  const [routeState, setRouteState] = useState<{ route: RouteId; isNotFound: boolean }>(parseHashRoute);
  const currentRoute = routeState.route;
  const isNotFoundRoute = routeState.isNotFound;

  const navigateTo = useCallback((route: RouteId) => {
    setRouteState({ route, isNotFound: false });
    if (window.location.hash !== `#/${route}`) {
      window.location.hash = `#/${route}`;
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRouteState(parseHashRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('smartwallet-sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const toggleSidebarCollapsed = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('smartwallet-sidebar-collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // pwa state
  const { isInstallable, isOnline, isUpdateAvailable, installApp, updateApp } = usePWA();

  // theme state
  const { theme, resolvedTheme, setTheme, toggleTheme } = useTheme();

  // toast state
  const [toasts, setToasts] = useState<Toast[]>([]);

  // mobile quick-add sheet state
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddType, setQuickAddType] = useState<'income' | 'expense'>('expense');

  const handleShowToast = useCallback(
    (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'success') => {
      const id = Date.now().toString() + Math.random().toString(36).substring(2, 9);
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  const handleCloseToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // auth listener
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });

    return () => unsubAuth();
  }, []);

  // user data hook
  const {
    profile,
    categories,
    wallets,
    transfers,
    incomes,
    expenses,
    loans,
    budgets,
    recurring,
    savingsGoals,
    dataLoading,
    dbError,
    handleAddIncome,
    handleEditIncome,
    handleDeleteIncome,
    handleBatchDeleteIncomes,
    handleAddExpense,
    handleEditExpense,
    handleDeleteExpense,
    handleBatchDeleteExpenses,
    handleAddCategory,
    handleRenameCategory,
    handleDeleteCategory,
    handleAddWallet,
    handleEditWallet,
    handleDeleteWallet,
    handleAddTransfer,
    handleDeleteTransfer,
    handleUpdateProfile,
    handleAddLoan,
    handleEditLoan,
    handleDeleteLoan,
    handleAddLoanRepayment,
    handleDeleteLoanRepayment,
    handleAddBudget,
    handleEditBudget,
    handleDeleteBudget,
    handleAddRecurring,
    handleEditRecurring,
    handleDeleteRecurring,
    handleRecordRecurringNow,
    handleRecordAllDueRecurring,
    handleAddSavingsGoal,
    handleEditSavingsGoal,
    handleDeleteSavingsGoal,
    handleAddSavingsContribution,
  } = useUserData(user);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      clearCachedPrefix();
      handleShowToast(t.app.signOutSuccess, 'info');
      navigateTo('dashboard');
    } catch {
      handleShowToast(t.app.signOutError, 'error');
    }
  };

  // current month income and expense
  const currentMonthTotals = useMemo(() => {
    const income = incomes
      .filter((inc) => isDateInCurrentMonth(inc.date))
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const expense = expenses
      .filter((exp) => isDateInCurrentMonth(exp.date))
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    return { income, expense };
  }, [incomes, expenses]);

  // unified initial loading (auth + initial firestore sync)
  if (authLoading || (user && dataLoading)) {
    return (
      <LoadingState
        fullScreen
        message={authLoading ? t.app.loadingSession : t.app.loadingData}
      />
    );
  }

  // unauthenticated view
  if (!user) {
    if (unauthView === 'landing') {
      return (
        <>
          <title>Ngwe Note — Personal Finance Tracker</title>
          <LandingPage
            onGetStarted={() => setUnauthView('signup')}
            onSignIn={() => setUnauthView('signin')}
            resolvedTheme={resolvedTheme}
            onToggleTheme={toggleTheme}
          />
          <ToastContainer toasts={toasts} onClose={handleCloseToast} />
        </>
      );
    }

    return (
      <>
        <title>{unauthView === 'signup' ? 'Sign Up — Ngwe Note' : 'Sign In — Ngwe Note'}</title>
        <Auth
          key={unauthView}
          initialMode={unauthView}
          onBackToLanding={() => setUnauthView('landing')}
          onShowToast={handleShowToast}
        />
        <ToastContainer toasts={toasts} onClose={handleCloseToast} />
      </>
    );
  }

  // database error view
  if (dbError) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6 md:p-12 transition-colors">
        <ErrorState
          title={t.app.dbErrorTitle}
          description={t.app.dbErrorSubtitle}
          onRetry={() => window.location.reload()}
          retryLabel={t.app.reloadBtn}
          secondaryAction={
            <Button variant="outline" onClick={handleSignOut}>
              {t.app.signOutBtn}
            </Button>
          }
          details={
            <div className="space-y-4">
              <div className="p-4 bg-danger-soft border border-danger-border rounded-xl space-y-2">
                <p className="text-xs font-semibold text-danger-text flex items-center gap-1.5">
                  Firestore error code:{' '}
                  <code className="bg-danger-soft px-1.5 py-0.5 rounded font-mono text-xs">
                    {dbError.code}
                  </code>
                </p>
                <p className="text-xs text-danger-text leading-relaxed font-mono whitespace-pre-wrap break-all">
                  {dbError.message}
                </p>
                {dbError.path && (
                  <p className="text-[11px] text-muted">
                    Attempted path:{' '}
                    <code className="bg-muted-surface px-1.5 py-0.5 rounded font-mono text-xs text-ink">
                      {dbError.path}
                    </code>
                  </p>
                )}
              </div>
              <div className="space-y-2 text-xs text-muted leading-relaxed">
                <p>
                  • Verify Cloud Firestore is initialized in{' '}
                  <a
                    href={`https://console.firebase.google.com/project/${auth.app.options.projectId}/firestore`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand-text hover:underline font-semibold"
                  >
                    Firebase Console
                  </a>
                  .
                </p>
                <p>
                  • Ensure Firestore Security Rules are deployed for{' '}
                  <code className="bg-muted-surface px-1 py-0.5 rounded font-mono text-ink">
                    {auth.app.options.projectId}/(default)
                  </code>
                  .
                </p>
              </div>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <CurrencyProvider profile={profile}>
      <title>{`${getRouteTitle(currentRoute, t)} — NgweNote`}</title>
      <div className="flex h-dvh w-full overflow-hidden bg-paper transition-colors duration-200">
      {/* Toast notifications */}
      <ToastContainer toasts={toasts} onClose={handleCloseToast} />

      {/* Desktop Sidebar navigation */}
      <Sidebar
        currentRoute={currentRoute}
        onNavigate={navigateTo}
        profile={profile}
        onSignOut={handleSignOut}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapsed}
        isInstallable={isInstallable}
        onInstallApp={installApp}
      />

      {/* Main content frame */}
      <div className="flex flex-1 flex-col overflow-hidden min-w-0 relative">
        <Header
          currentRoute={currentRoute}
          profile={profile}
          totalIncomeForMonth={currentMonthTotals.income}
          totalExpenseForMonth={currentMonthTotals.expense}
          isInstallable={isInstallable}
          onInstallApp={installApp}
          isOnline={isOnline}
          isUpdateAvailable={isUpdateAvailable}
          onUpdateApp={updateApp}
          resolvedTheme={resolvedTheme}
          onToggleTheme={toggleTheme}
        />

        {/* Scrollable layout sandbox (pb-24 on mobile for Bottom Navigation Bar) */}
        <main className="flex-1 overflow-y-auto px-4 pt-4 pb-24 md:px-8 md:pt-8 lg:pb-8 scrollbar-thin">
          <div className="mx-auto w-full max-w-7xl">
            <ErrorBoundary retryLabel={t.app.reloadBtn}>
              <AppRoutes
              currentRoute={currentRoute}
              isNotFound={isNotFoundRoute}
              onNavigate={navigateTo}
              profile={profile}
              categories={categories}
              wallets={wallets}
              transfers={transfers}
              incomes={incomes}
              expenses={expenses}
              loans={loans}
              budgets={budgets}
              recurring={recurring}
              savingsGoals={savingsGoals}
              theme={theme}
              resolvedTheme={resolvedTheme}
              onChangeTheme={setTheme}
              onShowToast={handleShowToast}
              onAddIncome={handleAddIncome}
              onEditIncome={handleEditIncome}
              onDeleteIncome={handleDeleteIncome}
              onBatchDeleteIncomes={handleBatchDeleteIncomes}
              onAddExpense={handleAddExpense}
              onEditExpense={handleEditExpense}
              onDeleteExpense={handleDeleteExpense}
              onBatchDeleteExpenses={handleBatchDeleteExpenses}
              onAddCategory={handleAddCategory}
              onRenameCategory={handleRenameCategory}
              onDeleteCategory={handleDeleteCategory}
              onAddWallet={handleAddWallet}
              onEditWallet={handleEditWallet}
              onDeleteWallet={handleDeleteWallet}
              onAddTransfer={handleAddTransfer}
              onDeleteTransfer={handleDeleteTransfer}
              onUpdateProfile={handleUpdateProfile}
              onAddLoan={handleAddLoan}
              onEditLoan={handleEditLoan}
              onDeleteLoan={handleDeleteLoan}
              onAddLoanRepayment={handleAddLoanRepayment}
              onDeleteLoanRepayment={handleDeleteLoanRepayment}
              onAddBudget={handleAddBudget}
              onEditBudget={handleEditBudget}
              onDeleteBudget={handleDeleteBudget}
              onAddRecurring={handleAddRecurring}
              onEditRecurring={handleEditRecurring}
              onDeleteRecurring={handleDeleteRecurring}
              onRecordRecurringNow={handleRecordRecurringNow}
              onRecordAllDueRecurring={handleRecordAllDueRecurring}
              onAddSavingsGoal={handleAddSavingsGoal}
              onEditSavingsGoal={handleEditSavingsGoal}
              onDeleteSavingsGoal={handleDeleteSavingsGoal}
              onAddSavingsContribution={handleAddSavingsContribution}
              onOpenQuickAdd={(type) => {
                setQuickAddType(type);
                setQuickAddOpen(true);
              }}
            />
            </ErrorBoundary>
          </div>
        </main>

        {/* Mobile Thumb-Zone Floating Quick-Add Button */}
        <button
          id="btn-mobile-fab-quick-add"
          type="button"
          onClick={() => {
            setQuickAddType('expense');
            setQuickAddOpen(true);
          }}
          aria-label={t.records.addExpense}
          className="fixed bottom-20 right-4 z-30 lg:hidden flex h-13 w-13 items-center justify-center rounded-2xl bg-brand hover:bg-brand-hover text-white shadow-lg shadow-brand/25 active:scale-95 transition-all cursor-pointer"
        >
          <Plus className="h-6 w-6" />
        </button>

        {/* Mobile Quick-Add Bottom Sheet */}
        <QuickAddSheet
          isOpen={quickAddOpen}
          initialType={quickAddType}
          onClose={() => setQuickAddOpen(false)}
          categories={categories}
          wallets={wallets}
          onAddIncome={handleAddIncome}
          onAddExpense={handleAddExpense}
          onShowToast={handleShowToast}
        />

        {/* Mobile App Style Bottom Navigation Bar */}
        <MobileBottomNav
          currentRoute={currentRoute}
          onNavigate={navigateTo}
          profile={profile}
          isInstallable={isInstallable}
          onInstallApp={installApp}
          onSignOut={handleSignOut}
        />
      </div>
    </div>
    </CurrencyProvider>
  );
}
