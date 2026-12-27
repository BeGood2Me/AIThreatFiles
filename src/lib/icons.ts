import {
  Briefcase,
  Building2,
  GraduationCap,
  HeartPulse,
  Landmark,
  Menu,
  Moon,
  Plane,
  Search,
  ShoppingBasket,
  Smartphone,
  Sun,
  Users,
  X,
  Zap,
  type IconNode,
} from 'lucide';

export const ICONS = {
  landmark: Landmark,
  zap: Zap,
  'heart-pulse': HeartPulse,
  'shopping-basket': ShoppingBasket,
  plane: Plane,
  smartphone: Smartphone,
  briefcase: Briefcase,
  building: Building2,
  'graduation-cap': GraduationCap,
  users: Users,
  search: Search,
  menu: Menu,
  close: X,
  sun: Sun,
  moon: Moon,
} as const;

export type IconName = keyof typeof ICONS;

export function getIcon(name: IconName): IconNode {
  return ICONS[name];
}
