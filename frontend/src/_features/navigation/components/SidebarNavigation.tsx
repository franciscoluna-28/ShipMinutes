"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/src/components/ui/sidebar";
import { LayoutDashboard, Settings } from "lucide-react";

const NAV_ITEMS = [
  {
    id: "reports",
    label: "Reports",
    icon: LayoutDashboard,
    route: "/",
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    route: "/settings",
  },
] as const;

export function SidebarNavigation() {
  const pathname = usePathname();

  return (
    <SidebarGroup className="pt-1">
      <SidebarGroupLabel>Navigation</SidebarGroupLabel>
      <SidebarGroupContent className="mt-1.5">
        <SidebarMenu className="gap-1">
          {NAV_ITEMS.map((item) => (
            <SidebarMenuItem key={item.id}>
              <SidebarMenuButton
                asChild
                isActive={
                  item.route === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.route)
                }
                tooltip={item.label}
              >
                <Link href={item.route}>
                  <item.icon className="size-4" />
                  <span>{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
