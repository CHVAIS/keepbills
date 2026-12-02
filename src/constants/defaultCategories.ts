import type { AppSettings, Category, CategoryColorKey, CategoryIconKey } from '../types/models';

export const DEFAULT_SETTINGS: AppSettings = {
  monthlyBudgetCents: 0,
  theme: 'system',
  autoOpenKeypad: true,
  hideAmounts: false,
  lastBackupAt: null,
};

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'exp-food', name: '餐饮', type: 'expense', icon: 'utensils', color: 'orange', order: 1 },
  { id: 'exp-transport', name: '交通', type: 'expense', icon: 'car', color: 'blue', order: 2 },
  { id: 'exp-shopping', name: '购物', type: 'expense', icon: 'shopping-bag', color: 'pink', order: 3 },
  { id: 'exp-housing', name: '居住', type: 'expense', icon: 'home', color: 'indigo', order: 4 },
  { id: 'exp-daily', name: '日用', type: 'expense', icon: 'package', color: 'teal', order: 5 },
  { id: 'exp-fun', name: '娱乐', type: 'expense', icon: 'gamepad-2', color: 'purple', order: 6 },
  { id: 'exp-medical', name: '医疗', type: 'expense', icon: 'heart-pulse', color: 'rose', order: 7 },
  { id: 'exp-telecom', name: '通讯', type: 'expense', icon: 'smartphone', color: 'cyan', order: 8 },
  { id: 'exp-gift', name: '人情', type: 'expense', icon: 'gift', color: 'amber', order: 9 },
  { id: 'exp-other', name: '其他', type: 'expense', icon: 'sparkles', color: 'slate', order: 10 },

  { id: 'inc-salary', name: '工资', type: 'income', icon: 'briefcase', color: 'emerald', order: 1 },
  { id: 'inc-bonus', name: '奖金', type: 'income', icon: 'award', color: 'amber', order: 2 },
  { id: 'inc-invest', name: '理财', type: 'income', icon: 'trending-up', color: 'blue', order: 3 },
  { id: 'inc-other', name: '其他收入', type: 'income', icon: 'coins', color: 'teal', order: 4 },
];

export const CATEGORY_ICON_POOL: { key: CategoryIconKey; label: string }[] = [
  { key: 'utensils', label: '餐饮' },
  { key: 'coffee', label: '饮品' },
  { key: 'car', label: '交通' },
  { key: 'shopping-bag', label: '购物' },
  { key: 'home', label: '居住' },
  { key: 'package', label: '日用' },
  { key: 'gamepad-2', label: '娱乐' },
  { key: 'heart-pulse', label: '医疗' },
  { key: 'smartphone', label: '通讯' },
  { key: 'gift', label: '人情' },
  { key: 'book-open', label: '学习' },
  { key: 'plane', label: '旅行' },
  { key: 'zap', label: '水电' },
  { key: 'briefcase', label: '工作' },
  { key: 'award', label: '奖金' },
  { key: 'trending-up', label: '理财' },
  { key: 'coins', label: '资金' },
  { key: 'sparkles', label: '其他' },
];

export const CATEGORY_COLOR_POOL: { key: CategoryColorKey; label: string }[] = [
  { key: 'orange', label: '橙' },
  { key: 'blue', label: '蓝' },
  { key: 'emerald', label: '绿' },
  { key: 'pink', label: '粉' },
  { key: 'indigo', label: '靛' },
  { key: 'teal', label: '青' },
  { key: 'purple', label: '紫' },
  { key: 'rose', label: '红' },
  { key: 'cyan', label: '天蓝' },
  { key: 'amber', label: '琥珀' },
  { key: 'violet', label: '堇紫' },
  { key: 'slate', label: '灰' },
];
