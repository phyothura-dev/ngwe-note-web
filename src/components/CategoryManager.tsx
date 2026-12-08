import React, { useState } from 'react';
import { Trash2, Edit3, Check, X, Plus, Folder } from 'lucide-react';
import { Category, CategoryType } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { Button, Input, ConfirmDialog, Card, EmptyState } from './ui';

interface CategoryManagerProps {
  categories: Category[];
  onAddCategory: (name: string, type: CategoryType) => Promise<void>;
  onRenameCategory: (id: string, name: string) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
  onShowToast: (message: string, type: 'success' | 'error') => void;
}

export default function CategoryManager({
  categories,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
  onShowToast,
}: CategoryManagerProps) {
  const { language, t } = useLanguage();
  // tab state
  const [activeType, setActiveType] = useState<CategoryType>('income');
  
  // new category state
  const [newCatName, setNewCatName] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  // edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // delete confirmation state
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // filtered categories
  const filteredCategories = categories.filter((cat) => cat.type === activeType);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) {
      onShowToast(t.records.fillRequired, 'error');
      return;
    }

    // check duplicate name
    const duplicate = categories.some(
      (cat) => cat.type === activeType && cat.name.toLowerCase() === newCatName.trim().toLowerCase()
    );
    if (duplicate) {
      onShowToast(t.categories.duplicateError, 'error');
      return;
    }

    setIsAdding(true);
    try {
      await onAddCategory(newCatName.trim(), activeType);
      onShowToast(t.categories.addSuccess, 'success');
      setNewCatName('');
    } catch {
      onShowToast(t.records.actionError, 'error');
    } finally {
      setIsAdding(false);
    }
  };

  const handleStartEdit = (cat: Category) => {
    setEditingId(cat.id);
    setEditingName(cat.name);
  };

  const handleSaveRename = async (id: string) => {
    if (!editingName.trim()) {
      onShowToast(t.records.fillRequired, 'error');
      return;
    }

    // check duplicate
    const duplicate = categories.some(
      (cat) => cat.id !== id && cat.type === activeType && cat.name.toLowerCase() === editingName.trim().toLowerCase()
    );
    if (duplicate) {
      onShowToast(t.categories.duplicateError, 'error');
      return;
    }

    setIsSavingEdit(true);
    try {
      await onRenameCategory(id, editingName.trim());
      onShowToast(t.categories.renameSuccess, 'success');
      setEditingId(null);
    } catch {
      onShowToast(t.records.actionError, 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    setIsDeleting(true);
    try {
      await onDeleteCategory(id);
      onShowToast(t.categories.deleteSuccess, 'success');
      setDeletingId(null);
    } catch {
      onShowToast(t.records.actionError, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* main card */}
      <Card padding="none" className="overflow-hidden p-4 sm:p-5">

        {/* toggle tabs */}
        <div className="flex border-b border-line mb-6">
          <button
            id="tab-income-categories"
            onClick={() => {
              setActiveType('income');
              setEditingId(null);
            }}
            className={`flex-1 sm:flex-initial pb-3 text-xs sm:text-sm font-medium border-b-2 px-3 sm:px-4 transition-all cursor-pointer text-center min-h-[40px] flex items-center justify-center ${
              activeType === 'income'
                ? 'border-brand text-brand-text font-semibold'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {t.dashboard.incomeLabel}
          </button>
          <button
            id="tab-expense-categories"
            onClick={() => {
              setActiveType('expense');
              setEditingId(null);
            }}
            className={`flex-1 sm:flex-initial pb-3 text-xs sm:text-sm font-medium border-b-2 px-3 sm:px-4 transition-all cursor-pointer text-center min-h-[40px] flex items-center justify-center ${
              activeType === 'expense'
                ? 'border-brand text-brand-text font-semibold'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {t.dashboard.expenseLabel}
          </button>
        </div>

        {/* Create Form */}
        <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 mb-6 max-w-lg">
          <Input
            id="category-input-name"
            type="text"
            required
            placeholder={t.categories.newCategoryPlaceholder}
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            containerClassName="flex-1"
          />
          <Button
            id="btn-add-category"
            type="submit"
            size="md"
            isLoading={isAdding}
            leftIcon={<Plus className="w-4 h-4" />}
            className="flex-shrink-0"
          >
            {isAdding ? t.common.saving : t.common.add}
          </Button>
        </form>

        {/* Categories List */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-subtle mb-3">
            {t.nav.categories}
          </h4>
          
          {filteredCategories.length === 0 ? (
            <EmptyState
              variant="embedded"
              tone="neutral"
              icon={<Folder className="w-6 h-6" />}
              title={t.categories.noCategories}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
              {filteredCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between p-3 sm:p-3.5 bg-muted-surface/60 border border-line rounded-xl transition-all"
                >
                  {editingId === cat.id ? (
                    <div className="flex items-center gap-2 w-full">
                      <Input
                        id={`input-rename-category-${cat.id}`}
                        size="sm"
                        type="text"
                        required
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        containerClassName="flex-1"
                        className="bg-card"
                      />
                      <Button
                        id={`btn-save-rename-${cat.id}`}
                        variant="ghost"
                        size="icon"
                        onClick={() => handleSaveRename(cat.id)}
                        disabled={isSavingEdit}
                        aria-label={t.common.save}
                        className="text-success-text hover:bg-emerald-50 dark:hover:bg-emerald-950/60"
                      >
                        <Check className="w-4 h-4" />
                      </Button>
                      <Button
                        id={`btn-cancel-rename-${cat.id}`}
                        variant="ghost"
                        size="icon"
                        onClick={() => setEditingId(null)}
                        aria-label={t.common.cancel}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm font-medium text-ink truncate pr-2">{cat.name}</span>
                      
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <Button
                          id={`btn-start-rename-${cat.id}`}
                          variant="ghost"
                          size="icon"
                          onClick={() => handleStartEdit(cat)}
                          title={t.common.edit}
                          aria-label={t.common.edit}
                          className="hover:text-brand-text"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          id={`btn-trigger-delete-${cat.id}`}
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeletingId(cat.id)}
                          title={t.common.delete}
                          aria-label={t.common.delete}
                          className="hover:text-danger-text hover:bg-danger-soft"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        id="delete-category-confirm-modal"
        isOpen={Boolean(deletingId)}
        onClose={() => setDeletingId(null)}
        onConfirm={() => deletingId && handleDeleteCategory(deletingId)}
        title={t.categories.deleteConfirm}
        description={language === 'mm' ? 'ဤခေါင်းစဉ်ကို ဖျက်ပစ်ပါမည်။' : 'This category will be permanently deleted.'}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        isLoading={isDeleting}
      />
    </div>
  );
}
