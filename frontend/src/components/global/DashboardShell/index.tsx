"use client";

import Image from "next/image";
import Link from "next/link";
import LogoImage from "@/public/logo.png";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from "@/src/components/ui/sidebar";
import { TooltipProvider } from "@/src/components/ui/tooltip";
import { SidebarNavigation } from "@/src/_features/navigation/components/SidebarNavigation";
import { SignOutButton } from "@/src/_features/auth/components/SignOutButton";
import { ScrollContainerProvider } from "@/src/components/global/ScrollContainer";
import { SampleBanner } from "@/src/components/global/SampleBanner";
import { BRAND } from "@/src/shared/constants";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider delayDuration={0}>
      <SidebarProvider defaultOpen={true}>
        <Sidebar collapsible="icon">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton size="lg" asChild>
                  <Link href="/">
                    <div className="flex aspect-square size-8 items-center justify-center rounded-lg">
                      <Image
                        src={LogoImage}
                        alt={BRAND.logoAlt}
                        width={28}
                        height={28}
                      />
                    </div>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold">
                        {BRAND.name}
                      </span>
                    </div>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
          <SidebarContent>
            <SidebarNavigation />
          </SidebarContent>
        </Sidebar>
        <SidebarInset className="flex h-svh flex-col overflow-hidden">
          <SampleBanner />
          <header className="flex h-12 shrink-0 items-center gap-2 border-b bg-background/50 px-4">
            <SidebarTrigger className="-ml-1" />
            <div className="ml-auto">
              <SignOutButton />
            </div>
          </header>
          <ScrollContainerProvider>{children}</ScrollContainerProvider>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
