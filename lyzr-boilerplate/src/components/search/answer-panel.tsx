"use client"

import * as React from "react"
import { Sparkles, Copy, ThumbsUp, ThumbsDown, Share2, MoreHorizontal } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Streamdown } from "streamdown"

interface Citation {
  id: string
  title: string
  source: string
  url?: string
}

interface AnswerPanelProps {
  answer?: string
  citations?: Citation[]
  isStreaming?: boolean
  className?: string
}

export function AnswerPanel({
  answer,
  citations = [],
  isStreaming = false,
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
                Thinking...
              </span>
            )}
          </h3>
        </div>
      </div>

      <div className="pl-11">
        {isStreaming && !answer ? (
          <div className="space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-[95%]" />
            <Skeleton className="h-4 w-[88%]" />
            <Skeleton className="h-4 w-[92%]" />
            <Skeleton className="h-4 w-[70%]" />
          </div>
        ) : (
          <div className="prose prose-sm dark:prose-invert max-w-none [&_p]:text-foreground [&_p]:leading-relaxed [&_ul]:text-foreground [&_ol]:text-foreground [&_li]:text-foreground [&_h1]:text-foreground [&_h2]:text-foreground [&_h3]:text-foreground [&_strong]:text-foreground [&_code]:text-foreground [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_pre]:bg-muted [&_pre]:border [&_pre]:border-border">
            <Streamdown>
              {answer || ""}
            </Streamdown>
            {isStreaming && (
              <span className="inline-block w-2 h-4 bg-primary ml-0.5 animate-pulse" />
            )}
          </div>
        )}

        {citations.length > 0 && (
          <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border/50">
            <span className="text-xs text-muted-foreground">Sources:</span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {citations.map((citation, index) => (
                <a
                  key={citation.id}
                  href={citation.url}
                  className="inline-flex items-center gap-1 px-2 py-0.5 bg-muted rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                >
                  <span className="text-primary font-medium">[{index + 1}]</span>
                  <span className="truncate max-w-[150px]">{citation.title}</span>
                </a>
              ))}
            </div>
          </div>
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
