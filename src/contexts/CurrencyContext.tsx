import React, { createContext, use, useState, useMemo, useCallback } from 'react';
import type { UserProfile } from '../types';
import {
  CurrencyCode,
  DEFAULT_EXCHANGE_RATES,
  normalizeCurrencyCode,
  getCurrencySymbol,
  mergeExchangeRates,
  convertCurrencyAmount,
} from '../utils/currency';

const DISPLAY_CURRENCY_STORAGE_KEY = 'smartwallet-display-currency';

interface CurrencyContextValue {
  baseCurrency: CurrencyCode;
  displayCurrency: CurrencyCode;
  setDisplayCurrency: (code: CurrencyCode) => void;
  currencySymbol: string;
  baseCurrencySymbol: string;
  exchangeRates: Record<CurrencyCode, number>;
  convertFromBase: (amount: number) => number;
  formatAmount: (
    amountInBase: number,
    options?: { minimumFractionDigits?: number; maximumFractionDigits?: number }
  ) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);

export function CurrencyProvider({
  profile,
  children,
}: {
  profile: UserProfile | null;
  children: React.ReactNode;
}) {
  const baseCurrency = useMemo(
    () => normalizeCurrencyCode(profile?.currency),
    [profile?.currency]
  );

  const exchangeRates = useMemo(
    () => mergeExchangeRates(profile?.exchangeRates),
    [profile?.exchangeRates]
  );

  const [explicitDisplayCurrency, setExplicitDisplayCurrency] = useState<CurrencyCode | null>(() => {
    try {
      const saved = localStorage.getItem(DISPLAY_CURRENCY_STORAGE_KEY);
      if (saved) return normalizeCurrencyCode(saved);
    } catch {
      // ignore storage errors
    }
    return null;
  });

  const displayCurrency = explicitDisplayCurrency ?? baseCurrency;

  const setDisplayCurrency = useCallback((code: CurrencyCode) => {
    const normalized = normalizeCurrencyCode(code);
    setExplicitDisplayCurrency(normalized);
    try {
      localStorage.setItem(DISPLAY_CURRENCY_STORAGE_KEY, normalized);
    } catch {
      // ignore storage errors
    }
  }, []);

  const currencySymbol = getCurrencySymbol(displayCurrency);
  const baseCurrencySymbol = getCurrencySymbol(baseCurrency);

  const convertFromBase = useCallback(
    (amount: number) => convertCurrencyAmount(amount, baseCurrency, displayCurrency, exchangeRates),
    [baseCurrency, displayCurrency, exchangeRates]
  );

  const formatAmount = useCallback(
    (
      amountInBase: number,
      options?: { minimumFractionDigits?: number; maximumFractionDigits?: number }
    ) => {
      const converted = convertFromBase(amountInBase);
      const minDigits = options?.minimumFractionDigits ?? (displayCurrency === 'MMK' ? 2 : 2);
      const maxDigits = options?.maximumFractionDigits ?? 2;
      return `${currencySymbol}${converted.toLocaleString(undefined, {
        minimumFractionDigits: minDigits,
        maximumFractionDigits: maxDigits,
      })}`;
    },
    [convertFromBase, currencySymbol, displayCurrency]
  );

  const value = useMemo<CurrencyContextValue>(
    () => ({
      baseCurrency,
      displayCurrency,
      setDisplayCurrency,
      currencySymbol,
      baseCurrencySymbol,
      exchangeRates: exchangeRates ?? DEFAULT_EXCHANGE_RATES,
      convertFromBase,
      formatAmount,
    }),
    [
      baseCurrency,
      displayCurrency,
      setDisplayCurrency,
      currencySymbol,
      baseCurrencySymbol,
      exchangeRates,
      convertFromBase,
      formatAmount,
    ]
  );

  return <CurrencyContext value={value}>{children}</CurrencyContext>;
}

export function useCurrency(): CurrencyContextValue {
  const ctx = use(CurrencyContext);
  if (!ctx) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return ctx;
}
