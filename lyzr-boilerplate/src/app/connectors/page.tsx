"use client"

import * as React from "react"
import { AppShell } from "@/components/layout/app-shell"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { 
  Search, 
  Plus, 
  RefreshCw, 
  Settings2, 
  CheckCircle2, 
  AlertCircle,
  Clock,
  FileText,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface Connector {
  id: string
  name: string
  description: string
  logo: string
  status: "connected" | "disconnected" | "syncing" | "error"
  documentsIndexed?: number
  lastSync?: string
  category: "productivity" | "communication" | "storage" | "development"
}

const connectors: Connector[] = [
  {
    id: "confluence",
    name: "Confluence",
    description: "Atlassian's team collaboration and documentation platform",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Atlassian_Confluence_2017_logo_%28cropped%29.svg/1200px-Atlassian_Confluence_2017_logo_%28cropped%29.svg.png",
    status: "connected",
    documentsIndexed: 1234,
    lastSync: "5 min ago",
    category: "productivity",
  },
  {
    id: "slack",
    name: "Slack",
    description: "Team messaging and collaboration",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Slack_icon_2019.svg/2048px-Slack_icon_2019.svg.png",
    status: "connected",
    documentsIndexed: 8456,
    lastSync: "2 min ago",
    category: "communication",
  },
  {
    id: "google-drive",
    name: "Google Drive",
    description: "Cloud storage and file sharing",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Google_Drive_icon_%282020%29.svg/1147px-Google_Drive_icon_%282020%29.svg.png",
    status: "connected",
    documentsIndexed: 3421,
    lastSync: "10 min ago",
    category: "storage",
  },
  {
    id: "notion",
    name: "Notion",
    description: "All-in-one workspace for notes and docs",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Notion-logo.svg/2048px-Notion-logo.svg.png",
    status: "syncing",
    documentsIndexed: 892,
    lastSync: "Syncing...",
    category: "productivity",
  },
  {
    id: "github",
    name: "GitHub",
    description: "Code hosting and version control",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Octicons-mark-github.svg/1024px-Octicons-mark-github.svg.png",
    status: "connected",
    documentsIndexed: 567,
    lastSync: "1 hour ago",
    category: "development",
  },
  {
    id: "jira",
    name: "Jira",
    description: "Project and issue tracking",
    logo: "https://cdn.worldvectorlogo.com/logos/jira-1.svg",
    status: "error",
    documentsIndexed: 2134,
    lastSync: "Failed",
    category: "productivity",
  },
  {
    id: "gmail",
    name: "Gmail",
    description: "Email communication",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/Gmail_icon_%282020%29.svg/1200px-Gmail_icon_%282020%29.svg.png",
    status: "disconnected",
    category: "communication",
  },
  {
    id: "calendar",
    name: "Google Calendar",
    description: "Calendar and scheduling",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Google_Calendar_icon_%282020%29.svg/2048px-Google_Calendar_icon_%282020%29.svg.png",
    status: "disconnected",
    category: "productivity",
  },
]

const availableConnectors: Connector[] = [
  {
    id: "dropbox",
    name: "Dropbox",
    description: "Cloud storage and file synchronization",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/78/Dropbox_Icon.svg/1101px-Dropbox_Icon.svg.png",
    status: "disconnected",
    category: "storage",
  },
  {
    id: "teams",
    name: "Microsoft Teams",
    description: "Team collaboration and communication",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c9/Microsoft_Office_Teams_%282018%E2%80%93present%29.svg/1200px-Microsoft_Office_Teams_%282018%E2%80%93present%29.svg.png",
    status: "disconnected",
    category: "communication",
  },
  {
    id: "sharepoint",
    name: "SharePoint",
    description: "Enterprise content management",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/Microsoft_Office_SharePoint_%282019%E2%80%93present%29.svg/1200px-Microsoft_Office_SharePoint_%282019%E2%80%93present%29.svg.png",
    status: "disconnected",
    category: "storage",
  },
  {
    id: "linear",
    name: "Linear",
    description: "Issue tracking and project management",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Linear_2022_logo.svg/1200px-Linear_2022_logo.svg.png",
    status: "disconnected",
    category: "development",
  },
]

function ConnectorCard({ connector, isAvailable = false }: { connector: Connector; isAvailable?: boolean }) {
  const StatusIcon = {
    connected: CheckCircle2,
    disconnected: AlertCircle,
    syncing: RefreshCw,
    error: AlertCircle,
  }[connector.status]

  const statusColor = {
    connected: "text-green-500",
    disconnected: "text-muted-foreground",
    syncing: "text-blue-500 animate-spin",
    error: "text-red-500",
  }[connector.status]

  return (
    <Card className="group hover:shadow-md transition-all">
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <div 
            className="size-12 rounded-xl flex items-center justify-center shrink-0 bg-muted/50 p-2"
          >
            <img 
              src={connector.logo} 
              alt={connector.name}
              className="size-8 object-contain"
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-foreground">{connector.name}</h3>
              <StatusIcon className={cn("size-4", statusColor)} />
            </div>
            <p className="text-sm text-muted-foreground line-clamp-1 mb-3">
              {connector.description}
            </p>

            {!isAvailable && connector.status !== "disconnected" && (
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                {connector.documentsIndexed && (
                  <span className="flex items-center gap-1">
                    <FileText className="size-3" />
                    {connector.documentsIndexed.toLocaleString()} docs
                  </span>
                )}
                {connector.lastSync && (
                  <span className="flex items-center gap-1">
                    <Clock className="size-3" />
                    {connector.lastSync}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="shrink-0">
            {isAvailable ? (
              <Button size="sm" variant="outline">
                <Plus className="size-4 mr-1" />
                Connect
              </Button>
            ) : connector.status === "disconnected" ? (
              <Button size="sm" variant="outline">
                <Plus className="size-4 mr-1" />
                Connect
              </Button>
            ) : connector.status === "error" ? (
              <Button size="sm" variant="destructive">
                <RefreshCw className="size-4 mr-1" />
                Retry
              </Button>
            ) : (
              <Button size="sm" variant="ghost">
                <Settings2 className="size-4" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function ConnectorsPage() {
  const [searchQuery, setSearchQuery] = React.useState("")

  const connectedCount = connectors.filter(c => c.status === "connected" || c.status === "syncing").length
  const totalDocs = connectors.reduce((sum, c) => sum + (c.documentsIndexed || 0), 0)

  return (
    <AppShell title="Connectors">
      <div className="p-6 max-w-5xl mx-auto space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                  <CheckCircle2 className="size-5 text-green-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{connectedCount}</p>
                  <p className="text-sm text-muted-foreground">Connected sources</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <FileText className="size-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{totalDocs.toLocaleString()}</p>
                  <p className="text-sm text-muted-foreground">Documents indexed</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <Clock className="size-5 text-blue-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">2 min</p>
                  <p className="text-sm text-muted-foreground">Last sync</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Your Connectors</h2>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search connectors..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 w-64"
                />
              </div>
              <Button variant="outline" size="sm">
                <RefreshCw className="size-4 mr-2" />
                Sync All
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {connectors
              .filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()))
              .map((connector) => (
                <ConnectorCard key={connector.id} connector={connector} />
              ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Available Connectors</h2>
            <Badge variant="secondary">{availableConnectors.length} available</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {availableConnectors
              .filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()))
              .map((connector) => (
                <ConnectorCard key={connector.id} connector={connector} isAvailable />
              ))}
          </div>
        </div>
      </div>
    </AppShell>
  )
}
