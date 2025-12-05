# Lyzr Agentic Enterprise Search

## Overview
An AI-first enterprise search experience built with Lyzr's design system where AI is integral to every search query. The search is "agentic" - automatically synthesizing comprehensive answers from the knowledge base without requiring manual triggering.

## Project Goal
Build a Glean-like enterprise search where:
- AI assistant is integral to every search (not an optional add-on)
- Clean, tight, beautiful UI focused on user experience
- Frontend-first approach, with future integration to Lyzr's agents, knowledge bases, and knowledge graph

## Project Structure
- **Framework**: Next.js 15.5 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **UI Components**: shadcn/ui with Radix UI primitives (45+ components)
- **Icons**: Lucide React
- **Markdown Streaming**: Vercel Streamdown
- **Knowledge Graph**: Neo4j NVL (@neo4j-nvl/react, @neo4j-nvl/base)
- **Build Tool**: Turbopack

## Key Features Implemented

### Pages
- **Home (/)**: Greeting, centered search bar, connector logos with "Connected sources" label and "Add more" button, stats cards
- **Search (/search)**: Full layout with search bar, filters, AI answer panel with Streamdown, results, source sidebar
- **Connectors (/connectors)**: Data source configuration with actual app logos, sync status, documents indexed
- **Knowledge Graph (/knowledge-graph)**: Interactive Neo4j NVL visualization with force-directed graph layout

### Layout Components (src/components/layout/)
- **AppShell**: Main layout wrapper with sidebar and header
- **Sidebar**: Collapsible navigation with Home, Search, Connectors, Knowledge Graph, Settings
- **Header**: Top bar with title, help, notifications, user menu

### Search Components (src/components/search/)
- **SearchBar**: Clean input with Search/Chat toggle at bottom-left, arrow send button at bottom-right
- **AnswerPanel**: Streaming AI answer with Streamdown markdown rendering + source citations
- **ResultCards**: Document, Person, Message card variants
- **FiltersBar**: Dropdown filters (Anytime, Who from, All types, My history)
- **SourceFiltersSidebar**: Source list with icons, counts, checkbox filters
- **QuickSources**: Connector logos grid with "Connected sources" label and "Add more" button

### Connector Logos
Using official logos from Wikipedia/CDN:
- Slack, Confluence, Google Drive, Notion, GitHub, Jira, Gmail, Calendar

### Hooks (src/hooks/)
- **useAgenticSearch**: Mock streaming search with session context for future Lyzr API integration

## Design System
- **Brand Colors**: Purple gradient (#603BFC to #A94FA1)
- **Font**: Switzer
- **Theme**: Light mode with shadcn/ui theming

## Development
- Development server on port 5000
- Host binding to 0.0.0.0 for Replit proxy
- Turbopack for fast refresh

### Available Scripts
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server

## Deployment
- **Build Command**: `npm run build`
- **Run Command**: `npm run start`
- **Deployment Type**: Autoscale

## Next Steps
- Connect to Lyzr backend API for real search
- Add agent routing based on query type
- Integrate real knowledge graph data from Neo4j database
- Add real connector OAuth flows
- Add user authentication

## Recent Changes (December 5, 2025)
- Integrated Neo4j NVL library for interactive knowledge graph visualization
- Updated all connector icons to use actual app logos (Slack, Confluence, Drive, etc.)
- Added "Connected sources" label and "Add more" button on home page
- Redesigned search bar: moved Search/Chat toggle to bottom-left, added arrow send button
- Removed keyboard hint (Enter/Shift+Enter) from search bar
- Fixed hydration issues with client-side rendering
