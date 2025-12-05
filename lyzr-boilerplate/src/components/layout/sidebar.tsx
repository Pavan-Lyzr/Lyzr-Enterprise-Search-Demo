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
  ChevronLeft,
  ChevronRight,
  History,
  ChevronDown,
  MessageSquare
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

const recentHistory = [
  { id: "1", query: "Q4 revenue projections", type: "search" as const, time: "2h ago" },
  { id: "2", query: "Engineering team OKRs", type: "chat" as const, time: "Yesterday" },
  { id: "3", query: "Product roadmap 2025", type: "search" as const, time: "2 days ago" },
  { id: "4", query: "Budget allocation Q1", type: "chat" as const, time: "3 days ago" },
  { id: "5", query: "Performance review templates", type: "search" as const, time: "Last week" },
]

interface SidebarProps {
  collapsed?: boolean
  onToggle?: () => void
}

export function Sidebar({ collapsed = false, onToggle }: SidebarProps) {
  const pathname = usePathname()
  const [historyExpanded, setHistoryExpanded] = React.useState(false)

  return (
    <TooltipProvider delayDuration={0}>
      <div 
        className={cn(
          "shrink-0 border-r border-border bg-card flex flex-col transition-all duration-200",
          collapsed ? "w-16" : "w-56"
        )}
      >
        <div className={cn(
          "flex items-center gap-2 px-4 py-5 border-b border-border",
          collapsed && "justify-center px-2"
        )}>
          <img 
            src="https://benhamouglobalventures.com/wp-content/uploads/2024/12/18.-Lyzr-500px.png"
            alt="Lyzr"
            className="h-8 w-auto object-contain"
          />
          {!collapsed && (
            <span className="font-semibold text-base text-foreground">
              Enterprise Search
            </span>
          )}
        </div>

        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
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

          {!collapsed && (
            <div className="pt-2">
              <Button
                variant="ghost"
                className="w-full justify-between gap-3 h-11"
                onClick={() => setHistoryExpanded(!historyExpanded)}
              >
                <div className="flex items-center gap-3">
                  <History className="size-5 shrink-0" />
                  <span>History</span>
                </div>
                <ChevronDown className={cn(
                  "size-4 transition-transform",
                  historyExpanded && "rotate-180"
                )} />
              </Button>

              {historyExpanded && (
                <div className="mt-1 ml-3 pl-5 border-l border-border space-y-0.5">
                  {recentHistory.slice(0, 5).map((item) => (
                    <Link
                      key={item.id}
                      href={`/search?q=${encodeURIComponent(item.query)}`}
                      className="flex items-center gap-2 py-2 px-2 rounded-md hover:bg-muted/50 transition-colors group"
                    >
                      {item.type === "chat" ? (
                        <MessageSquare className="size-3.5 text-muted-foreground shrink-0" />
                      ) : (
                        <Search className="size-3.5 text-muted-foreground shrink-0" />
                      )}
                      <span className="text-xs text-muted-foreground truncate group-hover:text-foreground transition-colors">
                        {item.query}
                      </span>
                    </Link>
                  ))}
                  <Link
                    href="/history"
                    className="block py-2 px-2 text-xs text-primary hover:underline"
                  >
                    View all
                  </Link>
                </div>
              )}
            </div>
          )}

          {collapsed && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  className="w-full justify-center px-0 h-11"
                  asChild
                >
                  <Link href="/history">
                    <History className="size-5" />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={10}>
                History
              </TooltipContent>
            </Tooltip>
          )}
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
