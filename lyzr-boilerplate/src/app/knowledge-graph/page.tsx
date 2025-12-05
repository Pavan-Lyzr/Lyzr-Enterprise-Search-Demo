"use client"

import * as React from "react"
import { AppShell } from "@/components/layout/app-shell"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { 
  Search, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  RefreshCw,
  Download,
  Users,
  FileText,
  Building2,
  Tag,
  CircleDot,
  ExternalLink,
  Clock,
  Folder
} from "lucide-react"
import { cn } from "@/lib/utils"

interface GraphNode {
  id: string
  label: string
  type: "person" | "document" | "topic" | "team" | "project"
  connections: number
}

const mockNodes: GraphNode[] = [
  { id: "1", label: "Product Roadmap 2025", type: "document", connections: 12 },
  { id: "2", label: "Sarah Chen", type: "person", connections: 24 },
  { id: "3", label: "AI Strategy", type: "topic", connections: 18 },
  { id: "4", label: "Engineering Team", type: "team", connections: 15 },
  { id: "5", label: "Project Atlas", type: "project", connections: 8 },
  { id: "6", label: "John Smith", type: "person", connections: 16 },
  { id: "7", label: "Q4 Planning", type: "document", connections: 9 },
  { id: "8", label: "Machine Learning", type: "topic", connections: 22 },
  { id: "9", label: "Design Team", type: "team", connections: 11 },
  { id: "10", label: "Revenue Goals", type: "topic", connections: 7 },
  { id: "11", label: "Employee Satisfaction", type: "topic", connections: 14 },
  { id: "12", label: "Performance Reviews", type: "topic", connections: 10 },
  { id: "13", label: "Work-Life Balance", type: "topic", connections: 8 },
  { id: "14", label: "Remote Work", type: "topic", connections: 12 },
  { id: "15", label: "Office Environment", type: "topic", connections: 6 },
  { id: "16", label: "Office Policy", type: "document", connections: 9 },
  { id: "17", label: "Leave Policy", type: "document", connections: 11 },
  { id: "18", label: "Compensation", type: "topic", connections: 15 },
  { id: "19", label: "Benefits", type: "topic", connections: 13 },
  { id: "20", label: "Career Development", type: "topic", connections: 17 },
]

const mockRelationships = [
  { id: "r1", from: "11", to: "12", caption: "influences" },
  { id: "r2", from: "11", to: "13", caption: "related to" },
  { id: "r3", from: "11", to: "14", caption: "impacts" },
  { id: "r4", from: "12", to: "20", caption: "part of" },
  { id: "r5", from: "13", to: "14", caption: "enables" },
  { id: "r6", from: "14", to: "15", caption: "affects" },
  { id: "r7", from: "16", to: "15", caption: "defines" },
  { id: "r8", from: "17", to: "13", caption: "supports" },
  { id: "r9", from: "18", to: "11", caption: "drives" },
  { id: "r10", from: "19", to: "18", caption: "includes" },
  { id: "r11", from: "20", to: "12", caption: "measured by" },
  { id: "r12", from: "18", to: "19", caption: "encompasses" },
  { id: "r13", from: "3", to: "8", caption: "related to" },
  { id: "r14", from: "8", to: "1", caption: "mentioned in" },
  { id: "r15", from: "2", to: "4", caption: "member of" },
  { id: "r16", from: "6", to: "9", caption: "leads" },
  { id: "r17", from: "5", to: "4", caption: "involves" },
  { id: "r18", from: "7", to: "10", caption: "discusses" },
]

interface Document {
  id: string
  title: string
  source: string
  sourceIcon: string
  type: string
  lastModified: string
  author: string
  snippet: string
}

