'use client'

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { callAIAgent, type AIAgentResponse } from '@/lib/aiAgent'
import { FiHome, FiHash, FiVideo, FiBell, FiUser, FiThumbsUp, FiThumbsDown, FiFlag, FiSend, FiPlay, FiChevronUp, FiChevronDown, FiSearch, FiPlus, FiCheck, FiX, FiAlertTriangle, FiMessageSquare, FiShare2, FiEye, FiClock, FiTrendingUp, FiShield, FiSettings, FiFilter, FiRefreshCw } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

// ---- Constants ----
const TOPIC_MOD_AGENT = '69995f03a63b170a3b817057'
const FEED_CURATION_AGENT = '69995f04bdf6b4ca4c1bee54'
const CONTENT_MOD_AGENT = '69995f04746ef9435cac7e4e'

// ---- Types ----
interface TopicModerationResult {
  approved: boolean
  topic_title: string
  balance_score: number
  clarity_score: number
  feedback: string
  concerns: string[]
  suggested_revision: string
}

interface FeedCurationResult {
  ranked_videos: Array<{ id: string; rank: number; score: number; reason: string }>
  curation_rationale: string
  diversity_score: number
  cross_spectrum_highlight: string
  feed_summary: string
}

interface ContentModerationResult {
  approved: boolean
  confidence: number
  violation_type: string
  severity: string
  reasoning: string
  flags: string[]
  action_recommended: string
}

type PoliticalLean = 'left' | 'center-left' | 'center' | 'center-right' | 'right'
type VisibilityTier = 'full' | 'first' | 'anonymous'
type TabName = 'home' | 'topics' | 'create' | 'notifications' | 'profile'

interface MockVideo {
  id: string
  title: string
  topic: string
  creator: string
  lean: PoliticalLean
  upvotes: number
  downvotes: number
  comments: number
  shares: number
  views: number
  crossSpectrumScore: number
  timestamp: string
  transcript: string
}

interface MockTopic {
  id: string
  title: string
  description: string
  responses: number
  status: 'active' | 'moderation' | 'closed'
}

interface Notification {
  id: string
  message: string
  icon: 'check' | 'video' | 'topic' | 'upvote' | 'shield'
  timestamp: string
  read: boolean
}

// ---- Mock Data ----
const MOCK_VIDEOS: MockVideo[] = [
  {
    id: 'v1',
    title: 'UBI Could Transform Our Safety Net',
    topic: 'Should universal basic income replace welfare programs?',
    creator: 'PolicyWatch',
    lean: 'center-left',
    upvotes: 2847,
    downvotes: 312,
    comments: 489,
    shares: 156,
    views: 18420,
    crossSpectrumScore: 87,
    timestamp: '2h ago',
    transcript: 'Universal basic income presents a streamlined approach to welfare...',
  },
  {
    id: 'v2',
    title: 'Nuclear Energy: The Pragmatic Path Forward',
    topic: 'Is nuclear energy the best path to carbon neutrality?',
    creator: 'EnergyDebate',
    lean: 'center',
    upvotes: 3921,
    downvotes: 198,
    comments: 672,
    shares: 301,
    views: 24100,
    crossSpectrumScore: 94,
    timestamp: '4h ago',
    transcript: 'When we examine the data on energy density and carbon output...',
  },
  {
    id: 'v3',
    title: 'Social Media as Public Utilities: A Conservative Case',
    topic: 'Should social media platforms be regulated as public utilities?',
    creator: 'FreeMarketView',
    lean: 'center-right',
    upvotes: 1563,
    downvotes: 487,
    comments: 341,
    shares: 89,
    views: 11200,
    crossSpectrumScore: 72,
    timestamp: '6h ago',
    transcript: 'Even from a free-market perspective, the monopolistic nature of platforms...',
  },
  {
    id: 'v4',
    title: 'Remote Work and the Inequality Gap',
    topic: 'Is remote work policy good for economic equality?',
    creator: 'LaborVoices',
    lean: 'left',
    upvotes: 2105,
    downvotes: 256,
    comments: 513,
    shares: 178,
    views: 15800,
    crossSpectrumScore: 81,
    timestamp: '8h ago',
    transcript: 'The shift to remote work has widened certain economic divides...',
  },
  {
    id: 'v5',
    title: 'Lowering the Voting Age: Youth Perspectives',
    topic: 'Should the voting age be lowered to 16?',
    creator: 'CivicYouth',
    lean: 'center-left',
    upvotes: 1832,
    downvotes: 921,
    comments: 782,
    shares: 234,
    views: 19400,
    crossSpectrumScore: 65,
    timestamp: '12h ago',
    transcript: 'Young people at 16 are already contributing to their communities...',
  },
  {
    id: 'v6',
    title: 'Charter Schools: Data-Driven Analysis',
    topic: 'Are charter schools beneficial for education?',
    creator: 'EduAnalytics',
    lean: 'right',
    upvotes: 1247,
    downvotes: 389,
    comments: 298,
    shares: 112,
    views: 9800,
    crossSpectrumScore: 76,
    timestamp: '1d ago',
    transcript: 'Looking at outcomes data across 15 states, charter schools show...',
  },
  {
    id: 'v7',
    title: 'Welfare Reform: Finding Middle Ground',
    topic: 'Should universal basic income replace welfare programs?',
    creator: 'BipartisanHub',
    lean: 'center',
    upvotes: 3104,
    downvotes: 167,
    comments: 445,
    shares: 267,
    views: 21300,
    crossSpectrumScore: 92,
    timestamp: '1d ago',
    transcript: 'Both sides of the aisle can agree that the current welfare system needs reform...',
  },
  {
    id: 'v8',
    title: 'Energy Independence Through Nuclear',
    topic: 'Is nuclear energy the best path to carbon neutrality?',
    creator: 'ConservativeClimate',
    lean: 'center-right',
    upvotes: 2456,
    downvotes: 301,
    comments: 389,
    shares: 198,
    views: 16700,
    crossSpectrumScore: 83,
    timestamp: '2d ago',
    transcript: 'National security and environmental goals align perfectly with nuclear...',
  },
]

