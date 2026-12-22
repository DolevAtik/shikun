import type { Permission } from "@moch/contracts";
import {
  LayoutDashboard,
  FileText,
  MessagesSquare,
  MapPinned,
  Users,
  CalendarDays,
  GraduationCap,
  Briefcase,
  Wrench,
  Images,
  Bell,
  BarChart3,
  House,
  Shield,
  ScrollText,
  Target,
  Puzzle,
  type LucideIcon,
} from "lucide-react";

export type NavSectionId =
  | "dashboard"
  | "home"
  | "monthTheme"
  | "content"
  | "community"
  | "districts"
  | "employees"
  | "quests"
  | "events"
  | "learning"
  | "careers"
  | "services"
  | "media"
  | "notifications"
  | "analytics"
  | "permissions"
  | "audit";

export interface NavItem {
  id: NavSectionId;
  href: string;
  icon: LucideIcon;
  /** Any of these is enough. Empty = anyone with `admin:access`. */
  permissions: readonly Permission[];
}

/**
 * The sidebar registry. One source of truth for links, icons, breadcrumbs, and
 * permission filtering — the server filters before the client ever sees a section
 * it cannot open, so the menu is not a leak of the permission matrix.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { id: "dashboard", href: "/", icon: LayoutDashboard, permissions: [] },
  // What employees see first: section order, and the numbers, projects and
  // weekly summary those sections show. The API gate is `feeds:manage`.
  { id: "home", href: "/home-screen", icon: House, permissions: ["feeds:manage"] },
  // The monthly theme: content editors, HR and admins (`theme:manage`).
  { id: "monthTheme", href: "/month-theme", icon: Puzzle, permissions: ["theme:manage"] },
  { id: "content", href: "/content", icon: FileText, permissions: ["content:edit", "content:manage"] },
  // Moderation is Ministry-wide, so it needs `content:manage` — the same people
  // the employee app lets delete any comment.
  { id: "community", href: "/community", icon: MessagesSquare, permissions: ["content:manage"] },
  // Open to any console user: the districts overview is general org context
  // (the same counts the Dashboard shows), and the API gate matches — admin:access.
  { id: "districts", href: "/districts", icon: MapPinned, permissions: [] },
  { id: "employees", href: "/employees", icon: Users, permissions: ["users:manage"] },
  // A manager sets their own department's reward; HR and admins set any.
  { id: "quests", href: "/quests", icon: Target, permissions: ["quests:manage"] },
  { id: "events", href: "/events", icon: CalendarDays, permissions: ["content:edit", "content:manage"] },
  {
    id: "learning",
    href: "/learning",
    icon: GraduationCap,
    permissions: ["content:edit", "content:manage"],
  },
  { id: "careers", href: "/careers", icon: Briefcase, permissions: ["content:edit", "content:manage"] },
  { id: "services", href: "/services", icon: Wrench, permissions: ["feeds:manage"] },
  // Uploading goes through `/media/presign`, which needs `content:publish`.
  { id: "media", href: "/media", icon: Images, permissions: ["content:publish"] },
  {
    id: "notifications",
    href: "/notifications",
    icon: Bell,
    permissions: ["content:manage", "content:publish"],
  },
  { id: "analytics", href: "/analytics", icon: BarChart3, permissions: ["analytics:view"] },
  { id: "permissions", href: "/permissions", icon: Shield, permissions: ["users:manage"] },
  { id: "audit", href: "/audit", icon: ScrollText, permissions: ["analytics:view"] },
] as const;

export function visibleNav(permissions: readonly Permission[]): NavItem[] {
  return NAV_ITEMS.filter((item) => {
    if (item.permissions.length === 0) return true;
    return item.permissions.some((permission) => permissions.includes(permission));
  });
}

/** Match a pathname (without locale) to the deepest nav item that owns it. */
export function navForPath(pathname: string): NavItem | undefined {
  const cleaned = pathname.replace(/^\/(he|en)(?=\/|$)/, "") || "/";
  const ranked = [...NAV_ITEMS].sort((a, b) => b.href.length - a.href.length);
  return ranked.find((item) =>
    item.href === "/" ? cleaned === "/" : cleaned === item.href || cleaned.startsWith(`${item.href}/`),
  );
}
