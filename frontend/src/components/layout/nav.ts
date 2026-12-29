import {
  LayoutDashboard,
  Cpu,
  GitCompareArrows,
  History,
  BookOpen,
  Bot,
  FileText,
  ScrollText,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type AppNavItem = {
  label: string;
  path: string;
  icon: LucideIcon;
  description: string;
};

export const navItems: AppNavItem[] = [
  { label: "Dashboard", path: "/", icon: LayoutDashboard, description: "Overview and quick access" },
  { label: "Simulator", path: "/simulator", icon: Cpu, description: "Run scheduling simulations" },
  { label: "Compare", path: "/compare", icon: GitCompareArrows, description: "Compare algorithms side by side" },
  { label: "History", path: "/history", icon: History, description: "Review past simulations" },
  { label: "Learning Center", path: "/learn", icon: BookOpen, description: "Understand scheduling concepts" },
  { label: "AI Assistant", path: "/assistant", icon: Bot, description: "Get guided explanations" },
  { label: "Reports", path: "/reports", icon: FileText, description: "Export and review reports" },
  { label: "Documentation", path: "/docs", icon: ScrollText, description: "Project and API reference" },
];
