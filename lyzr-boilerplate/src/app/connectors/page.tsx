/* eslint-disable @next/next/no-img-element */

"use client"

import * as React from "react"
import { AppShell } from "@/components/layout/app-shell"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { 
  Search, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle,
  FileText,
  Loader2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { 
  getConnectors, 
  createConnector, 
  syncConnector,
  getStats,
  type Connector as ConnectorType
} from "@/lib/api/connectors"
import { authenticateWithNango } from "@/lib/nango"
import { useSearchParams } from "next/navigation"

// Default org_id - in production this would come from auth context
const DEFAULT_ORG_ID = process.env.NEXT_PUBLIC_DEFAULT_ORG_ID || "69559ecc727bfa2037c1d9ec"

interface Connector {
  id: string
  name: string
  description: string
  logo: string
  status: "connected" | "disconnected" | "syncing" | "error"
  documentsFetched?: number
  documentsIndexed?: number
  lastSync?: string
  category: "productivity" | "communication" | "storage" | "development"
  connector_id?: string
}

// Available connectors configuration - only show: Slack, Notion, Linear, Gmail, GCal, GDrive
const AVAILABLE_CONNECTORS: Connector[] = [
  {
    id: "slack",
    name: "Slack",
    description: "Team communication and collaboration",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Slack_icon_2019.svg/2048px-Slack_icon_2019.svg.png",
    status: "connected",
    category: "communication",
  },
  {
    id: "notion",
    name: "Notion",
    description: "Workspace and documentation",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Notion-logo.svg/2048px-Notion-logo.svg.png",
    status: "connected",
    category: "productivity",
  },
  {
    id: "linear",
    name: "Linear",
    description: "Issue tracking and project management",
    logo: "https://linear.app/favicon.ico",
    status: "connected",
    category: "productivity",
  },
  {
    id: "gmail",
    name: "Gmail",
    description: "Email and communication",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/Gmail_icon_%282020%29.svg/1200px-Gmail_icon_%282020%29.svg.png",
    status: "connected",
    category: "communication",
  },
  {
    id: "google-calendar",
    name: "Google Calendar",
    description: "Calendar and scheduling",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Google_Calendar_icon_%282020%29.svg/2048px-Google_Calendar_icon_%282020%29.svg.png",
    status: "disconnected",
    category: "productivity",
  },
  {
    id: "google-drive",
    name: "Google Drive",
    description: "Cloud storage and file sharing",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Google_Drive_icon_%282020%29.svg/1147px-Google_Drive_icon_%282020%29.svg.png",
    status: "disconnected",
    category: "storage",
  },
]

function ConnectorCard({ 
  connector
}: { 
  connector: Connector
}) {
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

              <div className="flex items-center gap-4 text-xs text-muted-foreground">
              {connector.documentsFetched !== undefined && connector.documentsFetched > 0 && (
                  <span className="flex items-center gap-1">
                    <FileText className="size-3" />
                  {connector.documentsFetched.toLocaleString()} docs
                  </span>
                )}
              {/* Time icon commented out as requested */}
              {/* {connector.lastSync && (
                  <span className="flex items-center gap-1">
                    <Clock className="size-3" />
                    {connector.lastSync}
                  </span>
              )} */}
              </div>
          </div>

          {/* Connect button removed as requested */}
        </div>
      </CardContent>
    </Card>
  )
}

