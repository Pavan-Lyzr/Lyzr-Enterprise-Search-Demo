"use client"

import * as React from "react"
import { AppShell } from "@/components/layout/app-shell"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Search, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  RefreshCw,
  Filter,
  Download,
  Users,
  FileText,
  Building2,
  Tag,
  Link2,
  Sparkles,
  CircleDot
} from "lucide-react"
import { cn } from "@/lib/utils"

interface Node {
  id: string
  label: string
  type: "person" | "document" | "topic" | "team" | "project"
  connections: number
  x: number
  y: number
}

interface Edge {
  from: string
  to: string
  type: "authored" | "mentions" | "related" | "member_of"
}

const mockNodes: Node[] = [
  { id: "1", label: "Product Roadmap 2025", type: "document", connections: 12, x: 50, y: 30 },
  { id: "2", label: "Sarah Chen", type: "person", connections: 24, x: 30, y: 50 },
  { id: "3", label: "AI Strategy", type: "topic", connections: 18, x: 70, y: 45 },
  { id: "4", label: "Engineering Team", type: "team", connections: 15, x: 25, y: 70 },
  { id: "5", label: "Project Atlas", type: "project", connections: 8, x: 60, y: 65 },
  { id: "6", label: "John Smith", type: "person", connections: 16, x: 45, y: 55 },
  { id: "7", label: "Q4 Planning", type: "document", connections: 9, x: 75, y: 25 },
  { id: "8", label: "Machine Learning", type: "topic", connections: 22, x: 55, y: 40 },
  { id: "9", label: "Design Team", type: "team", connections: 11, x: 80, y: 60 },
  { id: "10", label: "Revenue Goals", type: "topic", connections: 7, x: 35, y: 35 },
]

const nodeColors = {
  person: { bg: "bg-blue-500", text: "text-blue-500", light: "bg-blue-500/20" },
  document: { bg: "bg-green-500", text: "text-green-500", light: "bg-green-500/20" },
  topic: { bg: "bg-purple-500", text: "text-purple-500", light: "bg-purple-500/20" },
  team: { bg: "bg-orange-500", text: "text-orange-500", light: "bg-orange-500/20" },
  project: { bg: "bg-pink-500", text: "text-pink-500", light: "bg-pink-500/20" },
}

const nodeIcons = {
  person: Users,
  document: FileText,
  topic: Tag,
  team: Building2,
  project: CircleDot,
}

const staticEdges: Array<{ from: string; to: string }> = [
  { from: "1", to: "2" },
  { from: "1", to: "3" },
  { from: "1", to: "8" },
  { from: "2", to: "4" },
  { from: "2", to: "6" },
  { from: "3", to: "5" },
  { from: "3", to: "7" },
  { from: "3", to: "8" },
  { from: "4", to: "6" },
  { from: "5", to: "9" },
  { from: "6", to: "8" },
  { from: "7", to: "10" },
  { from: "8", to: "10" },
  { from: "9", to: "5" },
]

