import {
  Droplets,
  Route,
  Waves,
  Lightbulb,
  Trash2,
  Sparkles,
  Building2,
  Zap,
  FileText,
  Landmark,
  ClipboardList,
} from 'lucide-react';

const ICON_MAP = {
  Droplets,
  Route,
  Waves,
  Lightbulb,
  Trash2,
  Sparkles,
  Building2,
  Zap,
  FileText,
  Landmark,
  ClipboardList,
};

export function CategoryIcon({ iconKey, className = 'h-5 w-5' }: { iconKey?: string; className?: string }) {
  const Icon = (iconKey && ICON_MAP[iconKey as keyof typeof ICON_MAP]) || ClipboardList;
  return <Icon className={className} />;
}