export default function ConnectorsPage() {
  const [searchQuery, setSearchQuery] = React.useState("")
  const [connectors, setConnectors] = React.useState<Connector[]>(AVAILABLE_CONNECTORS)
  const [loading, setLoading] = React.useState(true)
  const [loadingConnector, setLoadingConnector] = React.useState<string | null>(null)
  const [stats, setStats] = React.useState({ 
    total_documents: 0, 
    total_chunks: 0,
    documents_by_source: {} as Record<string, number>
  })
  const searchParams = useSearchParams()

  // Check for OAuth callback success
  React.useEffect(() => {
    const connected = searchParams.get('connected')
    const success = searchParams.get('success')
    const connectorId = searchParams.get('connector_id')
    const error = searchParams.get('error')
    
    if (connected || (success === 'true' && connectorId)) {
      // Refresh connectors list
      loadConnectors()
      // Clear URL params
      window.history.replaceState({}, '', '/connectors')
    }
    
    if (error) {
      alert(`OAuth error: ${error}`)
      // Clear URL params
      window.history.replaceState({}, '', '/connectors')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  // Load stats - get all documents and chunks from database (not filtered by org_id)
  const loadStats = React.useCallback(async () => {
    try {
      const statsData = await getStats() // No org_id - get all counts
      setStats({
        total_documents: statsData.total_documents,
        total_chunks: statsData.total_chunks,
        documents_by_source: statsData.documents_by_source || {}
      })
    } catch (error) {
      console.error('Failed to load stats:', error)
    }
  }, [])

  // Load connectors on mount - load stats first so document counts are available
  React.useEffect(() => {
    const loadAll = async () => {
      // Load stats first to get document counts by source
      await loadStats()
      // Then load connectors which will use the stats.documents_by_source
      await loadConnectors()
    }
    loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Only run on mount

  // Continuous polling for document counts and stats (every 5 seconds)
  React.useEffect(() => {
    const interval = setInterval(() => {
      // Only poll if not currently loading
      if (!loading && loadingConnector === null) {
        const refreshAll = async () => {
          await loadStats()
          await loadConnectors() // This will use updated stats
        }
        refreshAll()
      }
    }, 5000) // Poll every 5 seconds

    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, loadingConnector])

  // Map connector IDs to database source names
  const sourceMap: Record<string, string> = {
    'slack': 'slack',
    'gmail': 'gmail',
    'github': 'github',
    'calendar': 'google-calendar',
    'gcal': 'google-calendar',
    'google-calendar': 'google-calendar',
    'linear': 'linear',
    'notion': 'notion',
    'drive': 'google-drive',
    'google-drive': 'google-drive',
  }

  const loadConnectors = async () => {
    try {
      setLoading(true)
      const apiConnectors = await getConnectors(DEFAULT_ORG_ID)
      
      // Merge API connectors with available connectors config
      const mergedConnectors = AVAILABLE_CONNECTORS.map(connector => {
        const apiConnector = apiConnectors.find(
          (ac: ConnectorType) => ac.source === connector.id
        )
        
        // Get document count from stats by source
        const dbSourceName = sourceMap[connector.id] || connector.id
        const documentCount = stats.documents_by_source?.[dbSourceName] || 0
        
        if (apiConnector) {
          // Format last sync time - show relative time if recent, otherwise absolute
          let lastSyncFormatted: string | undefined = undefined
          if (apiConnector.last_sync_at) {
            const syncDate = new Date(apiConnector.last_sync_at)
            const now = new Date()
            const diffMs = now.getTime() - syncDate.getTime()
            const diffMins = Math.floor(diffMs / 60000)
            const diffHours = Math.floor(diffMs / 3600000)
            const diffDays = Math.floor(diffMs / 86400000)
            
            if (diffMins < 1) {
              lastSyncFormatted = "Just now"
            } else if (diffMins < 60) {
              lastSyncFormatted = `${diffMins} min ago`
            } else if (diffHours < 24) {
              lastSyncFormatted = `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
            } else if (diffDays < 7) {
              lastSyncFormatted = `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
            } else {
              lastSyncFormatted = syncDate.toLocaleDateString() + ' ' + syncDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }
          }
          
          return {
            ...connector,
            connector_id: apiConnector.connector_id,
            status: apiConnector.status as Connector["status"],
            documentsFetched: documentCount, // Use actual count from database
            documentsIndexed: apiConnector.documents_indexed || 0,
            lastSync: lastSyncFormatted,
          }
        }
        // Even if not connected in API, show document count if available
        // For Slack, Notion, Gmail, and Linear, keep them as connected (green checkmark)
        const finalStatus = (connector.id === "slack" || connector.id === "notion" || connector.id === "gmail" || connector.id === "linear") 
          ? "connected" 
          : connector.status
        return {
          ...connector,
          status: finalStatus,
          documentsFetched: documentCount,
        }
      })
      
      setConnectors(mergedConnectors)
    } catch (error) {
      console.error('Failed to load connectors:', error)
    } finally {
      setLoading(false)
    }
  }

  // Handle refresh button click - refresh both stats and connectors
  const handleRefresh = async () => {
    await Promise.all([loadStats(), loadConnectors()])
  }

  // Connect button functionality commented out - keeping for future use
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleConnect = async (connector: Connector) => {
    try {
      setLoadingConnector(connector.id)
      
      let connectorId = connector.connector_id
      
      // Create connector if it doesn't exist
      if (!connectorId) {
        const created = await createConnector({
          source: connector.id,
          org_id: DEFAULT_ORG_ID,
        })
        connectorId = created.connector_id
      }
      
      // Determine provider based on connector source
      const providerMap: Record<string, string> = {
        'slack': 'slack',
        'notion': 'notion',
        'linear': 'linear',
        'gmail': 'google',
        'google-calendar': 'google',
        'google-drive': 'google',
      }
      const provider = providerMap[connector.id] || 'google'
      
      // Use Nango frontend SDK for OAuth
      // This opens a popup/modal for OAuth instead of full page redirect
      try {
        const result = await authenticateWithNango(provider, connectorId)
        
        // OAuth successful - update connector status in backend
        // The backend will verify the connection with Nango
        try {
          // Verify connection and update status via backend
          const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/connectors/${connectorId}/verify`, {
            method: 'POST',
          })
          
          if (response.ok) {
            // Refresh connectors list to show updated status
            await loadConnectors()
          }
        } catch (verifyError) {
          console.error('Failed to verify connection:', verifyError)
          // Still refresh - the connection might be valid
          await loadConnectors()
        }
        
        console.log('OAuth successful:', result)
      } catch (nangoError: unknown) {
        const error = nangoError as { type?: string; message?: string }
        console.error('Nango OAuth error:', error)
        
        // Handle different error types
        if (error.type === 'user_cancelled') {
          // User cancelled - just clear loading state
          setLoadingConnector(null)
          return
        }
        
        // For other errors, show alert
        alert(`OAuth failed: ${error.message || 'Unknown error'}`)
        setLoadingConnector(null)
      }
    } catch (error) {
      console.error('Failed to connect:', error)
      alert('Failed to initiate connection. Please try again.')
      setLoadingConnector(null)
    }
  }

  // Sync button functionality commented out - keeping for future use
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleSync = async (connector: Connector) => {
    if (!connector.connector_id) return
    
    try {
      setLoadingConnector(connector.id)
      await syncConnector(connector.connector_id)
      
      // Refresh stats and connectors immediately to show syncing status
      await Promise.all([loadStats(), loadConnectors()])
      
      // Poll for sync completion (since it runs in background)
      let attempts = 0
      const maxAttempts = 300 // 5 minutes max (for large syncs)
      const pollInterval = 2000 // 2 seconds
      
      const pollStatus = async () => {
        attempts++
        // Refresh both stats and connectors
        await Promise.all([loadStats(), loadConnectors()])
        
        // Get fresh connector data
        const apiConnectors = await getConnectors(DEFAULT_ORG_ID)
        const updatedConnector = apiConnectors.find(
          (ac: ConnectorType) => ac.connector_id === connector.connector_id
        )
        
        // Stop polling if sync completed (status changed from syncing) or max attempts reached
        const isStillSyncing = updatedConnector?.status === 'syncing'
        
        if (!isStillSyncing || attempts >= maxAttempts) {
          setLoadingConnector(null)
          // Final refresh to show updated counts
          await Promise.all([loadStats(), loadConnectors()])
          
          if (attempts >= maxAttempts) {
            console.warn('Sync polling timeout - sync may still be in progress')
          }
          return
        }
        
        // Continue polling
        setTimeout(pollStatus, pollInterval)
      }
      
      // Start polling after a short delay
      setTimeout(pollStatus, 2000)
    } catch (error) {
      console.error('Failed to sync:', error)
      alert('Failed to sync connector. Please try again.')
      setLoadingConnector(null)
    }
  }

  const filteredConnectors = connectors.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const connectedCount = connectors.filter(c => 
    c.status === "connected" || c.status === "syncing"
  ).length

  // Use actual database counts instead of connector data
  const totalFetched = stats.total_documents // Count from documents collection
  const totalIndexed = stats.total_chunks // Count from chunks collection

  if (loading) {
    return (
      <AppShell title="Connectors">
        <div className="p-6 max-w-5xl mx-auto flex items-center justify-center min-h-[400px]">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        </div>
      </AppShell>
    )
  }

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
                  <p className="text-2xl font-bold">{totalFetched.toLocaleString()}</p>
                  <p className="text-sm text-muted-foreground">Documents fetched</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <FileText className="size-5 text-blue-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{totalIndexed.toLocaleString()}</p>
                  <p className="text-sm text-muted-foreground">Documents indexed</p>
                </div>
              </div>
            </CardContent>
          </Card>

        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Available Connectors</h2>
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
              <Button variant="outline" size="sm" onClick={handleRefresh}>
                <RefreshCw className="size-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredConnectors.map((connector) => (
              <ConnectorCard
                key={connector.id}
                connector={connector}
              />
              ))}
          </div>
        </div>
      </div>
    </AppShell>
  )
}
