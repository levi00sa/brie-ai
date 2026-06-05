import type { LucideIcon } from 'lucide-react'
import {
  BarChart3,
  Calendar,
  Lightbulb,
  Mic,
  Puzzle,
  Sparkles,
} from 'lucide-react'

export type NavItem = {
  label: string
  icon: LucideIcon
  href: string
}

export const primaryNav: NavItem[] = [
  { label: 'Calendar', icon: Calendar, href: '/' },
  { label: 'Content Ideas', icon: Lightbulb, href: '/#ideas' },
  { label: 'Analytics', icon: BarChart3, href: '/#analytics' },
]

export const toolNav: NavItem[] = [
  { label: 'Brie AI Assistant', icon: Sparkles, href: '/#assistant' },
  { label: 'Brand Setup', icon: Mic, href: '/brand-setup' },
  { label: 'Integrations', icon: Puzzle, href: '/#integrations' },
]

export const calendarDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