const mockDocuments: Document[] = [
  {
    id: "d1",
    title: "Q4 2024 Revenue Projections",
    source: "Google Drive",
    sourceIcon: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Google_Drive_icon_%282020%29.svg/1147px-Google_Drive_icon_%282020%29.svg.png",
    type: "Spreadsheet",
    lastModified: "2 hours ago",
    author: "Sarah Chen",
    snippet: "Projected revenue growth of 23% compared to Q3, driven by enterprise sales..."
  },
  {
    id: "d2",
    title: "Engineering Team OKRs - 2025",
    source: "Confluence",
    sourceIcon: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Atlassian_Confluence_2017_logo_%28cropped%29.svg/1200px-Atlassian_Confluence_2017_logo_%28cropped%29.svg.png",
    type: "Document",
    lastModified: "Yesterday",
    author: "John Smith",
    snippet: "Key objectives include reducing page load time by 40% and shipping mobile app v2.0..."
  },
  {
    id: "d3",
    title: "Product Roadmap 2025",
    source: "Notion",
    sourceIcon: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Notion-logo.svg/2048px-Notion-logo.svg.png",
    type: "Page",
    lastModified: "3 days ago",
    author: "Emily Johnson",
    snippet: "Strategic initiatives for 2025 focus on AI integration, market expansion, and platform..."
  },
  {
    id: "d4",
    title: "Employee Benefits Overview",
    source: "Google Drive",
    sourceIcon: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Google_Drive_icon_%282020%29.svg/1147px-Google_Drive_icon_%282020%29.svg.png",
    type: "Document",
    lastModified: "1 week ago",
    author: "HR Team",
    snippet: "Comprehensive overview of health insurance, 401k matching, PTO policies, and wellness..."
  },
  {
    id: "d5",
    title: "Remote Work Policy",
    source: "Confluence",
    sourceIcon: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Atlassian_Confluence_2017_logo_%28cropped%29.svg/1200px-Atlassian_Confluence_2017_logo_%28cropped%29.svg.png",
    type: "Policy",
    lastModified: "2 weeks ago",
    author: "People Ops",
    snippet: "Guidelines for hybrid work arrangements, equipment stipends, and communication..."
  },
  {
    id: "d6",
    title: "API Documentation v2.0",
    source: "GitHub",
    sourceIcon: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Octicons-mark-github.svg/1024px-Octicons-mark-github.svg.png",
    type: "Documentation",
    lastModified: "4 days ago",
    author: "Dev Team",
    snippet: "New endpoints for user management, analytics dashboard, and webhook integrations..."
  },
  {
    id: "d7",
    title: "Performance Review Templates",
    source: "Google Drive",
    sourceIcon: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Google_Drive_icon_%282020%29.svg/1147px-Google_Drive_icon_%282020%29.svg.png",
    type: "Template",
    lastModified: "5 days ago",
    author: "HR Team",
    snippet: "Updated 360-degree feedback template with self-assessment and peer review sections..."
  },
  {
    id: "d8",
    title: "Marketing Campaign Analysis",
    source: "Slack",
    sourceIcon: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Slack_icon_2019.svg/2048px-Slack_icon_2019.svg.png",
    type: "Thread",
    lastModified: "1 day ago",
    author: "Marketing Team",
    snippet: "Q3 campaign resulted in 45% increase in qualified leads, with email showing highest ROI..."
  },
]

const nodeColors: Record<string, { bg: string; text: string; light: string; hex: string }> = {
  person: { bg: "bg-blue-500", text: "text-blue-500", light: "bg-blue-500/20", hex: "#3B82F6" },
  document: { bg: "bg-green-500", text: "text-green-500", light: "bg-green-500/20", hex: "#22C55E" },
  topic: { bg: "bg-purple-500", text: "text-purple-500", light: "bg-purple-500/20", hex: "#A855F7" },
  team: { bg: "bg-orange-500", text: "text-orange-500", light: "bg-orange-500/20", hex: "#F97316" },
  project: { bg: "bg-pink-500", text: "text-pink-500", light: "bg-pink-500/20", hex: "#EC4899" },
}

const nodeIcons = {
  person: Users,
  document: FileText,
  topic: Tag,
  team: Building2,
  project: CircleDot,
}

