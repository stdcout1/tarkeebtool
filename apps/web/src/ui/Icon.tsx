import {
  ArrowLeft,
  ArrowRight,
  Book,
  Brackets,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  CircleUserRound,
  Download,
  Ellipsis,
  Eraser,
  GitFork,
  Info,
  Library,
  LogOut,
  type LucideIcon,
  type LucideProps,
  Megaphone,
  MousePointer2,
  NotebookPen,
  PanelBottomOpen,
  Plus,
  Redo2,
  Scissors,
  Search,
  Settings,
  Spline,
  SquareDashed,
  Undo2,
  X,
} from 'lucide-react';

/** App icon names → Lucide icons (https://lucide.dev). Add new icons here, not inline. */
const icons = {
  select: MousePointer2,
  split: Scissors,
  group: Brackets,
  relate: Spline,
  implicit: SquareDashed,
  inspector: PanelBottomOpen,
  alternatives: GitFork,
  erase: Eraser,
  undo: Undo2,
  redo: Redo2,
  prev: ChevronLeft,
  next: ChevronRight,
  chevronDown: ChevronDown,
  notes: NotebookPen,
  vocab: Book,
  check: Check,
  close: X,
  info: Info,
  settings: Settings,
  search: Search,
  plus: Plus,
  back: ArrowLeft,
  download: Download,
  collapse: ChevronsDownUp,
  expand: ChevronsUpDown,
  library: Library,
  account: CircleUserRound,
  signOut: LogOut,
  forward: ArrowRight,
  news: Megaphone,
  more: Ellipsis,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

/** Decorative icon (aria-hidden); the control it sits in carries the label. */
export function Icon({
  name,
  size = 18,
  strokeWidth = 1.75,
  ...rest
}: { name: IconName; size?: number } & Omit<LucideProps, 'ref'>) {
  const Glyph = icons[name];
  return <Glyph aria-hidden="true" size={size} strokeWidth={strokeWidth} {...rest} />;
}