function GraphVisualization({ nodes }: { nodes: Node[] }) {
  const [hoveredNode, setHoveredNode] = React.useState<string | null>(null)
  const [selectedNode, setSelectedNode] = React.useState<string | null>(null)
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const nodeMap = React.useMemo(() => {
    return nodes.reduce((acc, node) => {
      acc[node.id] = node
      return acc
    }, {} as Record<string, Node>)
  }, [nodes])

  return (
    <div className="relative w-full h-[500px] bg-muted/30 rounded-xl border border-border overflow-hidden">
      <svg className="absolute inset-0 w-full h-full">
        {mounted && staticEdges.map((edge) => {
          const fromNode = nodeMap[edge.from]
          const toNode = nodeMap[edge.to]
          if (!fromNode || !toNode) return null
          return (
            <line
              key={`${edge.from}-${edge.to}`}
              x1={`${fromNode.x}%`}
              y1={`${fromNode.y}%`}
              x2={`${toNode.x}%`}
              y2={`${toNode.y}%`}
              stroke="currentColor"
              strokeWidth="1"
              className="text-border"
              strokeOpacity={hoveredNode === edge.from || hoveredNode === edge.to ? 0.6 : 0.2}
            />
          )
        })}
      </svg>

      {nodes.map((node) => {
        const Icon = nodeIcons[node.type]
        const colors = nodeColors[node.type]
        const isHovered = hoveredNode === node.id
        const isSelected = selectedNode === node.id

        return (
          <div
            key={node.id}
            className={cn(
              "absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all duration-200",
              isHovered && "scale-110 z-10",
              isSelected && "z-20"
            )}
            style={{ left: `${node.x}%`, top: `${node.y}%` }}
            onMouseEnter={() => setHoveredNode(node.id)}
            onMouseLeave={() => setHoveredNode(null)}
            onClick={() => setSelectedNode(selectedNode === node.id ? null : node.id)}
          >
            <div className={cn(
              "flex flex-col items-center gap-1",
            )}>
              <div className={cn(
                "size-10 rounded-full flex items-center justify-center shadow-lg transition-all",
                colors.bg,
                isSelected && "ring-4 ring-primary/50"
              )}>
                <Icon className="size-5 text-white" />
              </div>
              <div className={cn(
                "px-2 py-0.5 rounded-md text-xs font-medium whitespace-nowrap transition-all",
                colors.light,
                colors.text,
                isHovered && "bg-card shadow-md"
              )}>
                {node.label}
              </div>
              {(isHovered || isSelected) && (
                <div className="absolute top-full mt-1 px-2 py-1 bg-card border border-border rounded-md shadow-lg text-xs text-muted-foreground whitespace-nowrap">
                  {node.connections} connections
                </div>
              )}
            </div>
          </div>
        )
      })}

      <div className="absolute bottom-4 left-4 flex items-center gap-4">
        {Object.entries(nodeColors).map(([type, colors]) => {
          const Icon = nodeIcons[type as keyof typeof nodeIcons]
          return (
            <div key={type} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <div className={cn("size-3 rounded-full", colors.bg)} />
              <span className="capitalize">{type}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function EntityCard({ node }: { node: Node }) {
  const Icon = nodeIcons[node.type]
  const colors = nodeColors[node.type]

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors cursor-pointer">
      <div className={cn("size-10 rounded-lg flex items-center justify-center", colors.light)}>
        <Icon className={cn("size-5", colors.text)} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm truncate">{node.label}</p>
        <p className="text-xs text-muted-foreground capitalize">{node.type}</p>
      </div>
      <Badge variant="secondary" className="text-xs">
        {node.connections}
      </Badge>
    </div>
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

  const stats = {
    entities: mockNodes.length,
    connections: mockNodes.reduce((sum, n) => sum + n.connections, 0) / 2,
    documents: mockNodes.filter(n => n.type === "document").length,
    people: mockNodes.filter(n => n.type === "person").length,
  }

  return (
    <AppShell title="Knowledge Graph">
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Sparkles className="size-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.entities}</p>
                  <p className="text-sm text-muted-foreground">Entities</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <Link2 className="size-5 text-blue-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{Math.round(stats.connections)}</p>
                  <p className="text-sm text-muted-foreground">Connections</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                  <FileText className="size-5 text-green-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.documents}</p>
                  <p className="text-sm text-muted-foreground">Documents</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
                  <Users className="size-5 text-orange-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.people}</p>
                  <p className="text-sm text-muted-foreground">People</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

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

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Graph Visualization</CardTitle>
                <CardDescription>
                  Explore relationships between documents, people, topics, and teams
                </CardDescription>
              </CardHeader>
              <CardContent>
                <GraphVisualization nodes={filteredNodes} />
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Top Entities</CardTitle>
                <CardDescription>Most connected nodes</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {[...filteredNodes]
                  .sort((a, b) => b.connections - a.connections)
                  .slice(0, 5)
                  .map((node) => (
                    <EntityCard key={node.id} node={node} />
                  ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Recent Additions</CardTitle>
                <CardDescription>Recently indexed entities</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {filteredNodes.slice(0, 3).map((node) => (
                  <EntityCard key={node.id} node={node} />
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
