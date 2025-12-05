"use client"

import * as React from "react"
import { AppShell } from "@/components/layout/app-shell"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
  Link2,
  Sparkles,
  CircleDot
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
]

const mockRelationships = [
  { id: "r1", from: "1", to: "2", caption: "authored by" },
  { id: "r2", from: "1", to: "3", caption: "related to" },
  { id: "r3", from: "1", to: "8", caption: "mentions" },
  { id: "r4", from: "2", to: "4", caption: "member of" },
  { id: "r5", from: "2", to: "6", caption: "works with" },
  { id: "r6", from: "3", to: "5", caption: "part of" },
  { id: "r7", from: "3", to: "7", caption: "mentioned in" },
  { id: "r8", from: "3", to: "8", caption: "related to" },
  { id: "r9", from: "4", to: "6", caption: "includes" },
  { id: "r10", from: "5", to: "9", caption: "involves" },
  { id: "r11", from: "6", to: "8", caption: "expert in" },
  { id: "r12", from: "7", to: "10", caption: "discusses" },
  { id: "r13", from: "8", to: "10", caption: "impacts" },
  { id: "r14", from: "9", to: "5", caption: "supports" },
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
  const containerRef = React.useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = React.useState(false)
  const [NvlComponent, setNvlComponent] = React.useState<React.ComponentType<any> | null>(null)
  const [hoveredNode, setHoveredNode] = React.useState<string | null>(null)

  React.useEffect(() => {
    setMounted(true)
    import('@neo4j-nvl/react').then((module) => {
      setNvlComponent(() => module.InteractiveNvlWrapper)
    }).catch((err) => {
      console.error('Failed to load Neo4j NVL:', err)
    })
  }, [])

  const nvlNodes = React.useMemo(() => {
    return nodes.map((node) => ({
      id: node.id,
      size: 30 + (node.connections * 1.5),
      color: nodeColors[node.type]?.hex || "#888",
      captions: [{ value: node.label }],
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
    onHover: (element: any) => {
      if (element?.id) {
        setHoveredNode(element.id)
      }
    },
    onNodeClick: (node: any) => {
      console.log('Clicked node:', node)
    },
  }), [])

  if (!mounted) {
    return (
      <div className="w-full h-[500px] bg-muted/30 rounded-xl border border-border flex items-center justify-center">
        <div className="text-muted-foreground">Loading graph...</div>
      </div>
    )
  }

  if (!NvlComponent) {
    return (
      <div className="w-full h-[500px] bg-muted/30 rounded-xl border border-border flex items-center justify-center">
        <div className="text-muted-foreground">Initializing Neo4j visualization...</div>
      </div>
    )
  }

  return (
    <div className="relative w-full h-[500px] bg-muted/30 rounded-xl border border-border overflow-hidden">
      <NvlComponent
        nodes={nvlNodes}
        rels={nvlRels}
        mouseEventCallbacks={mouseEventCallbacks}
        nvlOptions={{
          allowDynamicMinZoom: true,
          disablePan: false,
          disableZoom: false,
          layout: 'forceDirected',
          relationshipThreshold: 0.55,
        }}
        style={{ width: '100%', height: '100%' }}
      />
      <div className="absolute bottom-4 left-4 flex items-center gap-4 bg-card/90 backdrop-blur-sm px-3 py-2 rounded-lg border border-border">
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

function EntityCard({ node }: { node: GraphNode }) {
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

  const filteredRelationships = mockRelationships.filter(rel => {
    const fromNode = filteredNodes.find(n => n.id === rel.from)
    const toNode = filteredNodes.find(n => n.id === rel.to)
    return fromNode && toNode
  })

  const stats = {
    entities: mockNodes.length,
    connections: mockRelationships.length,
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
                  <p className="text-2xl font-bold">{stats.connections}</p>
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
                <Neo4jGraph nodes={filteredNodes} relationships={filteredRelationships} />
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