const MOCK_TOPICS: MockTopic[] = [
  { id: 't1', title: 'Should universal basic income replace welfare programs?', description: 'Exploring whether a universal basic income would be more effective than current welfare structures in reducing poverty.', responses: 24, status: 'active' },
  { id: 't2', title: 'Is nuclear energy the best path to carbon neutrality?', description: 'Debating the role of nuclear power in achieving net-zero carbon emissions by 2050.', responses: 31, status: 'active' },
  { id: 't3', title: 'Should social media platforms be regulated as public utilities?', description: 'Examining whether large social media companies should face utility-style regulation.', responses: 18, status: 'active' },
  { id: 't4', title: 'Is remote work policy good for economic equality?', description: 'Analyzing the impact of remote work policies on economic inequality across demographics.', responses: 15, status: 'active' },
  { id: 't5', title: 'Should the voting age be lowered to 16?', description: 'Considering the case for and against extending voting rights to 16-year-olds.', responses: 27, status: 'moderation' },
  { id: 't6', title: 'Are charter schools beneficial for education?', description: 'Weighing the evidence on charter school performance compared to public schools.', responses: 12, status: 'active' },
]

const MOCK_NOTIFICATIONS: Notification[] = [
  { id: 'n1', message: 'Your video on "UBI and Welfare" was approved by moderators', icon: 'check', timestamp: '10m ago', read: false },
  { id: 'n2', message: 'New response to "Nuclear Energy" topic you follow', icon: 'video', timestamp: '1h ago', read: false },
  { id: 'n3', message: 'Your suggested topic "AI Regulation" was approved', icon: 'topic', timestamp: '3h ago', read: false },
  { id: 'n4', message: 'PolicyWatch upvoted your video', icon: 'upvote', timestamp: '5h ago', read: true },
  { id: 'n5', message: 'Content moderation update: your report was reviewed', icon: 'shield', timestamp: '8h ago', read: true },
  { id: 'n6', message: 'BipartisanHub responded to your comment', icon: 'video', timestamp: '12h ago', read: true },
  { id: 'n7', message: 'EduAnalytics upvoted your video on charter schools', icon: 'upvote', timestamp: '1d ago', read: true },
]

// ---- Helpers ----
function safeParseResult(raw: any): any {
  if (!raw) return {}
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw)
    } catch {
      return { text: raw }
    }
  }
  return raw
}

function getLeanColor(lean: PoliticalLean): string {
  switch (lean) {
    case 'left': return 'bg-blue-500'
    case 'center-left': return 'bg-blue-400'
    case 'center': return 'bg-purple-500'
    case 'center-right': return 'bg-red-400'
    case 'right': return 'bg-red-500'
  }
}

function getLeanLabel(lean: PoliticalLean): string {
  switch (lean) {
    case 'left': return 'Left'
    case 'center-left': return 'Center-Left'
    case 'center': return 'Center'
    case 'center-right': return 'Center-Right'
    case 'right': return 'Right'
  }
}

function getLeanGradient(lean: PoliticalLean): string {
  switch (lean) {
    case 'left': return 'from-blue-900 via-blue-800 to-indigo-900'
    case 'center-left': return 'from-blue-900 via-indigo-800 to-purple-900'
    case 'center': return 'from-purple-900 via-violet-800 to-purple-900'
    case 'center-right': return 'from-purple-900 via-rose-800 to-red-900'
    case 'right': return 'from-red-900 via-rose-800 to-red-900'
  }
}

