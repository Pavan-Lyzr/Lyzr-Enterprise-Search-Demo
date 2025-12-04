# Lyzr HR Helpdesk

## Overview
This is a Next.js 15.5 application for an HR helpdesk system, built with TypeScript, Tailwind CSS v4, and shadcn/ui components. The project provides a modern, responsive interface with a comprehensive component library.

## Project Structure
- **Framework**: Next.js 15.5 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **UI Components**: shadcn/ui with Radix UI primitives
- **Icons**: Lucide React, Tabler Icons
- **Build Tool**: Turbopack (Next.js bundler)

## Key Features
- Dashboard interface with data visualization
- Design guidelines section
- Comprehensive UI component library (40+ components)
- Responsive sidebar navigation
- Data tables with sorting and filtering
- Interactive charts using Recharts
- Form handling with React Hook Form and Zod validation

## Development
The project is configured to run on Replit with:
- Development server on port 5000
- Host binding to 0.0.0.0 for Replit proxy compatibility
- Turbopack for fast refresh and hot module replacement

### Available Scripts
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Deployment
The project is configured for autoscale deployment on Replit:
- **Build Command**: `npm run build`
- **Run Command**: `npm run start`
- **Deployment Type**: Autoscale (for stateless web applications)

## Recent Changes (December 4, 2025)
- Initial project setup for Replit environment
- Configured Next.js to run on port 5000 with 0.0.0.0 host
- Added allowedDevOrigins configuration for Replit proxy
- Set up development workflow
- Configured deployment settings for production
- Created .gitignore for Next.js project
