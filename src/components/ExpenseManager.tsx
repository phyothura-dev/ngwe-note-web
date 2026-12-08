import React from 'react';
import { Expense, Category, UserProfile, Wallet } from '../types';
import TransactionRecordManager from './TransactionRecordManager';

interface ExpenseManagerProps {
  expenses: Expense[];
  categories: Category[];
  wallets?: Wallet[];
  profile?: UserProfile | null;
  onAddExpense: (data: Omit<Expense, 'id' | 'createdAt'>) => Promise<void>;
  onEditExpense: (id: string, data: Omit<Expense, 'id' | 'createdAt'>) => Promise<void>;
  onDeleteExpense: (id: string) => Promise<void>;
  onBatchDeleteExpenses?: (ids: string[]) => Promise<void>;
  onShowToast: (message: string, type: 'success' | 'error') => void;
}

const EMPTY_WALLETS: Wallet[] = [];

export default function ExpenseManager({
  expenses,
  categories,
  wallets = EMPTY_WALLETS,
  profile,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
  onBatchDeleteExpenses,
  onShowToast,
}: ExpenseManagerProps) {
  return (
    <TransactionRecordManager
      type="expense"
      items={expenses}
      categories={categories}
      wallets={wallets}
      profile={profile}
      onAddItem={onAddExpense}
      onEditItem={onEditExpense}
      onDeleteItem={onDeleteExpense}
      onBatchDeleteItems={onBatchDeleteExpenses}
      onShowToast={onShowToast}
    />
  );
}
