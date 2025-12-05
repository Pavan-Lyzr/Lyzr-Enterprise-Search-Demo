"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { 
  Home, 
  Search, 
  Plug, 
  Network, 
  Settings, 
  Sparkles,
  ChevronLeft,
  ChevronRight
} from "lucide-react"

interface NavItem {
  icon: React.ElementType
  label: string
  href: string
}

const navItems: NavItem[] = [
  { icon: Home, label: "Home", href: "/" },
  { icon: Search, label: "Search", href: "/search" },
  { icon: Plug, label: "Connectors", href: "/connectors" },
  { icon: Network, label: "Knowledge Graph", href: "/knowledge-graph" },
]

interface SidebarProps {
  collapsed?: boolean
  onToggle?: () => void
}

export function Sidebar({ collapsed = false, onToggle }: SidebarProps) {
  const pathname = usePathname()

  return (
    <TooltipProvider delayDuration={0}>
      <div 
        className={cn(
          "shrink-0 border-r border-border bg-card flex flex-col transition-all duration-200",
          collapsed ? "w-16" : "w-56"
        )}
      >
        <div className={cn(
          "flex items-center gap-3 px-4 py-5 border-b border-border",
          collapsed && "justify-center px-2"
        )}>
          <div className="size-9 rounded-xl bg-gradient-to-br from-[#603BFC] to-[#A94FA1] flex items-center justify-center shadow-lg">
            <Sparkles className="size-5 text-white" />
          </div>
          {!collapsed && (
            <span className="font-semibold text-lg bg-gradient-to-r from-[#603BFC] to-[#A94FA1] bg-clip-text text-transparent">
              Lyzr Search
            </span>
          )}
        </div>

        <nav className="flex-1 py-4 px-2 space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href || 
              (item.href !== "/" && pathname.startsWith(item.href))
            
            const button = (
              <Button
                key={item.href}
                variant={isActive ? "secondary" : "ghost"}
                className={cn(
                  "w-full justify-start gap-3 h-11",
                  collapsed && "justify-center px-0",
                  isActive && "bg-primary/10 text-primary hover:bg-primary/15"
                )}
                asChild
              >
                <Link href={item.href}>
                  <item.icon className={cn("size-5", collapsed ? "" : "shrink-0")} />
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              </Button>
            )

            if (collapsed) {
              return (
                <Tooltip key={item.href}>
                  <TooltipTrigger asChild>
                    {button}
                  </TooltipTrigger>
                  <TooltipContent side="right" sideOffset={10}>
                    {item.label}
                  </TooltipContent>
                </Tooltip>
              )
            }

            return button
          })}
        </nav>

        <div className="border-t border-border p-2 space-y-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                className={cn(
                  "w-full justify-start gap-3 h-11",
                  collapsed && "justify-center px-0"
                )}
                asChild
              >
                <Link href="/settings">
                  <Settings className="size-5" />
                  {!collapsed && <span>Settings</span>}
                </Link>
              </Button>
            </TooltipTrigger>
            {collapsed && (
              <TooltipContent side="right" sideOffset={10}>
                Settings
              </TooltipContent>
            )}
          </Tooltip>

          {onToggle && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggle}
              className={cn(
                "w-full justify-center h-9 text-muted-foreground hover:text-foreground",
                !collapsed && "justify-end"
              )}
            >
              {collapsed ? (
                <ChevronRight className="size-4" />
              ) : (
                <>
                  <span className="text-xs mr-2">Collapse</span>
                  <ChevronLeft className="size-4" />
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </TooltipProvider>
  )
}
