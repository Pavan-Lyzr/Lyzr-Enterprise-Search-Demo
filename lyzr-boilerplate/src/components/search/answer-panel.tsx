"use client"

import * as React from "react"
import { Sparkles, Copy, ThumbsUp, ThumbsDown, Share2, MoreHorizontal, CheckCircle2, Loader2, ChevronDown, ChevronRight, Search, User, Clock } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

interface Citation {
  id: string
  title: string
  source: string
  sourceIcon?: string
  url?: string
  author?: string
  timestamp?: string
}

interface SourceDocument {
  id: string
  title: string
  snippet: string
  author?: string
  timestamp?: string
  url?: string
}

interface SourceSearchStep {
  id: string
  source: string
  sourceIcon: string
  status: "searching" | "found" | "done"
  message: string
  documentsFound?: number
  documents?: SourceDocument[]
  isExpanded?: boolean
}

interface FollowUpQuestion {
  id: string
  text: string
}

interface AnswerPanelProps {
  answer?: string
  citations?: Citation[]
  searchSteps?: SourceSearchStep[]
  followUps?: FollowUpQuestion[]
  isStreaming?: boolean
  isSearchingSources?: boolean
  onToggleStep?: (stepId: string) => void
  onFollowUp?: (question: string) => void
  className?: string
}

function ClickableContent({ content }: { content: string }) {
  const parts = content.split(/(@\w+|\*\*\[.*?\]\(.*?\)\*\*|\[.*?\]\(.*?\)|#\w+(?:-\w+)*)/g)
  
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("@")) {
          return (
            <span
              key={index}
              className="text-primary font-medium cursor-pointer hover:underline bg-primary/10 px-1 rounded"
            >
              {part}
            </span>
          )
        }
        if (part.startsWith("#")) {
          return (
            <span
              key={index}
              className="text-blue-600 font-medium cursor-pointer hover:underline bg-blue-500/10 px-1 rounded"
            >
              {part}
            </span>
          )
        }
        if (part.match(/\*\*\[.*?\]\(.*?\)\*\*/)) {
          const match = part.match(/\*\*\[(.*?)\]\((.*?)\)\*\*/)
          if (match) {
            return (
              <a
                key={index}
                href={match[2]}
                className="text-primary font-semibold cursor-pointer hover:underline"
              >
                {match[1]}
              </a>
            )
          }
        }
        if (part.match(/\[.*?\]\(.*?\)/)) {
          const match = part.match(/\[(.*?)\]\((.*?)\)/)
          if (match) {
            return (
              <a
                key={index}
                href={match[2]}
                className="text-primary cursor-pointer hover:underline"
              >
                {match[1]}
              </a>
            )
          }
        }
        return <span key={index} dangerouslySetInnerHTML={{ __html: formatMarkdown(part) }} />
      })}
    </>
  )
}

function formatMarkdown(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code class="bg-muted px-1 py-0.5 rounded text-sm">$1</code>')
}

function AnswerContent({ answer }: { answer: string }) {
  const lines = answer.split('\n')
  
  return (
    <div className="prose prose-sm dark:prose-invert max-w-none space-y-3">
      {lines.map((line, index) => {
        if (!line.trim()) return <div key={index} className="h-2" />
        
        if (line.startsWith('## ')) {
          return (
            <h2 key={index} className="text-base font-semibold text-foreground mt-4 mb-2">
              {line.replace('## ', '')}
            </h2>
          )
        }
        
        if (line.startsWith('**') && line.includes('.')) {
          return (
            <h3 key={index} className="text-sm font-semibold text-foreground mt-3 mb-1">
              <ClickableContent content={line} />
            </h3>
          )
        }
        
        if (line.startsWith('- ')) {
          return (
            <li key={index} className="text-foreground ml-4 list-disc">
              <ClickableContent content={line.replace('- ', '')} />
            </li>
          )
        }
        
        return (
          <p key={index} className="text-foreground leading-relaxed">
            <ClickableContent content={line} />
          </p>
        )
      })}
    </div>
  )
}

function FollowUpQuestions({ questions, onFollowUp }: { questions: FollowUpQuestion[]; onFollowUp?: (q: string) => void }) {
  return (
    <div className="mt-6 space-y-2">
      {questions.map((q) => (
        <button
          key={q.id}
          onClick={() => onFollowUp?.(q.text)}
          className="w-full flex items-center gap-3 p-3 rounded-lg border border-border hover:border-primary/30 hover:bg-muted/50 transition-all text-left group"
        >
          <Search className="size-4 text-primary shrink-0" />
          <span className="text-sm text-foreground group-hover:text-primary transition-colors">{q.text}</span>
        </button>
      ))}
    </div>
  )
}