function Neo4jGraph({ nodes, relationships }: { nodes: GraphNode[]; relationships: typeof mockRelationships }) {
  const [mounted, setMounted] = React.useState(false)
  const [NvlComponent, setNvlComponent] = React.useState<React.ComponentType<any> | null>(null)

  React.useEffect(() => {
    setMounted(true)
    import('@neo4j-nvl/react').then((module) => {
      setNvlComponent(() => module.InteractiveNvlWrapper)
    }).catch((err) => {
      console.error('Failed to load Neo4j NVL:', err)
    })
  }, [])

  const nvlNodes = React.useMemo(() => {
    return nodes.map((node, index) => ({
      id: node.id,
      size: 30 + (node.connections * 1.5),
      color: nodeColors[node.type]?.hex || "#888",
      captions: [{ value: node.label }],
      x: 400 + Math.cos(index * 0.8) * (150 + index * 20),
      y: 300 + Math.sin(index * 0.8) * (150 + index * 15),
    }))
  }, [nodes])

  const nvlRels = React.useMemo(() => {
    return relationships.map((rel) => ({
      id: rel.id,
      from: rel.from,
      to: rel.to,
      captions: [{ value: rel.caption }],
    }))
  }, [relationships])

  const mouseEventCallbacks = React.useMemo(() => ({
    onNodeClick: (node: any) => {
      console.log('Clicked node:', node)
    },
    onNodeDoubleClick: (node: any) => {
      console.log('Double clicked node:', node)
    },
  }), [])

  if (!mounted || !NvlComponent) {
    return (
      <div className="w-full h-[600px] bg-muted/30 rounded-xl border border-border flex items-center justify-center">
        <div className="text-muted-foreground">Loading knowledge graph...</div>
      </div>
    )
  }

  return (
    <div className="relative w-full h-[600px] bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 rounded-xl border border-border overflow-hidden">
      <NvlComponent
        nodes={nvlNodes}
        rels={nvlRels}
        mouseEventCallbacks={mouseEventCallbacks}
        nvlOptions={{
          allowDynamicMinZoom: true,
          disablePan: false,
          disableZoom: false,
          layout: 'forceDirected',
          relationshipThreshold: 0,
          initialZoom: 0.8,
        }}
        style={{ width: '100%', height: '100%' }}
      />
      <div className="absolute bottom-4 left-4 flex items-center gap-4 bg-card/95 backdrop-blur-sm px-4 py-2 rounded-lg border border-border shadow-sm">
        {Object.entries(nodeColors).map(([type, colors]) => (
          <div key={type} className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <div className={cn("size-3 rounded-full", colors.bg)} />
            <span className="capitalize">{type}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function DocumentCard({ document }: { document: Document }) {
  return (
    <Card className="group hover:shadow-md hover:border-primary/30 transition-all cursor-pointer">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="size-10 rounded-lg bg-muted/50 flex items-center justify-center shrink-0 p-2">
            <img 
              src={document.sourceIcon}
              alt={document.source}
              className="size-6 object-contain"
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-medium text-sm text-foreground group-hover:text-primary transition-colors line-clamp-1">
                {document.title}
              </h3>
              <ExternalLink className="size-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </div>
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
              {document.snippet}
            </p>
            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Folder className="size-3" />
                {document.source}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="size-3" />
                {document.lastModified}
              </span>
              <span className="flex items-center gap-1">
                <Users className="size-3" />
                {document.author}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function KnowledgeGraphPage() {
  const [searchQuery, setSearchQuery] = React.useState("")
  const [selectedFilter, setSelectedFilter] = React.useState<string | null>(null)

  const filteredNodes = mockNodes.filter(node => {
    const matchesSearch = node.label.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesFilter = !selectedFilter || node.type === selectedFilter
    return matchesSearch && matchesFilter
  })

  const filteredRelationships = mockRelationships.filter(rel => {
    const fromNode = filteredNodes.find(n => n.id === rel.from)
    const toNode = filteredNodes.find(n => n.id === rel.to)
    return fromNode && toNode
  })

  const filteredDocuments = mockDocuments.filter(doc => 
    doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.snippet.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <AppShell title="Knowledge Graph">
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search entities..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 w-64"
              />
            </div>
            <Button 
              variant={selectedFilter === null ? "secondary" : "outline"} 
              size="sm"
              onClick={() => setSelectedFilter(null)}
            >
              All
            </Button>
            {Object.keys(nodeColors).map((type) => (
              <Button
                key={type}
                variant={selectedFilter === type ? "secondary" : "outline"}
                size="sm"
                onClick={() => setSelectedFilter(type)}
                className="capitalize"
              >
                {type}
              </Button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <ZoomOut className="size-4" />
            </Button>
            <Button variant="outline" size="sm">
              <ZoomIn className="size-4" />
            </Button>
            <Button variant="outline" size="sm">
              <Maximize2 className="size-4" />
            </Button>
            <Button variant="outline" size="sm">
              <RefreshCw className="size-4" />
            </Button>
            <Button variant="outline" size="sm">
              <Download className="size-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        <Neo4jGraph nodes={filteredNodes} relationships={filteredRelationships} />

        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold">Indexed Content</h2>
              <p className="text-sm text-muted-foreground">All documents and content in your knowledge base</p>
            </div>
            <Badge variant="secondary">{filteredDocuments.length} documents</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDocuments.map((doc) => (
              <DocumentCard key={doc.id} document={doc} />
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  )
}
