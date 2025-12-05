"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  FileText,
  MessageSquare,
  BookOpen,
  Mail,
  Calendar,
  MoreHorizontal,
  ExternalLink,
  ChevronRight,
} from "lucide-react"
import { Button } from "@/components/ui/button"

export interface DocumentResult {
  id: string
  title: string
  snippet: string
  source: string
  sourceIcon?: React.ReactNode
  author?: {
    name: string
    avatar?: string
  }
  updatedAt?: string
  url?: string
  tags?: string[]
}

export interface PersonResult {
  id: string
  name: string
  title: string
  location?: string
  avatar?: string
  relevance?: string
}

export interface MessageResult {
  id: string
  author: {
    name: string
    avatar?: string
  }
  channel?: string
  content: string
  timestamp?: string
  reactions?: number
}

const sourceIcons: Record<string, React.ReactNode> = {
  confluence: <BookOpen className="size-4 text-blue-600" />,
  slack: <MessageSquare className="size-4 text-purple-600" />,
  notion: <FileText className="size-4 text-gray-700" />,
  gmail: <Mail className="size-4 text-red-500" />,
  calendar: <Calendar className="size-4 text-green-600" />,
  document: <FileText className="size-4 text-blue-500" />,
}

interface DocumentCardProps {
  result: DocumentResult
  className?: string
  onClick?: () => void
}

export function DocumentCard({ result, className, onClick }: DocumentCardProps) {
  const icon = result.sourceIcon || sourceIcons[result.source.toLowerCase()] || sourceIcons.document

  return (
    <div
      className={cn(
        "group bg-card rounded-xl border border-border p-4 transition-all cursor-pointer",
        "hover:shadow-md hover:border-primary/30",
        className
      )}
      onClick={onClick}
    >
      <div className="flex items-start gap-3">
        <div className="flex items-center justify-center size-10 rounded-lg bg-muted shrink-0">
          {icon}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className="font-medium text-foreground group-hover:text-primary transition-colors line-clamp-1">
              {result.title}
            </h4>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
            >
              <ExternalLink className="size-3.5" />
            </Button>
          </div>

          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
            {result.author && (
              <>
                <div className="flex items-center gap-1">
                  <Avatar className="size-4">
                    <AvatarImage src={result.author.avatar} />
                    <AvatarFallback className="text-[8px]">
                      {result.author.name.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span>{result.author.name}</span>
                </div>
                <span>·</span>
              </>
            )}
            {result.updatedAt && <span>Updated {result.updatedAt}</span>}
            <span>·</span>
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
              {result.source}
            </Badge>
          </div>

          <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
            {result.snippet}
          </p>

          {result.tags && result.tags.length > 0 && (
            <div className="flex items-center gap-1.5 mt-2">
              {result.tags.slice(0, 3).map((tag) => (
                <Badge key={tag} variant="outline" className="text-[10px] px-1.5 py-0 h-4">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

interface PersonCardProps {
  person: PersonResult
  className?: string
  onClick?: () => void
}

export function PersonCard({ person, className, onClick }: PersonCardProps) {
  return (
    <div
      className={cn(
        "group bg-card rounded-xl border border-border p-4 transition-all cursor-pointer",
        "hover:shadow-md hover:border-primary/30",
        className
      )}
      onClick={onClick}
    >
      <div className="flex items-center gap-3">
        <Avatar className="size-12">
          <AvatarImage src={person.avatar} />
          <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/10 text-primary">
            {person.name.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-primary group-hover:underline">
            {person.name}
          </h4>
          <p className="text-sm text-muted-foreground">{person.title}</p>
          {person.location && (
            <p className="text-xs text-muted-foreground/70">{person.location}</p>
          )}
        </div>

        <ChevronRight className="size-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
    </div>
  )
}

interface MessageCardProps {
  message: MessageResult
  className?: string
  onClick?: () => void
}

export function MessageCard({ message, className, onClick }: MessageCardProps) {
  return (
    <div
      className={cn(
        "group bg-card rounded-xl border border-border p-4 transition-all cursor-pointer",
        "hover:shadow-md hover:border-primary/30",
        className
      )}
      onClick={onClick}
    >
      <div className="flex items-start gap-3">
        <Avatar className="size-10 shrink-0">
          <AvatarImage src={message.author.avatar} />
          <AvatarFallback>
            {message.author.name.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-medium text-foreground">{message.author.name}</span>
            {message.channel && (
              <>
                <span className="text-muted-foreground">·</span>
                <span className="text-primary">#{message.channel}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
            {message.timestamp && <span>Sent {message.timestamp}</span>}
            {message.reactions && (
              <>
                <span>·</span>
                <span>{message.reactions} reactions</span>
              </>
            )}
          </div>

          <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
            {message.content}
          </p>
        </div>
      </div>
    </div>
  )
}

interface PeopleGroupProps {
  title: string
  people: PersonResult[]
  className?: string
}

export function PeopleGroup({ title, people, className }: PeopleGroupProps) {
  return (
    <div className={cn("", className)}>
      <div className="flex items-center gap-2 mb-3">
        <div className="size-5 rounded bg-muted flex items-center justify-center">
          <svg className="size-3 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        </div>
        <h3 className="text-sm font-medium text-foreground">{title}</h3>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {people.map((person) => (
          <PersonCard key={person.id} person={person} />
        ))}
      </div>
    </div>
  )
}
