"use client"

import * as React from "react"
import { Sidebar } from "./sidebar"
import { Header } from "./header"

interface AppShellProps {
  children: React.ReactNode
  title?: string
  headerContent?: React.ReactNode
  showHeader?: boolean
  rightSidebar?: React.ReactNode
}

export function AppShell({ 
  children, 
  title, 
  headerContent,
  showHeader = true,
  rightSidebar 
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false)

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />

      <div className="flex-1 flex flex-col min-w-0">
        {showHeader && (
          <Header title={title}>
            {headerContent}
          </Header>
        )}

        <div className="flex-1 flex min-h-0">
          <main className="flex-1 overflow-auto">
            {children}
          </main>

          {rightSidebar && (
            <aside className="w-64 shrink-0 border-l border-border bg-card hidden lg:block overflow-auto">
              {rightSidebar}
            </aside>
          )}
        </div>
      </div>
    </div>
  )
}
