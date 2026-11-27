// Supabase data access. Every query is explicitly scoped to the signed-in
// user's id; RLS (supabase/schema.sql) enforces the same rule server-side.
import { supabase } from './supabase';

// --- Row <-> app-shape mappers -------------------------------------------
// App category: { id, name, emoji, color, bgTint, allocated, priority, isCustom }
const toCategory = (row) => ({
  id: row.category_key,
  name: row.name,
  emoji: row.emoji,
  color: row.color,
  bgTint: row.color ? `${row.color}1a` : 'rgba(107, 114, 128, 0.1)',
  allocated: Number(row.allocated),
  priority: row.priority,
  isCustom: row.is_custom,
});

const toBudgetRow = (userId, cat, period) => ({
  user_id: userId,
  category_key: cat.id,
  name: cat.name,
  emoji: cat.emoji ?? null,
  color: cat.color ?? null,
  allocated: cat.allocated || 0,
  priority: cat.priority || 'MEDIUM',
  period,
  is_custom: !!cat.isCustom,
});

// App expense: { id, amount, categoryId, description, date }
const toExpense = (row) => ({
  id: row.id,
  amount: Number(row.amount),
  categoryId: row.category_key,
  description: row.description ?? '',
  date: row.occurred_on,
});

const check = ({ data, error }) => {
  if (error) throw error;
  return data;
};

// --- Reads ----------------------------------------------------------------
export async function loadUserData(userId) {
  const [budgets, transactions] = await Promise.all([
    supabase.from('budgets').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
  ]);
  const budgetRows = check(budgets);
  const txRows = check(transactions);

  return {
    categories: budgetRows.map(toCategory),
    budgetPeriod: budgetRows[0]?.period ?? 'monthly',
    totalBudget: budgetRows.reduce((sum, r) => sum + Number(r.allocated), 0),
    expenses: txRows.map(toExpense),
    isOnboarded: budgetRows.length > 0,
  };
}

// --- Budgets --------------------------------------------------------------
// Upserts the given categories and deletes any previously-saved ones that are
// no longer present (removedKeys).
export async function saveBudgets(userId, categories, period, removedKeys = []) {
  const rows = categories.map((c) => toBudgetRow(userId, c, period));
  check(await supabase.from('budgets').upsert(rows, { onConflict: 'user_id,category_key' }));

  if (removedKeys.length > 0) {
    check(
      await supabase.from('budgets').delete().eq('user_id', userId).in('category_key', removedKeys)
    );
  }
}

// --- Transactions ---------------------------------------------------------
export async function addTransaction(userId, { amount, categoryId, description, date }) {
  const data = check(
    await supabase
      .from('transactions')
      .insert({
        user_id: userId,
        category_key: categoryId,
        amount,
        description: description || null,
        occurred_on: date,
      })
      .select()
      .single()
  );
  return toExpense(data);
}

export async function deleteTransaction(userId, id) {
  check(await supabase.from('transactions').delete().eq('user_id', userId).eq('id', id));
}

// --- Reset ----------------------------------------------------------------
export async function deleteAllUserData(userId) {
  check(await supabase.from('transactions').delete().eq('user_id', userId));
  check(await supabase.from('budgets').delete().eq('user_id', userId));
}
