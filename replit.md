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
- **Build Tool**: Turbopack

## Key Features Implemented

### Pages
- **Home (/)**: Time-based greeting, centered search bar with Search/Chat toggle, quick access source icons
- **Search (/search)**: Full layout with left nav, search bar, filters, AI answer panel, results, source sidebar

### Components (src/components/search/)
- **SearchBar**: Search/Chat toggle with Command input
- **AnswerPanel**: Streaming AI answer with skeleton loading + source citations
- **ResultCards**: Document, Person, Message card variants
- **FiltersBar**: Dropdown filters (Anytime, Who from, All types, My history)
- **SourceFiltersSidebar**: Source list with icons, counts, checkbox filters
- **FollowUps**: Follow-up input + suggested questions
- **QuickSources**: Source icon grid for quick access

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
- Integrate knowledge graph visualization
- Add user authentication

## Recent Changes (December 5, 2025)
- Built complete agentic search UI with AI-first approach
- Created home page with greeting, search bar, source icons
- Built search page with full layout (sidebar, filters, answer panel, results)
- Implemented streaming answer panel with skeleton loading
- Added source filtering sidebar with counts
- Created follow-up questions component
- Fixed hydration issues with client-side greeting
