"use client"

import * as React from "react"
import { AppShell } from "@/components/layout/app-shell"
import { Card, CardContent } from "@/components/ui/card"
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
  Tag,
  Building2,
  CircleDot,
  ExternalLink,
  Clock,
  Folder
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  ReactFlow,
  Controls,
  Background,
  MiniMap,
  useNodesState,
  useEdgesState,
  Node,
  Edge,
  MarkerType,
  Handle,
  Position,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

const sourceLogos: Record<string, string> = {
  slack: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Slack_icon_2019.svg/2048px-Slack_icon_2019.svg.png",
  confluence: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Atlassian_Confluence_2017_logo_%28cropped%29.svg/1200px-Atlassian_Confluence_2017_logo_%28cropped%29.svg.png",
  gdrive: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Google_Drive_icon_%282020%29.svg/1147px-Google_Drive_icon_%282020%29.svg.png",
  notion: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Notion-logo.svg/2048px-Notion-logo.svg.png",
  github: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Octicons-mark-github.svg/1024px-Octicons-mark-github.svg.png",
  jira: "https://cdn.worldvectorlogo.com/logos/jira-1.svg",
  gmail: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/Gmail_icon_%282020%29.svg/1280px-Gmail_icon_%282020%29.svg.png",
}

const nodeColors: Record<string, { bg: string; border: string; text: string }> = {
  person: { bg: "#DBEAFE", border: "#3B82F6", text: "#1E40AF" },
  document: { bg: "#DCFCE7", border: "#22C55E", text: "#166534" },
  topic: { bg: "#F3E8FF", border: "#A855F7", text: "#6B21A8" },
  team: { bg: "#FFEDD5", border: "#F97316", text: "#9A3412" },
  project: { bg: "#FCE7F3", border: "#EC4899", text: "#9D174D" },
}

const legendColors = {
  person: "#3B82F6",
  document: "#22C55E", 
  topic: "#A855F7",
  team: "#F97316",
  project: "#EC4899",
}

function CustomNode({ data }: { data: { label: string; type: string; source?: string } }) {
  const colors = nodeColors[data.type] || nodeColors.topic
  const logo = data.source ? sourceLogos[data.source] : null
  
  return (
    <div
      className="px-4 py-3 rounded-xl shadow-lg border-2 min-w-[120px] text-center cursor-grab active:cursor-grabbing transition-shadow hover:shadow-xl"
      style={{ 
        backgroundColor: colors.bg,
        borderColor: colors.border,
      }}
    >
      <Handle type="target" position={Position.Top} className="!bg-gray-400 !w-2 !h-2" />
      <div className="flex items-center justify-center gap-2">
        {logo && (
          <img src={logo} alt="" className="size-4 object-contain" />
        )}
        <div 
          className="font-medium text-sm"
          style={{ color: colors.text }}
        >
          {data.label}
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-gray-400 !w-2 !h-2" />
    </div>
  )
}

const nodeTypes = {
  custom: CustomNode,
}

const initialNodes: Node[] = [
  { id: '1', type: 'custom', position: { x: 400, y: 50 }, data: { label: 'Product Roadmap 2025', type: 'document', source: 'notion' } },
  { id: '2', type: 'custom', position: { x: 100, y: 150 }, data: { label: 'Sarah Chen', type: 'person' } },
  { id: '3', type: 'custom', position: { x: 650, y: 150 }, data: { label: 'API Documentation', type: 'document', source: 'github' } },
  { id: '4', type: 'custom', position: { x: 50, y: 300 }, data: { label: 'Engineering Team', type: 'team' } },
  { id: '5', type: 'custom', position: { x: 250, y: 400 }, data: { label: 'Project Atlas', type: 'project' } },
  { id: '6', type: 'custom', position: { x: 550, y: 300 }, data: { label: 'John Smith', type: 'person' } },
  { id: '7', type: 'custom', position: { x: 750, y: 50 }, data: { label: 'Q4 Planning Doc', type: 'document', source: 'confluence' } },
  { id: '8', type: 'custom', position: { x: 850, y: 250 }, data: { label: 'Sprint Backlog', type: 'document', source: 'jira' } },
  { id: '9', type: 'custom', position: { x: 700, y: 400 }, data: { label: 'Design Team', type: 'team' } },
  { id: '10', type: 'custom', position: { x: 900, y: 400 }, data: { label: 'Revenue Forecast', type: 'document', source: 'gdrive' } },
  { id: '11', type: 'custom', position: { x: 300, y: 550 }, data: { label: 'Credit Calculator', type: 'document', source: 'gdrive' } },
  { id: '12', type: 'custom', position: { x: 500, y: 500 }, data: { label: 'Pricing Discussion', type: 'document', source: 'slack' } },
  { id: '13', type: 'custom', position: { x: 100, y: 500 }, data: { label: 'Siva', type: 'person' } },
  { id: '14', type: 'custom', position: { x: 50, y: 650 }, data: { label: 'Onboarding Guide', type: 'document', source: 'confluence' } },
  { id: '15', type: 'custom', position: { x: 250, y: 700 }, data: { label: 'HR Policies', type: 'document', source: 'gdrive' } },
  { id: '16', type: 'custom', position: { x: 450, y: 650 }, data: { label: 'Team Updates', type: 'document', source: 'slack' } },
  { id: '17', type: 'custom', position: { x: 650, y: 550 }, data: { label: 'Product Team', type: 'team' } },
  { id: '18', type: 'custom', position: { x: 800, y: 600 }, data: { label: 'Customer Feedback', type: 'document', source: 'notion' } },
  { id: '19', type: 'custom', position: { x: 600, y: 700 }, data: { label: 'Meeting Notes', type: 'document', source: 'gmail' } },
  { id: '20', type: 'custom', position: { x: 400, y: 250 }, data: { label: 'Data Team', type: 'team' } },
]