function SourceDocumentItem({ doc, sourceIcon }: { doc: SourceDocument; sourceIcon: string }) {
  return (
    <div className="group cursor-pointer hover:bg-muted/50 rounded-lg p-3 -mx-3 transition-colors">
      <div className="flex items-start gap-3">
        <div className="size-8 rounded-lg bg-white shadow-sm flex items-center justify-center shrink-0 mt-0.5">
          <img
            src={sourceIcon}
            alt=""
            className="size-5 object-contain"
          />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium text-primary hover:underline cursor-pointer line-clamp-1">
            {doc.title}
          </h4>
          <p className="text-sm text-foreground mt-1 line-clamp-2 leading-relaxed">
            {doc.snippet}
          </p>
          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
            {doc.author && (
              <span className="flex items-center gap-1">
                <User className="size-3" />
                {doc.author}
              </span>
            )}
            {doc.timestamp && (
              <span className="flex items-center gap-1">
                <Clock className="size-3" />
                {doc.timestamp}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export function AnswerPanel({
  answer,
  citations: _citations = [],
  searchSteps = [],
  followUps = [],
  isStreaming = false,
  isSearchingSources = false,
  onToggleStep,
  onFollowUp,
  className,
}: AnswerPanelProps) {
  return (
    <div className={cn("bg-card rounded-2xl border border-border p-6", className)}>
      <div className="flex items-start gap-3 mb-4">
        <div className="flex items-center justify-center size-8 rounded-lg bg-gradient-to-r from-[#603BFC] to-[#A94FA1]">
          <Sparkles className="size-4 text-white" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            AI Answer
            {isStreaming && (
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground font-normal">
                <span className="size-1.5 bg-primary rounded-full animate-pulse" />
                {isSearchingSources ? "Searching sources..." : "Generating answer..."}
              </span>
            )}
          </h3>
        </div>
      </div>

      <div className="pl-11">
        {searchSteps.length > 0 && (
          <div className="mb-6 space-y-1">
            {searchSteps.map((step) => (
              <div key={step.id} className="border border-border rounded-lg overflow-hidden">
                <button
                  onClick={() => onToggleStep?.(step.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 transition-all hover:bg-muted/30",
                    step.status === "searching" && "bg-muted/30",
                    step.status === "done" && step.documentsFound === 0 && "bg-muted/20 opacity-70"
                  )}
                >
                  <div className="size-8 rounded-lg flex items-center justify-center bg-white shadow-sm shrink-0">
                    <img
                      src={step.sourceIcon}
                      alt={step.source}
                      className="size-5 object-contain"
                    />
                  </div>
                  <span className="text-sm font-medium text-foreground">{step.source}</span>
                  <div className="flex-1" />
                  {step.status === "searching" && (
                    <Loader2 className="size-4 text-muted-foreground animate-spin" />
                  )}
                  {step.status === "found" && (
                    <>
                      <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <CheckCircle2 className="size-4" />
                        {step.documentsFound} {step.documentsFound === 1 ? 'result' : 'results'}
                      </span>
                      {step.documents && step.documents.length > 0 && (
                        step.isExpanded ? (
                          <ChevronDown className="size-4 text-muted-foreground ml-1" />
                        ) : (
                          <ChevronRight className="size-4 text-muted-foreground ml-1" />
                        )
                      )}
                    </>
                  )}
                  {step.status === "done" && step.documentsFound === 0 && (
                    <span className="text-sm text-muted-foreground">No results</span>
                  )}
                </button>
                
                {(step.isExpanded || step.status === "searching") && step.documents && step.documents.length > 0 && (
                  <div className="border-t border-border bg-muted/20 px-4 py-3">
                    <div className="space-y-1">
                      {step.documents.map((doc) => (
                        <SourceDocumentItem 
                          key={doc.id} 
                          doc={doc} 
                          sourceIcon={step.sourceIcon}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {step.status === "searching" && (!step.documents || step.documents.length === 0) && (
                  <div className="border-t border-border bg-muted/20 px-4 py-3">
                    <div className="space-y-3">
                      <div className="flex items-start gap-3 animate-pulse">
                        <div className="size-8 rounded-lg bg-muted shrink-0" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-muted rounded w-3/4" />
                          <div className="h-3 bg-muted rounded w-full" />
                          <div className="h-3 bg-muted rounded w-2/3" />
                        </div>
                      </div>
                      <div className="flex items-start gap-3 animate-pulse">
                        <div className="size-8 rounded-lg bg-muted shrink-0" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-muted rounded w-2/3" />
                          <div className="h-3 bg-muted rounded w-full" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {isStreaming && !answer && searchSteps.length === 0 ? (
          <div className="space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-[95%]" />
            <Skeleton className="h-4 w-[88%]" />
            <Skeleton className="h-4 w-[92%]" />
            <Skeleton className="h-4 w-[70%]" />
          </div>
        ) : answer ? (
          <div>
            <AnswerContent answer={answer} />
            {isStreaming && (
              <span className="inline-block w-2 h-4 bg-primary ml-0.5 animate-pulse" />
            )}
          </div>
        ) : null}

        {followUps.length > 0 && !isStreaming && (
          <FollowUpQuestions questions={followUps} onFollowUp={onFollowUp} />
        )}

        <div className="flex items-center gap-1 mt-4">
          <Button variant="ghost" size="sm" className="h-7 px-2 text-muted-foreground">
            <Copy className="size-3.5" />
          </Button>
          <Button variant="ghost" size="sm" className="h-7 px-2 text-muted-foreground">
            <ThumbsUp className="size-3.5" />
          </Button>
          <Button variant="ghost" size="sm" className="h-7 px-2 text-muted-foreground">
            <ThumbsDown className="size-3.5" />
          </Button>
          <Button variant="ghost" size="sm" className="h-7 px-2 text-muted-foreground">
            <Share2 className="size-3.5" />
          </Button>
          <Button variant="ghost" size="sm" className="h-7 px-2 text-muted-foreground">
            <MoreHorizontal className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}

export function AnswerPanelSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("bg-card rounded-2xl border border-border p-6", className)}>
      <div className="flex items-start gap-3 mb-4">
        <Skeleton className="size-8 rounded-lg" />
        <Skeleton className="h-5 w-24" />
      </div>
      <div className="pl-11 space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-[95%]" />
        <Skeleton className="h-4 w-[88%]" />
        <Skeleton className="h-4 w-[92%]" />
        <Skeleton className="h-4 w-[70%]" />
      </div>
    </div>
  )
}
