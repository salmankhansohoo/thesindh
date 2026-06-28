import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  FileText,
  FolderOpen,
  Globe,
  Heart,
  Home,
  Image,
  Layers,
  Layout,
  Map,
  MessageCircle,
  Music,
  Newspaper,
  Palette,
  Settings,
  Star,
  Tag,
  Users,
  Video,
} from 'lucide-react';
import { resolveLucideIconName } from '@/lib/lucideIconUtils';

const CURATED_ICONS: Record<string, LucideIcon> = {
  'book-open': BookOpen,
  'file-text': FileText,
  'folder-open': FolderOpen,
  globe: Globe,
  heart: Heart,
  home: Home,
  image: Image,
  layers: Layers,
  layout: Layout,
  map: Map,
  'message-circle': MessageCircle,
  music: Music,
  newspaper: Newspaper,
  palette: Palette,
  settings: Settings,
  star: Star,
  tag: Tag,
  users: Users,
  video: Video,
};

export function getCuratedLucideIcon(name: string | null | undefined): LucideIcon | null {
  const resolved = resolveLucideIconName(name);
  if (!resolved) return null;
  return CURATED_ICONS[resolved] ?? null;
}