const initialEdges: Edge[] = [
  { id: 'e1-3', source: '1', target: '3', label: 'references', animated: true, style: { stroke: '#22C55E' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#22C55E' } },
  { id: 'e1-8', source: '1', target: '8', label: 'links to', style: { stroke: '#22C55E' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#22C55E' } },
  { id: 'e2-4', source: '2', target: '4', label: 'leads', animated: true, style: { stroke: '#3B82F6' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#3B82F6' } },
  { id: 'e2-5', source: '2', target: '5', label: 'manages', style: { stroke: '#3B82F6' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#3B82F6' } },
  { id: 'e3-8', source: '3', target: '8', label: 'documented in', style: { stroke: '#22C55E' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#22C55E' } },
  { id: 'e4-5', source: '4', target: '5', label: 'works on', style: { stroke: '#F97316' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#F97316' } },
  { id: 'e6-9', source: '6', target: '9', label: 'leads', animated: true, style: { stroke: '#3B82F6' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#3B82F6' } },
  { id: 'e7-10', source: '7', target: '10', label: 'includes', style: { stroke: '#22C55E' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#22C55E' } },
  { id: 'e8-10', source: '8', target: '10', label: 'tracks', style: { stroke: '#22C55E' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#22C55E' } },
  { id: 'e11-12', source: '11', target: '12', label: 'discussed in', style: { stroke: '#22C55E' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#22C55E' } },
  { id: 'e13-11', source: '13', target: '11', label: 'created', animated: true, style: { stroke: '#3B82F6' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#3B82F6' } },
  { id: 'e13-12', source: '13', target: '12', label: 'started', style: { stroke: '#3B82F6' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#3B82F6' } },
  { id: 'e14-15', source: '14', target: '15', label: 'references', style: { stroke: '#22C55E' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#22C55E' } },
  { id: 'e12-16', source: '12', target: '16', label: 'shared in', style: { stroke: '#22C55E' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#22C55E' } },
  { id: 'e17-18', source: '17', target: '18', label: 'collects', animated: true, style: { stroke: '#F97316' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#F97316' } },
  { id: 'e17-12', source: '17', target: '12', label: 'owns', style: { stroke: '#F97316' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#F97316' } },
  { id: 'e18-19', source: '18', target: '19', label: 'reviewed in', style: { stroke: '#22C55E' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#22C55E' } },
  { id: 'e16-19', source: '16', target: '19', label: 'mentioned in', style: { stroke: '#22C55E' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#22C55E' } },
  { id: 'e4-20', source: '4', target: '20', label: 'collaborates', style: { stroke: '#F97316' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#F97316' } },
  { id: 'e20-8', source: '20', target: '8', label: 'maintains', style: { stroke: '#F97316' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#F97316' } },
  { id: 'e9-1', source: '9', target: '1', label: 'contributes to', style: { stroke: '#F97316' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#F97316' } },
  { id: 'e6-17', source: '6', target: '17', label: 'member of', style: { stroke: '#3B82F6' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#3B82F6' } },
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

function KnowledgeGraphFlow() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)
  const [selectedNode, setSelectedNode] = React.useState<Node | null>(null)

  const onNodeClick = React.useCallback((event: React.MouseEvent, node: Node) => {
    setSelectedNode(node)
  }, [])

  return (
    <div className="relative w-full h-[600px] bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl border border-border overflow-hidden">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-left"
        defaultEdgeOptions={{
          style: { strokeWidth: 2 },
          labelStyle: { fill: '#6B7280', fontSize: 10 },
          labelBgStyle: { fill: 'white', fillOpacity: 0.8 },
          labelBgPadding: [4, 2] as [number, number],
          labelBgBorderRadius: 4,
        }}
      >
        <Controls className="!bg-white !border-border !shadow-md" />
        <MiniMap 
          nodeColor={(node) => {
            const type = node.data?.type as string
            return legendColors[type as keyof typeof legendColors] || '#A855F7'
          }}
          className="!bg-white !border-border"
        />
        <Background color="#E2E8F0" gap={20} />
      </ReactFlow>
      
      <div className="absolute bottom-4 left-4 flex items-center gap-4 bg-white/95 backdrop-blur-sm px-4 py-2 rounded-lg border border-border shadow-sm">
        {Object.entries(legendColors).map(([type, color]) => (
          <div key={type} className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <div className="size-3 rounded-full" style={{ backgroundColor: color }} />
            <span className="capitalize">{type}</span>
          </div>
        ))}
      </div>

      {selectedNode && (
        <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-sm p-4 rounded-lg border border-border shadow-lg max-w-xs">
          <div className="flex items-center gap-2 mb-2">
            <div 
              className="size-3 rounded-full" 
              style={{ backgroundColor: legendColors[selectedNode.data?.type as keyof typeof legendColors] }} 
            />
            <span className="text-xs text-muted-foreground capitalize">{selectedNode.data?.type as string}</span>
          </div>
          <h3 className="font-medium text-sm">{selectedNode.data?.label as string}</h3>
          <p className="text-xs text-muted-foreground mt-1">Click and drag to move this node</p>
        </div>
      )}
    </div>
  )
}

export default function KnowledgeGraphPage() {
  const [searchQuery, setSearchQuery] = React.useState("")
  const [selectedFilter, setSelectedFilter] = React.useState<string | null>(null)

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
            {Object.keys(legendColors).map((type) => (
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
              <Download className="size-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        <KnowledgeGraphFlow />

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
