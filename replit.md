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
- **Home (/)**: Personalized greeting ("Good afternoon, Vidur"), search bar with external search toggle, connected sources with green status dots, "Continue where you left off" section with recent search cards
- **Search (/search)**: Full layout with search bar, filters, AI answer panel with Streamdown, results, source sidebar
- **Connectors (/connectors)**: Data source configuration with actual app logos (including Linear, MS Teams, SharePoint), sync status, documents indexed
- **Knowledge Graph (/knowledge-graph)**: Full-page interactive Neo4j NVL visualization with force-directed graph, filters, and comprehensive document listing below

### Layout Components (src/components/layout/)
- **AppShell**: Main layout wrapper with sidebar and header
- **Sidebar**: Collapsible navigation with Home, Search, Connectors, Knowledge Graph, expandable History section with recent searches, Settings
- **Header**: Top bar with title, help, notifications, user menu
- **Branding**: Lyzr logo + "Enterprise Search" text

### Search Components (src/components/search/)
- **SearchBar**: Clean input with Search/Chat toggle at bottom-left, external search toggle (globe icon), arrow send button at bottom-right
- **AnswerPanel**: Streaming AI answer with Streamdown markdown rendering + source citations
- **ResultCards**: Document, Person, Message card variants
- **FiltersBar**: Dropdown filters (Anytime, Who from, All types, My history)
- **SourceFiltersSidebar**: Source list with icons, counts, checkbox filters
- **QuickSources**: Connector logos grid with green connection status dots, "Connected sources" label, "Add more" button

### Connector Logos
Using official logos from Wikipedia/CDN:
- Slack, Confluence, Google Drive, Notion, GitHub, Jira, Gmail, Calendar
- Linear, Microsoft Teams, SharePoint, Dropbox

### Hooks (src/hooks/)
- **useAgenticSearch**: Mock streaming search with session context for future Lyzr API integration

## Design System
- **Brand Colors**: Purple gradient (#603BFC to #A94FA1)
- **Font**: Switzer
- **Theme**: Light mode with shadcn/ui theming
- **Branding**: Lyzr logo with "Enterprise Search" text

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
- Updated sidebar branding: Lyzr logo + "Enterprise Search" text (removed gradient icon)
- Added expandable History section in sidebar with previous searches/chats and "View all" button
- Personalized home page greeting to "Good afternoon, Vidur" (time-based)
- Replaced 3-section stats with "Continue where you left off" showing recent search cards
- Added green dot indicators on connected sources
- Added external search toggle (globe icon) in search bar next to send button
- Updated connector logos for Linear, MS Teams, SharePoint with provided URLs
- Redesigned Knowledge Graph: removed 4 stat cards, improved visualization with more nodes (Employee Satisfaction, Work-Life Balance, Remote Work, etc.), added comprehensive document list below graph
- Fixed duplicate sources in search results - each source (Slack, Notion, Google Drive, Confluence) now appears only once
- Expanded source dropdowns show actual documents with titles, snippets, authors, timestamps in Google-style format
- Made search layout wider (max-w-4xl) and left-aligned instead of narrow centered
- Fixed duplicate search trigger issue with hasSearchedRef
