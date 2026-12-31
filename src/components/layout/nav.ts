import {
  Activity,
  FolderKanban,
  LayoutDashboard,
  Library,
  Palette,
  Plug,
  Receipt,
  ScrollText,
  Settings,
  SquareCheckBig,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  countKey?: "projects" | "approvals" | "invoices";
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/", label: "Overview", icon: LayoutDashboard },
      { href: "/projects", label: "Projects", icon: FolderKanban, countKey: "projects" },
      { href: "/approvals", label: "Approvals", icon: SquareCheckBig, countKey: "approvals" },
      { href: "/vault", label: "Vault", icon: Library },
    ],
  },
  {
    label: "Usage & Billing",
    items: [
      { href: "/usage", label: "Usage", icon: Activity },
      { href: "/invoices", label: "Invoices", icon: Receipt, countKey: "invoices" },
    ],
  },
  {
    label: "Admin",
    items: [
      { href: "/team", label: "Team", icon: Users },
      { href: "/audit-log", label: "Audit Log", icon: ScrollText },
      { href: "/integrations", label: "Integrations", icon: Plug },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export const DESIGN_SYSTEM_ITEM: NavItem = {
  href: "/design-system",
  label: "Design System",
  icon: Palette,
};

export const ALL_NAV_ITEMS: NavItem[] = [...NAV_GROUPS.flatMap((group) => group.items), DESIGN_SYSTEM_ITEM];

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function navLabelForPath(pathname: string): string {
  if (pathname === "/") return "Overview";
  const exact = ALL_NAV_ITEMS.find((item) => isActivePath(pathname, item.href));
  if (exact) return exact.label;
  if (pathname === "/login") return "Sign in";
  if (pathname === "/signup") return "Create workspace";
  return "Workspace";
}