function formatNumber(n: number): string {
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k'
  return String(n)
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 font-serif">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1 font-serif">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2 font-serif">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

// ---- ErrorBoundary ----
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2 font-serif">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---- Spectrum Bar Component ----
function SpectrumBar({ lean }: { lean: PoliticalLean }) {
  const positions: Record<PoliticalLean, string> = {
    'left': 'left-[10%]',
    'center-left': 'left-[30%]',
    'center': 'left-[50%]',
    'center-right': 'left-[70%]',
    'right': 'left-[90%]',
  }
  return (
    <div className="relative w-20 h-2 rounded-none overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-purple-500 to-red-600 opacity-40" />
      <div className={`absolute top-0 h-full w-2 ${getLeanColor(lean)} ${positions[lean]} -translate-x-1/2`} />
    </div>
  )
}

// ---- Score Bar ----
function ScoreBar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = Math.min((value / max) * 100, 100)
  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center">
        <span className="text-xs text-muted-foreground tracking-tight">{label}</span>
        <span className="text-xs font-medium">{value}/{max}</span>
      </div>
      <div className="h-1.5 bg-muted overflow-hidden">
        <div className="h-full bg-foreground transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

// ---- Loading Spinner ----
function Spinner({ text }: { text?: string }) {
  return (
    <div className="flex items-center gap-3 py-4">
      <FiRefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />
      <span className="text-sm text-muted-foreground tracking-tight">{text ?? 'Processing...'}</span>
    </div>
  )
}

// ---- Notification Icon ----
function NotificationIcon({ type }: { type: Notification['icon'] }) {
  switch (type) {
    case 'check': return <FiCheck className="h-4 w-4 text-green-400" />
    case 'video': return <FiVideo className="h-4 w-4 text-blue-400" />
    case 'topic': return <FiHash className="h-4 w-4 text-purple-400" />
    case 'upvote': return <FiThumbsUp className="h-4 w-4 text-amber-400" />
    case 'shield': return <FiShield className="h-4 w-4 text-red-400" />
  }
}

// ---- Home Feed Screen ----
function HomeFeedScreen({
  videos,
  currentIndex,
  setCurrentIndex,
  loading,
  onRefresh,
  curationResult,
  activeAgentId,
}: {
  videos: MockVideo[]
  currentIndex: number
  setCurrentIndex: (i: number) => void
  loading: boolean
  onRefresh: () => void
  curationResult: FeedCurationResult | null
  activeAgentId: string | null
}) {
  const video = videos[currentIndex]
  if (!video) return null

  const rankedInfo = Array.isArray(curationResult?.ranked_videos)
    ? curationResult.ranked_videos.find(rv => rv?.id === video.id)
    : null

  return (
    <div className="flex flex-col h-full">
      {/* Curation Banner */}
      {curationResult && (
        <div className="border-b border-border px-4 py-3 bg-secondary/50">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium tracking-tight uppercase text-muted-foreground">AI-Curated Feed</span>
            {typeof curationResult.diversity_score === 'number' && (
              <Badge variant="outline" className="text-xs">Diversity: {curationResult.diversity_score}/10</Badge>
            )}
          </div>
          {curationResult.feed_summary && (
            <p className="text-xs text-muted-foreground leading-relaxed">{curationResult.feed_summary}</p>
          )}
          {curationResult.cross_spectrum_highlight && (
            <div className="flex items-center gap-1.5 mt-1.5">
              <FiTrendingUp className="h-3 w-3 text-amber-400" />
              <span className="text-xs text-amber-400 tracking-tight">Cross-spectrum highlight: {curationResult.cross_spectrum_highlight}</span>
            </div>
          )}
        </div>
      )}

      {/* Video Card */}
      <div className="flex-1 relative overflow-hidden">
        {/* Video Background */}
        <div className={`absolute inset-0 bg-gradient-to-br ${getLeanGradient(video.lean)} flex items-center justify-center`}>
          <div className="text-center p-6">
            <div className="w-20 h-20 border-2 border-white/30 flex items-center justify-center mx-auto mb-4">
              <FiPlay className="h-8 w-8 text-white/70" />
            </div>
            <p className="text-white/50 text-xs tracking-widest uppercase">Video Simulation</p>
          </div>
        </div>

        {/* Topic Badge */}
        <div className="absolute top-4 left-4 right-16 z-10">
          <Badge variant="secondary" className="bg-black/60 text-white border-0 text-xs py-1 px-2.5 max-w-full truncate backdrop-blur-sm">
            {video.topic}
          </Badge>
        </div>

        {/* Cross Spectrum Badge */}
        {video.crossSpectrumScore >= 85 && (
          <div className="absolute top-4 right-4 z-10">
            <div className="bg-amber-500/90 text-black px-2 py-1 flex items-center gap-1 backdrop-blur-sm">
              <FiTrendingUp className="h-3 w-3" />
              <span className="text-xs font-bold">Bridge</span>
            </div>
          </div>
        )}

        {/* Ranked Score */}
        {rankedInfo && (
          <div className="absolute top-14 right-4 z-10">
            <div className="bg-black/60 text-white px-2 py-1 backdrop-blur-sm">
              <span className="text-xs">#{rankedInfo.rank}</span>
              {typeof rankedInfo.score === 'number' && (
                <span className="text-xs ml-1 text-muted-foreground">({rankedInfo.score})</span>
              )}
            </div>
          </div>
        )}

        {/* Creator Info */}
        <div className="absolute bottom-0 left-0 right-14 z-10 p-4 bg-gradient-to-t from-black/80 to-transparent">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-8 h-8 bg-white/20 flex items-center justify-center text-white text-xs font-bold backdrop-blur-sm">
              {video.creator.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <p className="text-white text-sm font-medium tracking-tight">{video.creator}</p>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 ${getLeanColor(video.lean)}`} />
                <span className="text-white/60 text-xs">{getLeanLabel(video.lean)}</span>
              </div>
            </div>
          </div>
          <h3 className="text-white font-serif font-bold text-base leading-tight mb-1">{video.title}</h3>
          <div className="flex items-center gap-3 text-white/50 text-xs">
            <span className="flex items-center gap-1"><FiEye className="h-3 w-3" />{formatNumber(video.views)}</span>
            <span className="flex items-center gap-1"><FiClock className="h-3 w-3" />{video.timestamp}</span>
          </div>
          {video.crossSpectrumScore > 0 && (
            <div className="mt-1.5">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-white/40">Cross-spectrum</span>
                <div className="flex-1 h-1 bg-white/10 overflow-hidden max-w-24">
                  <div className="h-full bg-amber-400" style={{ width: `${video.crossSpectrumScore}%` }} />
                </div>
                <span className="text-xs text-amber-400">{video.crossSpectrumScore}%</span>
              </div>
            </div>
          )}
        </div>

        {/* Engagement Panel - right side */}
        <div className="absolute right-3 bottom-28 z-10 flex flex-col items-center gap-5">
          <button className="flex flex-col items-center gap-0.5 group">
            <div className="w-10 h-10 bg-black/40 flex items-center justify-center backdrop-blur-sm group-hover:bg-white/20 transition-colors">
              <FiThumbsUp className="h-5 w-5 text-white" />
            </div>
            <span className="text-white text-xs">{formatNumber(video.upvotes)}</span>
          </button>
          <button className="flex flex-col items-center gap-0.5 group">
            <div className="w-10 h-10 bg-black/40 flex items-center justify-center backdrop-blur-sm group-hover:bg-white/20 transition-colors">
              <FiThumbsDown className="h-5 w-5 text-white" />
            </div>
            <span className="text-white text-xs">{formatNumber(video.downvotes)}</span>
          </button>
          <button className="flex flex-col items-center gap-0.5 group">
            <div className="w-10 h-10 bg-black/40 flex items-center justify-center backdrop-blur-sm group-hover:bg-white/20 transition-colors">
              <FiMessageSquare className="h-5 w-5 text-white" />
            </div>
            <span className="text-white text-xs">{formatNumber(video.comments)}</span>
          </button>
          <button className="flex flex-col items-center gap-0.5 group">
            <div className="w-10 h-10 bg-black/40 flex items-center justify-center backdrop-blur-sm group-hover:bg-white/20 transition-colors">
              <FiShare2 className="h-5 w-5 text-white" />
            </div>
            <span className="text-white text-xs">{formatNumber(video.shares)}</span>
          </button>
          <button className="flex flex-col items-center gap-0.5 group">
            <div className="w-10 h-10 bg-black/40 flex items-center justify-center backdrop-blur-sm group-hover:bg-white/20 transition-colors">
              <FiFlag className="h-5 w-5 text-white/60" />
            </div>
          </button>
        </div>

        {/* Navigation Arrows */}
        <div className="absolute left-1/2 -translate-x-1/2 top-16 z-10">
          <button
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex(currentIndex - 1)}
            className="w-8 h-8 bg-black/40 flex items-center justify-center backdrop-blur-sm text-white disabled:opacity-20 hover:bg-white/20 transition-colors"
          >
            <FiChevronUp className="h-5 w-5" />
          </button>
        </div>
        <div className="absolute left-1/2 -translate-x-1/2 bottom-4 z-10">
          <button
            disabled={currentIndex >= videos.length - 1}
            onClick={() => setCurrentIndex(currentIndex + 1)}
            className="w-8 h-8 bg-black/40 flex items-center justify-center backdrop-blur-sm text-white disabled:opacity-20 hover:bg-white/20 transition-colors"
          >
            <FiChevronDown className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Refresh Bar */}
      <div className="border-t border-border px-4 py-3 bg-card flex items-center justify-between">
        <span className="text-xs text-muted-foreground tracking-tight">
          {currentIndex + 1} / {videos.length} videos
        </span>
        <Button variant="outline" size="sm" onClick={onRefresh} disabled={loading} className="text-xs gap-2 h-8">
          <FiRefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Curating...' : 'Curate Feed'}
        </Button>
      </div>

      {/* Curation Rationale */}
      {curationResult?.curation_rationale && (
        <div className="border-t border-border px-4 py-3 bg-card">
          <p className="text-xs text-muted-foreground italic leading-relaxed">{curationResult.curation_rationale}</p>
        </div>
      )}
    </div>
  )
}

// ---- Topics Screen ----
function TopicsScreen({
  topics,
  showForm,
  setShowForm,
  topicForm,
  setTopicForm,
  onSubmitTopic,
  loading,
  moderationResult,
  activeAgentId,
}: {
  topics: MockTopic[]
  showForm: boolean
  setShowForm: (b: boolean) => void
  topicForm: { title: string; description: string; framing: string }
  setTopicForm: React.Dispatch<React.SetStateAction<{ title: string; description: string; framing: string }>>
  onSubmitTopic: () => void
  loading: boolean
  moderationResult: TopicModerationResult | null
  activeAgentId: string | null
}) {
  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-4 pb-8" style={{ letterSpacing: '-0.02em', lineHeight: '1.7' }}>
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold font-serif tracking-tight">Debate Topics</h1>
          <Button variant="outline" size="sm" onClick={() => setShowForm(!showForm)} className="text-xs gap-2 h-8">
            {showForm ? <FiX className="h-3 w-3" /> : <FiPlus className="h-3 w-3" />}
            {showForm ? 'Cancel' : 'Suggest Topic'}
          </Button>
        </div>

        {/* Suggest Topic Form */}
        {showForm && (
          <Card className="border border-border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-serif">Suggest a Debate Topic</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Topic Title *</Label>
                <Input
                  placeholder="e.g., Should AI be regulated by government?"
                  value={topicForm.title}
                  onChange={(e) => setTopicForm(prev => ({ ...prev, title: e.target.value }))}
                  className="text-sm bg-secondary/50"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Topic Description *</Label>
                <Textarea
                  placeholder="Describe what this debate should explore..."
                  value={topicForm.description}
                  onChange={(e) => setTopicForm(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                  className="text-sm bg-secondary/50"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Why This Topic Is Balanced *</Label>
                <Textarea
                  placeholder="Explain why this topic invites perspectives from both sides..."
                  value={topicForm.framing}
                  onChange={(e) => setTopicForm(prev => ({ ...prev, framing: e.target.value }))}
                  rows={3}
                  className="text-sm bg-secondary/50"
                />
              </div>
              <Button
                onClick={onSubmitTopic}
                disabled={loading || !topicForm.title.trim() || !topicForm.description.trim()}
                className="w-full text-sm gap-2"
              >
                {loading ? (
                  <>
                    <FiRefreshCw className="h-3 w-3 animate-spin" />
                    Moderating...
                  </>
                ) : (
                  <>
                    <FiSend className="h-3 w-3" />
                    Submit for Moderation
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Moderation Result */}
        {moderationResult && (
          <Card className="border border-border bg-card">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                {moderationResult.approved ? (
                  <div className="w-6 h-6 bg-green-500/20 flex items-center justify-center">
                    <FiCheck className="h-4 w-4 text-green-400" />
                  </div>
                ) : (
                  <div className="w-6 h-6 bg-red-500/20 flex items-center justify-center">
                    <FiX className="h-4 w-4 text-red-400" />
                  </div>
                )}
                <CardTitle className="text-sm font-serif">
                  {moderationResult.approved ? 'Topic Approved' : 'Topic Needs Revision'}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {moderationResult.topic_title && (
                <div>
                  <Label className="text-xs text-muted-foreground">Topic Title</Label>
                  <p className="text-sm font-medium">{moderationResult.topic_title}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                {typeof moderationResult.balance_score === 'number' && (
                  <ScoreBar label="Balance Score" value={moderationResult.balance_score} max={10} />
                )}
                {typeof moderationResult.clarity_score === 'number' && (
                  <ScoreBar label="Clarity Score" value={moderationResult.clarity_score} max={10} />
                )}
              </div>

              {moderationResult.feedback && (
                <div>
                  <Label className="text-xs text-muted-foreground">Feedback</Label>
                  <div className="mt-1 text-sm text-foreground/90 leading-relaxed">{renderMarkdown(moderationResult.feedback)}</div>
                </div>
              )}

              {Array.isArray(moderationResult.concerns) && moderationResult.concerns.length > 0 && (
                <div>
                  <Label className="text-xs text-muted-foreground">Concerns</Label>
                  <div className="mt-1 space-y-1">
                    {moderationResult.concerns.map((c, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm">
                        <FiAlertTriangle className="h-3 w-3 text-amber-400 mt-1 flex-shrink-0" />
                        <span className="text-foreground/80">{c}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {moderationResult.suggested_revision && (
                <div>
                  <Label className="text-xs text-muted-foreground">Suggested Revision</Label>
                  <p className="text-sm mt-1 p-3 bg-secondary/50 border border-border text-foreground/90 leading-relaxed">{moderationResult.suggested_revision}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Topic List */}
        <div className="space-y-3">
          {topics.map((topic) => (
            <Card key={topic.id} className="border border-border bg-card hover:bg-secondary/30 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-serif font-bold leading-snug">{topic.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{topic.description}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <Badge
                      variant={topic.status === 'active' ? 'default' : topic.status === 'moderation' ? 'secondary' : 'outline'}
                      className="text-xs"
                    >
                      {topic.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{topic.responses} responses</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </ScrollArea>
  )
}

// ---- Create Screen ----
function CreateScreen({
  topics,
  createForm,
  setCreateForm,
  onSubmit,
  loading,
  contentResult,
  activeAgentId,
}: {
  topics: MockTopic[]
  createForm: {
    topic: string
    videoTitle: string
    transcript: string
    lean: PoliticalLean
    visibility: VisibilityTier
  }
  setCreateForm: React.Dispatch<React.SetStateAction<{
    topic: string
    videoTitle: string
    transcript: string
    lean: PoliticalLean
    visibility: VisibilityTier
  }>>
  onSubmit: () => void
  loading: boolean
  contentResult: ContentModerationResult | null
  activeAgentId: string | null
}) {
  const severityColor = (s: string) => {
    const sl = (s ?? '').toLowerCase()
    if (sl === 'none' || sl === '') return 'text-green-400'
    if (sl === 'low') return 'text-yellow-400'
    if (sl === 'medium') return 'text-amber-400'
    if (sl === 'high') return 'text-red-400'
    if (sl === 'critical') return 'text-red-500'
    return 'text-muted-foreground'
  }

  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-4 pb-8" style={{ letterSpacing: '-0.02em', lineHeight: '1.7' }}>
        <h1 className="text-xl font-bold font-serif tracking-tight">Create Debate Video</h1>

        <Card className="border border-border bg-card">
          <CardContent className="p-4 space-y-4">
            {/* Topic Selection */}
            <div className="space-y-1.5">
              <Label className="text-xs">Select Topic *</Label>
              <Select value={createForm.topic} onValueChange={(val) => setCreateForm(prev => ({ ...prev, topic: val }))}>
                <SelectTrigger className="bg-secondary/50 text-sm">
                  <SelectValue placeholder="Choose a debate topic" />
                </SelectTrigger>
                <SelectContent>
                  {topics.filter(t => t.status === 'active').map((t) => (
                    <SelectItem key={t.id} value={t.title} className="text-sm">{t.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Video Title */}
            <div className="space-y-1.5">
              <Label className="text-xs">Video Title *</Label>
              <Input
                placeholder="Give your video a title"
                value={createForm.videoTitle}
                onChange={(e) => setCreateForm(prev => ({ ...prev, videoTitle: e.target.value }))}
                className="text-sm bg-secondary/50"
              />
            </div>

            {/* Transcript */}
            <div className="space-y-1.5">
              <Label className="text-xs">Video Transcript / Content *</Label>
              <Textarea
                placeholder="Write what you would say in your video..."
                value={createForm.transcript}
                onChange={(e) => setCreateForm(prev => ({ ...prev, transcript: e.target.value }))}
                rows={6}
                className="text-sm bg-secondary/50"
              />
            </div>

            {/* Political Lean */}
            <div className="space-y-2">
              <Label className="text-xs">Political Self-Identification</Label>
              <RadioGroup
                value={createForm.lean}
                onValueChange={(val) => setCreateForm(prev => ({ ...prev, lean: val as PoliticalLean }))}
                className="flex flex-wrap gap-3"
              >
                {(['left', 'center-left', 'center', 'center-right', 'right'] as PoliticalLean[]).map((l) => (
                  <div key={l} className="flex items-center gap-1.5">
                    <RadioGroupItem value={l} id={`lean-${l}`} />
                    <Label htmlFor={`lean-${l}`} className="text-xs cursor-pointer flex items-center gap-1">
                      <div className={`w-2 h-2 ${getLeanColor(l)}`} />
                      {getLeanLabel(l)}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            {/* Visibility Tier */}
            <div className="space-y-2">
              <Label className="text-xs">Visibility Tier</Label>
              <RadioGroup
                value={createForm.visibility}
                onValueChange={(val) => setCreateForm(prev => ({ ...prev, visibility: val as VisibilityTier }))}
                className="space-y-2"
              >
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="full" id="vis-full" />
                  <Label htmlFor="vis-full" className="text-xs cursor-pointer">Full Name</Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="first" id="vis-first" />
                  <Label htmlFor="vis-first" className="text-xs cursor-pointer">First Name Only</Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="anonymous" id="vis-anon" />
                  <Label htmlFor="vis-anon" className="text-xs cursor-pointer">Verified Anonymous</Label>
                </div>
              </RadioGroup>
            </div>

            <Separator />

            {/* Submit */}
            <Button
              onClick={onSubmit}
              disabled={loading || !createForm.topic || !createForm.videoTitle.trim() || !createForm.transcript.trim()}
              className="w-full text-sm gap-2"
            >
              {loading ? (
                <>
                  <FiRefreshCw className="h-3 w-3 animate-spin" />
                  Moderating Content...
                </>
              ) : (
                <>
                  <FiShield className="h-3 w-3" />
                  Submit for Content Review
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Content Moderation Result */}
        {contentResult && (
          <Card className="border border-border bg-card">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                {contentResult.approved ? (
                  <div className="w-8 h-8 bg-green-500/20 flex items-center justify-center">
                    <FiCheck className="h-5 w-5 text-green-400" />
                  </div>
                ) : (
                  <div className="w-8 h-8 bg-red-500/20 flex items-center justify-center">
                    <FiAlertTriangle className="h-5 w-5 text-red-400" />
                  </div>
                )}
                <div>
                  <CardTitle className="text-sm font-serif">
                    {contentResult.approved ? 'Content Approved' : 'Content Flagged'}
                  </CardTitle>
                  {contentResult.action_recommended && (
                    <p className="text-xs text-muted-foreground mt-0.5">Action: {contentResult.action_recommended}</p>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Confidence Meter */}
              {typeof contentResult.confidence === 'number' && (
                <ScoreBar label="Confidence" value={Math.round(contentResult.confidence * 100)} max={100} />
              )}

              {/* Violation & Severity */}
              <div className="grid grid-cols-2 gap-4">
                {contentResult.violation_type && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Violation Type</Label>
                    <p className="text-sm font-medium mt-0.5">{contentResult.violation_type}</p>
                  </div>
                )}
                {contentResult.severity && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Severity</Label>
                    <p className={`text-sm font-medium mt-0.5 uppercase tracking-wider ${severityColor(contentResult.severity)}`}>
                      {contentResult.severity}
                    </p>
                  </div>
                )}
              </div>

              {/* Reasoning */}
              {contentResult.reasoning && (
                <div>
                  <Label className="text-xs text-muted-foreground">Reasoning</Label>
                  <div className="mt-1 text-sm text-foreground/90 leading-relaxed">{renderMarkdown(contentResult.reasoning)}</div>
                </div>
              )}

              {/* Flags */}
              {Array.isArray(contentResult.flags) && contentResult.flags.length > 0 && (
                <div>
                  <Label className="text-xs text-muted-foreground">Flags</Label>
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    {contentResult.flags.map((flag, i) => (
                      <Badge key={i} variant="outline" className="text-xs">
                        <FiFlag className="h-2.5 w-2.5 mr-1" />
                        {flag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </ScrollArea>
  )
}

// ---- Notifications Screen ----
function NotificationsScreen({ notifications }: { notifications: Notification[] }) {
  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-1 pb-8" style={{ letterSpacing: '-0.02em', lineHeight: '1.7' }}>
        <h1 className="text-xl font-bold font-serif tracking-tight mb-4">Notifications</h1>
        {notifications.map((n) => (
          <div
            key={n.id}
            className={`flex items-start gap-3 p-3 border-b border-border transition-colors ${n.read ? 'opacity-60' : 'bg-secondary/30'}`}
          >
            <div className="w-8 h-8 bg-muted flex items-center justify-center flex-shrink-0 mt-0.5">
              <NotificationIcon type={n.icon} />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-sm leading-relaxed ${n.read ? 'text-muted-foreground' : 'text-foreground'}`}>
                {n.message}
              </p>
              <span className="text-xs text-muted-foreground mt-0.5 block">{n.timestamp}</span>
            </div>
            {!n.read && <div className="w-2 h-2 bg-accent mt-2 flex-shrink-0" />}
          </div>
        ))}
      </div>
    </ScrollArea>
  )
}

