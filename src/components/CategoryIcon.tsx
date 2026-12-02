import {
  Award,
  BookOpen,
  Briefcase,
  Car,
  Coffee,
  Coins,
  Gamepad2,
  Gift,
  HeartPulse,
  Home,
  Package,
  Plane,
  ShoppingBag,
  Smartphone,
  Sparkles,
  TrendingUp,
  Utensils,
  Zap,
} from 'lucide-react';
import type { CategoryColorKey, CategoryIconKey } from '../types/models';

const COLOR_STYLES: Record<CategoryColorKey, { bg: string; fg: string; bar: string }> = {
  orange: {
    bg: 'bg-orange-500/15 dark:bg-orange-400/20',
    fg: 'text-orange-600 dark:text-orange-300',
    bar: 'bg-orange-500',
  },
  blue: {
    bg: 'bg-blue-500/15 dark:bg-blue-400/20',
    fg: 'text-blue-600 dark:text-blue-300',
    bar: 'bg-blue-500',
  },
  pink: {
    bg: 'bg-pink-500/15 dark:bg-pink-400/20',
    fg: 'text-pink-600 dark:text-pink-300',
    bar: 'bg-pink-500',
  },
  indigo: {
    bg: 'bg-indigo-500/15 dark:bg-indigo-400/20',
    fg: 'text-indigo-600 dark:text-indigo-300',
    bar: 'bg-indigo-500',
  },
  teal: {
    bg: 'bg-teal-500/15 dark:bg-teal-400/20',
    fg: 'text-teal-600 dark:text-teal-300',
    bar: 'bg-teal-500',
  },
  purple: {
    bg: 'bg-purple-500/15 dark:bg-purple-400/20',
    fg: 'text-purple-600 dark:text-purple-300',
    bar: 'bg-purple-500',
  },
  rose: {
    bg: 'bg-rose-500/15 dark:bg-rose-400/20',
    fg: 'text-rose-600 dark:text-rose-300',
    bar: 'bg-rose-500',
  },
  cyan: {
    bg: 'bg-cyan-500/15 dark:bg-cyan-400/20',
    fg: 'text-cyan-600 dark:text-cyan-300',
    bar: 'bg-cyan-500',
  },
  amber: {
    bg: 'bg-amber-500/15 dark:bg-amber-400/20',
    fg: 'text-amber-600 dark:text-amber-300',
    bar: 'bg-amber-500',
  },
  slate: {
    bg: 'bg-slate-500/15 dark:bg-slate-400/20',
    fg: 'text-slate-600 dark:text-slate-300',
    bar: 'bg-slate-500',
  },
  emerald: {
    bg: 'bg-emerald-500/15 dark:bg-emerald-400/20',
    fg: 'text-emerald-600 dark:text-emerald-300',
    bar: 'bg-emerald-500',
  },
  violet: {
    bg: 'bg-violet-500/15 dark:bg-violet-400/20',
    fg: 'text-violet-600 dark:text-violet-300',
    bar: 'bg-violet-500',
  },
};

export function getCategoryColorStyle(color: CategoryColorKey) {
  return COLOR_STYLES[color] ?? COLOR_STYLES.slate;
}

export function renderIconSvg(icon: CategoryIconKey, className = 'w-5 h-5') {
  switch (icon) {
    case 'utensils':
      return <Utensils className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'shopping-bag':
      return <ShoppingBag className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'package':
      return <Package className={className} />;
    case 'gamepad-2':
      return <Gamepad2 className={className} />;
    case 'heart-pulse':
      return <HeartPulse className={className} />;
    case 'smartphone':
      return <Smartphone className={className} />;
    case 'gift':
      return <Gift className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'trending-up':
      return <TrendingUp className={className} />;
    case 'coins':
      return <Coins className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'book-open':
      return <BookOpen className={className} />;
    case 'plane':
      return <Plane className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'sparkles':
    default:
      return <Sparkles className={className} />;
  }
}

interface CategoryIconProps {
  icon: CategoryIconKey;
  color: CategoryColorKey;
  size?: 'sm' | 'md' | 'lg';
}

export function CategoryIcon({ icon, color, size = 'md' }: CategoryIconProps) {
  const styles = getCategoryColorStyle(color);
  const boxSize =
    size === 'sm' ? 'w-9 h-9 rounded-xl' : size === 'lg' ? 'w-11 h-11 rounded-2xl' : 'w-10 h-10 rounded-2xl';
  const svgSize = size === 'sm' ? 'w-[18px] h-[18px]' : 'w-5 h-5';

  return (
    <span className={`inline-flex shrink-0 items-center justify-center ${boxSize} ${styles.bg} ${styles.fg}`}>
      {renderIconSvg(icon, svgSize)}
    </span>
  );
}