// ---- Profile Screen ----
function ProfileScreen({
  profileLean,
  setProfileLean,
  profileVisibility,
  setProfileVisibility,
}: {
  profileLean: PoliticalLean
  setProfileLean: (l: PoliticalLean) => void
  profileVisibility: VisibilityTier
  setProfileVisibility: (v: VisibilityTier) => void
}) {
  const mockStats = { videos: 12, topics: 4, upvotes: 3247, crossSpectrum: 78 }
  const mockHistory = [
    { title: 'Why I Changed My Mind on UBI', status: 'approved', views: 2340 },
    { title: 'Nuclear Energy: A Middle Ground', status: 'approved', views: 4120 },
    { title: 'Response to Charter School Debate', status: 'in review', views: 0 },
    { title: 'Remote Work From Both Sides', status: 'approved', views: 1890 },
  ]

  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-4 pb-8" style={{ letterSpacing: '-0.02em', lineHeight: '1.7' }}>
        <h1 className="text-xl font-bold font-serif tracking-tight">Profile</h1>

        {/* User Card */}
        <Card className="border border-border bg-card">
          <CardContent className="p-5">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-secondary flex items-center justify-center text-xl font-bold font-serif text-foreground">
                BD
              </div>
              <div>
                <h2 className="text-base font-serif font-bold">BridgeDebater</h2>
                <div className="flex items-center gap-2 mt-1">
                  <SpectrumBar lean={profileLean} />
                  <span className="text-xs text-muted-foreground">{getLeanLabel(profileLean)}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-2">
          <Card className="border border-border bg-card">
            <CardContent className="p-3 text-center">
              <p className="text-lg font-bold">{mockStats.videos}</p>
              <p className="text-xs text-muted-foreground">Videos</p>
            </CardContent>
          </Card>
          <Card className="border border-border bg-card">
            <CardContent className="p-3 text-center">
              <p className="text-lg font-bold">{mockStats.topics}</p>
              <p className="text-xs text-muted-foreground">Topics</p>
            </CardContent>
          </Card>
          <Card className="border border-border bg-card">
            <CardContent className="p-3 text-center">
              <p className="text-lg font-bold">{formatNumber(mockStats.upvotes)}</p>
              <p className="text-xs text-muted-foreground">Upvotes</p>
            </CardContent>
          </Card>
          <Card className="border border-border bg-card">
            <CardContent className="p-3 text-center">
              <p className="text-lg font-bold">{mockStats.crossSpectrum}%</p>
              <p className="text-xs text-muted-foreground">Bridge</p>
            </CardContent>
          </Card>
        </div>

        {/* Political Self-ID */}
        <Card className="border border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-serif">Political Self-Identification</CardTitle>
          </CardHeader>
          <CardContent>
            <RadioGroup
              value={profileLean}
              onValueChange={(val) => setProfileLean(val as PoliticalLean)}
              className="space-y-2"
            >
              {(['left', 'center-left', 'center', 'center-right', 'right'] as PoliticalLean[]).map((l) => (
                <div key={l} className="flex items-center gap-2">
                  <RadioGroupItem value={l} id={`profile-lean-${l}`} />
                  <Label htmlFor={`profile-lean-${l}`} className="text-sm cursor-pointer flex items-center gap-2">
                    <div className={`w-3 h-3 ${getLeanColor(l)}`} />
                    {getLeanLabel(l)}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </CardContent>
        </Card>

        {/* Visibility */}
        <Card className="border border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-serif">Visibility Tier</CardTitle>
          </CardHeader>
          <CardContent>
            <RadioGroup
              value={profileVisibility}
              onValueChange={(val) => setProfileVisibility(val as VisibilityTier)}
              className="space-y-2"
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem value="full" id="pvis-full" />
                <Label htmlFor="pvis-full" className="text-sm cursor-pointer">Full Name</Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="first" id="pvis-first" />
                <Label htmlFor="pvis-first" className="text-sm cursor-pointer">First Name Only</Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="anonymous" id="pvis-anon" />
                <Label htmlFor="pvis-anon" className="text-sm cursor-pointer">Verified Anonymous</Label>
              </div>
            </RadioGroup>
          </CardContent>
        </Card>

        {/* Video History */}
        <Card className="border border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-serif">Video History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {mockHistory.map((vid, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div>
                  <p className="text-sm font-medium">{vid.title}</p>
                  {vid.views > 0 && (
                    <span className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <FiEye className="h-3 w-3" />{formatNumber(vid.views)} views
                    </span>
                  )}
                </div>
                <Badge
                  variant={vid.status === 'approved' ? 'default' : 'secondary'}
                  className="text-xs"
                >
                  {vid.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </ScrollArea>
  )
}

// ---- Agent Status Section ----
function AgentStatus({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: TOPIC_MOD_AGENT, name: 'Topic Moderation', purpose: 'Reviews debate topics for balance and clarity' },
    { id: FEED_CURATION_AGENT, name: 'Feed Curation', purpose: 'Ranks and curates the video feed by engagement' },
    { id: CONTENT_MOD_AGENT, name: 'Content Moderation', purpose: 'Screens content for violations and hate speech' },
  ]

  return (
    <div className="border-t border-border bg-card px-4 py-3">
      <div className="flex items-center gap-2 mb-2">
        <FiShield className="h-3 w-3 text-muted-foreground" />
        <span className="text-xs text-muted-foreground font-medium uppercase tracking-widest">AI Agents</span>
      </div>
      <div className="space-y-1">
        {agents.map((a) => (
          <div key={a.id} className="flex items-center gap-2">
            <div className={`w-1.5 h-1.5 flex-shrink-0 ${activeAgentId === a.id ? 'bg-green-400 animate-pulse' : 'bg-muted-foreground/40'}`} />
            <span className="text-xs text-foreground/80 font-medium">{a.name}</span>
            <span className="text-xs text-muted-foreground hidden sm:inline">-- {a.purpose}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ============================================================
// MAIN PAGE
// ============================================================
export default function Page() {
  // Navigation
  const [activeTab, setActiveTab] = useState<TabName>('home')

  // Sample data toggle
  const [sampleData, setSampleData] = useState(false)

  // Active agent tracking
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Home feed state
  const [feedVideos, setFeedVideos] = useState<MockVideo[]>(MOCK_VIDEOS)
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0)
  const [feedLoading, setFeedLoading] = useState(false)
  const [feedError, setFeedError] = useState<string | null>(null)
  const [curationResult, setCurationResult] = useState<FeedCurationResult | null>(null)

  // Topics state
  const [showTopicForm, setShowTopicForm] = useState(false)
  const [topicForm, setTopicForm] = useState({ title: '', description: '', framing: '' })
  const [topicLoading, setTopicLoading] = useState(false)
  const [topicError, setTopicError] = useState<string | null>(null)
  const [topicModerationResult, setTopicModerationResult] = useState<TopicModerationResult | null>(null)

  // Create state
  const [createForm, setCreateForm] = useState<{
    topic: string
    videoTitle: string
    transcript: string
    lean: PoliticalLean
    visibility: VisibilityTier
  }>({ topic: '', videoTitle: '', transcript: '', lean: 'center', visibility: 'first' })
  const [createLoading, setCreateLoading] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [contentModerationResult, setContentModerationResult] = useState<ContentModerationResult | null>(null)

  // Profile state
  const [profileLean, setProfileLean] = useState<PoliticalLean>('center')
  const [profileVisibility, setProfileVisibility] = useState<VisibilityTier>('first')

  // Notifications
  const [notifications, setNotifications] = useState<Notification[]>(MOCK_NOTIFICATIONS)

  // Sample data effect
  useEffect(() => {
    if (sampleData) {
      setTopicForm({
        title: 'Should AI-generated content be labeled by law?',
        description: 'Exploring whether governments should mandate labels on AI-generated text, images, and video to protect consumer trust and democratic discourse.',
        framing: 'This topic balances free speech and innovation concerns on the right with consumer protection and transparency concerns on the left.',
      })
      setCreateForm({
        topic: 'Should universal basic income replace welfare programs?',
        videoTitle: 'UBI: A Bipartisan Opportunity',
        transcript: 'I believe universal basic income presents a unique opportunity for both progressives and conservatives. From the left, it provides a safety net that lifts everyone above the poverty line. From the right, it simplifies a bloated bureaucracy and gives individuals the freedom to make their own economic decisions. The pilot programs in Stockton and Finland showed promising results, but we need to address concerns about inflation and work incentives honestly.',
        lean: 'center',
        visibility: 'first',
      })
      setCurationResult({
        ranked_videos: [
          { id: 'v2', rank: 1, score: 94, reason: 'Highest cross-spectrum engagement and factual depth' },
          { id: 'v7', rank: 2, score: 92, reason: 'Strong bipartisan appeal and constructive framing' },
          { id: 'v1', rank: 3, score: 87, reason: 'Well-researched policy analysis' },
        ],
        curation_rationale: 'Feed prioritizes videos with high cross-spectrum engagement and constructive debate framing. The algorithm balances political perspectives to expose viewers to diverse viewpoints.',
        diversity_score: 8.5,
        cross_spectrum_highlight: 'v2',
        feed_summary: 'Today\'s curated feed emphasizes nuclear energy and economic policy debates with strong cross-aisle engagement.',
      })
      setTopicModerationResult({
        approved: true,
        topic_title: 'Should AI-generated content be labeled by law?',
        balance_score: 8,
        clarity_score: 9,
        feedback: 'This topic is well-framed and invites perspectives from multiple political viewpoints. The framing around consumer protection vs. innovation freedom ensures balanced discourse.',
        concerns: [],
        suggested_revision: '',
      })
      setContentModerationResult({
        approved: true,
        confidence: 0.95,
        violation_type: 'none',
        severity: 'none',
        reasoning: 'The content presents a balanced, respectful analysis of UBI from multiple political perspectives. No hate speech, personal attacks, or misinformation detected. The discussion cites real pilot programs and acknowledges valid concerns from opposing viewpoints.',
        flags: [],
        action_recommended: 'approve',
      })
    } else {
      setTopicForm({ title: '', description: '', framing: '' })
      setCreateForm({ topic: '', videoTitle: '', transcript: '', lean: 'center', visibility: 'first' })
      setCurationResult(null)
      setTopicModerationResult(null)
      setContentModerationResult(null)
    }
  }, [sampleData])

  // ---- Agent Calls ----
  const handleCurateFeed = useCallback(async () => {
    setFeedLoading(true)
    setFeedError(null)
    setActiveAgentId(FEED_CURATION_AGENT)
    try {
      const videoSummary = feedVideos.map(v => `ID: ${v.id}, Title: "${v.title}", Topic: "${v.topic}", Creator: ${v.creator}, Lean: ${v.lean}, Upvotes: ${v.upvotes}, Downvotes: ${v.downvotes}, Comments: ${v.comments}, CrossSpectrumScore: ${v.crossSpectrumScore}`).join('\n')
      const message = `Please curate and rank the following videos for a balanced political debate feed:\n${videoSummary}`
      const result = await callAIAgent(message, FEED_CURATION_AGENT)
      if (result.success) {
        const data = safeParseResult(result?.response?.result) as FeedCurationResult
        setCurationResult(data)
        // Reorder videos based on ranked_videos if present
        if (Array.isArray(data?.ranked_videos) && data.ranked_videos.length > 0) {
          const orderedIds = data.ranked_videos.map(rv => rv?.id).filter(Boolean)
          const reordered: MockVideo[] = []
          for (const id of orderedIds) {
            const found = feedVideos.find(v => v.id === id)
            if (found) reordered.push(found)
          }
          // Add remaining videos not in ranked list
          for (const v of feedVideos) {
            if (!reordered.find(r => r.id === v.id)) reordered.push(v)
          }
          if (reordered.length > 0) {
            setFeedVideos(reordered)
            setCurrentVideoIndex(0)
          }
        }
      } else {
        setFeedError(result?.error ?? 'Failed to curate feed')
      }
    } catch (err) {
      setFeedError('An unexpected error occurred')
    } finally {
      setFeedLoading(false)
      setActiveAgentId(null)
    }
  }, [feedVideos])

  const handleSubmitTopic = useCallback(async () => {
    setTopicLoading(true)
    setTopicError(null)
    setTopicModerationResult(null)
    setActiveAgentId(TOPIC_MOD_AGENT)
    try {
      const message = `Please review this debate topic for political balance and clarity.\n\nTopic Title: ${topicForm.title}\nDescription: ${topicForm.description}\nBalance Framing: ${topicForm.framing}`
      const result = await callAIAgent(message, TOPIC_MOD_AGENT)
      if (result.success) {
        const data = safeParseResult(result?.response?.result) as TopicModerationResult
        setTopicModerationResult(data)
      } else {
        setTopicError(result?.error ?? 'Failed to moderate topic')
      }
    } catch (err) {
      setTopicError('An unexpected error occurred')
    } finally {
      setTopicLoading(false)
      setActiveAgentId(null)
    }
  }, [topicForm])

  const handleSubmitContent = useCallback(async () => {
    setCreateLoading(true)
    setCreateError(null)
    setContentModerationResult(null)
    setActiveAgentId(CONTENT_MOD_AGENT)
    try {
      const message = `Please review this debate video content for community guideline violations.\n\nTopic: ${createForm.topic}\nVideo Title: ${createForm.videoTitle}\nCreator Political Lean: ${createForm.lean}\nVisibility: ${createForm.visibility}\n\nTranscript:\n${createForm.transcript}`
      const result = await callAIAgent(message, CONTENT_MOD_AGENT)
      if (result.success) {
        const data = safeParseResult(result?.response?.result) as ContentModerationResult
        setContentModerationResult(data)
      } else {
        setCreateError(result?.error ?? 'Failed to moderate content')
      }
    } catch (err) {
      setCreateError('An unexpected error occurred')
    } finally {
      setCreateLoading(false)
      setActiveAgentId(null)
    }
  }, [createForm])

  // Tab config
  const tabs: { key: TabName; label: string; icon: React.ReactNode }[] = [
    { key: 'home', label: 'Home', icon: <FiHome className="h-5 w-5" /> },
    { key: 'topics', label: 'Topics', icon: <FiHash className="h-5 w-5" /> },
    { key: 'create', label: 'Create', icon: <FiVideo className="h-5 w-5" /> },
    { key: 'notifications', label: 'Alerts', icon: <FiBell className="h-5 w-5" /> },
    { key: 'profile', label: 'Profile', icon: <FiUser className="h-5 w-5" /> },
  ]

  const unreadCount = notifications.filter(n => !n.read).length

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex flex-col" style={{ letterSpacing: '-0.02em', lineHeight: '1.7' }}>
        {/* Top Bar */}
        <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-card flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-accent flex items-center justify-center">
              <FiTrendingUp className="h-4 w-4 text-accent-foreground" />
            </div>
            <h1 className="text-base font-serif font-bold tracking-tight">BridgeDebate</h1>
          </div>
          <div className="flex items-center gap-3">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
            <Switch id="sample-toggle" checked={sampleData} onCheckedChange={setSampleData} />
          </div>
        </header>

        {/* Error Messages */}
        {feedError && activeTab === 'home' && (
          <div className="px-4 py-2 bg-destructive/10 border-b border-destructive/20 flex items-center gap-2">
            <FiAlertTriangle className="h-3 w-3 text-destructive" />
            <span className="text-xs text-destructive">{feedError}</span>
            <button onClick={() => setFeedError(null)} className="ml-auto text-destructive"><FiX className="h-3 w-3" /></button>
          </div>
        )}
        {topicError && activeTab === 'topics' && (
          <div className="px-4 py-2 bg-destructive/10 border-b border-destructive/20 flex items-center gap-2">
            <FiAlertTriangle className="h-3 w-3 text-destructive" />
            <span className="text-xs text-destructive">{topicError}</span>
            <button onClick={() => setTopicError(null)} className="ml-auto text-destructive"><FiX className="h-3 w-3" /></button>
          </div>
        )}
        {createError && activeTab === 'create' && (
          <div className="px-4 py-2 bg-destructive/10 border-b border-destructive/20 flex items-center gap-2">
            <FiAlertTriangle className="h-3 w-3 text-destructive" />
            <span className="text-xs text-destructive">{createError}</span>
            <button onClick={() => setCreateError(null)} className="ml-auto text-destructive"><FiX className="h-3 w-3" /></button>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 overflow-hidden">
          {activeTab === 'home' && (
            <HomeFeedScreen
              videos={feedVideos}
              currentIndex={currentVideoIndex}
              setCurrentIndex={setCurrentVideoIndex}
              loading={feedLoading}
              onRefresh={handleCurateFeed}
              curationResult={curationResult}
              activeAgentId={activeAgentId}
            />
          )}
          {activeTab === 'topics' && (
            <TopicsScreen
              topics={MOCK_TOPICS}
              showForm={showTopicForm}
              setShowForm={setShowTopicForm}
              topicForm={topicForm}
              setTopicForm={setTopicForm}
              onSubmitTopic={handleSubmitTopic}
              loading={topicLoading}
              moderationResult={topicModerationResult}
              activeAgentId={activeAgentId}
            />
          )}
          {activeTab === 'create' && (
            <CreateScreen
              topics={MOCK_TOPICS}
              createForm={createForm}
              setCreateForm={setCreateForm}
              onSubmit={handleSubmitContent}
              loading={createLoading}
              contentResult={contentModerationResult}
              activeAgentId={activeAgentId}
            />
          )}
          {activeTab === 'notifications' && (
            <NotificationsScreen notifications={notifications} />
          )}
          {activeTab === 'profile' && (
            <ProfileScreen
              profileLean={profileLean}
              setProfileLean={setProfileLean}
              profileVisibility={profileVisibility}
              setProfileVisibility={setProfileVisibility}
            />
          )}
        </main>

        {/* Agent Status */}
        <AgentStatus activeAgentId={activeAgentId} />

        {/* Bottom Navigation */}
        <nav className="flex items-center justify-around border-t border-border bg-card py-2 flex-shrink-0">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex flex-col items-center gap-0.5 py-1 px-3 transition-colors relative ${activeTab === tab.key ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}`}
            >
              {activeTab === tab.key && (
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-accent" />
              )}
              <div className="relative">
                {tab.icon}
                {tab.key === 'notifications' && unreadCount > 0 && (
                  <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-accent text-accent-foreground text-[9px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </div>
                )}
              </div>
              <span className="text-[10px] font-medium tracking-tight">{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </ErrorBoundary>
  )
}
