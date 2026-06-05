import {
  Calendar,
  Sparkles,
  Target,
  BarChart3,
  TrendingUp,
  Search,
  Zap,
  Folders,
  MapPinned,
  Link2,
  Lightbulb,
  Brain,
  Mic,
  Rocket,
  PenSquare,
  Hash,
} from 'lucide-react'

export const features = [
  {
    title: 'Build Your Strategy',
    description:
      'Sage asks the right questions to define your niche, audience, and content pillars.',
    icon: Target,
  },
  {
    title: 'Get Your 30-Day Plan',
    description:
      'Receive a personalized content calendar tailored to your goals and platforms.',
    icon: Calendar,
  },
  {
    title: 'Create With Ease',
    description:
      'Generate ideas, captions, and hashtags instantly in your brand voice.',
    icon: Sparkles,
  },
  {
    title: 'Stay Consistent',
    description:
      'Track your performance and grow your audience with confidence.',
    icon: BarChart3,
  },
]

export const tools = [
  { name: 'Notion', logo: '/logos/notion.svg' },
  { name: 'Instagram', logo: '/logos/instagram.svg' },
  { name: 'TikTok', logo: '/logos/tiktok.svg' },
  { name: 'YouTube', logo: '/logos/youtube.svg' },
  { name: 'LinkedIn', logo: '/logos/linkedin.svg' },
  { name: 'Facebook', logo: '/logos/facebook.svg' },
]

export const intelligenceContent = {
  creator: {
    title: 'Actionable strategy for every creator',
    description:
      'Brie turns your content data into strategic guidance so your team can react faster, create smarter, and stay ahead of your audience.',
    cards: [
      {
        title: 'Track Content Trends Over Time',
        description:
          'Spot growth patterns across pillars, visualize what is gaining traction, and adapt before competitors do.',
        icon: TrendingUp,
      },
      {
        title: "Reverse-Engineer Brand Strategy",
        description:
          'See which hooks, formats, and publishing rhythms are driving growth for accounts in your niche.',
        icon: Search,
      },
      {
        title: 'Track Visibility by Platform',
        description:
          'Uncover which channels hold the most share of voice for your target keywords and where the gaps are.',
        icon: Target,
      },
      {
        title: 'Smart Reporting Without the Hassle',
        description:
          'Brie delivers automated strategy snapshots so your team can make informed decisions faster.',
        icon: Zap,
      },
      {
        title: 'Build Strategy Around Real Goals',
        description:
          'Custom segments group pillars, platforms, and audiences into one tailored planning view.',
        icon: Folders,
      },
      {
        title: 'Audience Signals by Platform',
        description:
          'Mapping tools surface hidden behavior patterns so you know where to show up next.',
        icon: MapPinned,
      },
      {
        title: 'Find What Drives Saves',
        description:
          'Sage surfaces the relationships between content types, topics, and reactions so you stop guessing.',
        icon: Link2,
      },
      {
        title: 'Uncover What Fuels Growth',
        description:
          'See which decisions drove follower growth in your niche so you can repeat what works.',
        icon: Lightbulb,
      },
    ],
  },
  brand: {
    title: 'Strategic intelligence for modern brands',
    description:
      'Brie helps brand teams connect campaign research, performance signals, and publishing decisions so every launch is grounded in evidence.',
    cards: [
      {
        title: 'Monitor Share of Voice',
        description:
          'Track how your brand shows up across platforms and compare visibility against direct competitors.',
        icon: TrendingUp,
      },
      {
        title: 'Benchmark Competitor Campaigns',
        description:
          'See which messaging angles, hooks, and content formats are driving momentum in your category.',
        icon: Search,
      },
      {
        title: 'Map Audience Attention',
        description:
          'Identify where your audience is most engaged so your team can prioritize the right channels.',
        icon: MapPinned,
      },
      {
        title: 'Automate Executive Reporting',
        description:
          'Deliver clean performance summaries to stakeholders without rebuilding slides or reports every week.',
        icon: Zap,
      },
      {
        title: 'Segment By Product or Campaign',
        description:
          'Group content by launch, product line, or audience segment for sharper planning and analysis.',
        icon: Folders,
      },
      {
        title: 'Spot Cross-Channel Patterns',
        description:
          'Reveal which content decisions are lifting performance across paid, organic, and partnership efforts.',
        icon: Link2,
      },
      {
        title: 'Find Conversion-Leaning Themes',
        description:
          'Surface the creative themes that lead to stronger saves, clicks, and downstream action.',
        icon: Target,
      },
      {
        title: 'Turn Insights Into Action Faster',
        description:
          'Give your team clear recommendations on what to scale, pause, and test next.',
        icon: Lightbulb,
      },
    ],
  },
}

export const strategyStack = [
  {
    title: 'Brand Intelligence, Carefully Constructed',
    description:
      'Brie connects pillars, platforms, audiences, and campaigns into one seamless intelligence system.',
    icon: Brain,
  },
  {
    title: '30-Day Calendar, Built Around Your Voice',
    description:
      'Sage generates a month of post ideas tailored to your niche, tone, and platform without generic filler.',
    icon: Calendar,
  },
  {
    title: 'Audience Signals, Not Just Impressions',
    description:
      'Track deeper signals like saves, shares, and watch-time patterns to understand what your audience wants more of.',
    icon: Mic,
  },
  {
    title: 'Campaign Research That Stays Current',
    description:
      'Before you create, Brie surfaces trending hooks, formats, and timing patterns for your exact niche.',
    icon: Rocket,
  },
]

export const creationCards = [
  {
    title: 'Captions in Your Brand Voice',
    description:
      'Sage learns your tone and pillar style, then generates platform-specific captions that still sound like you.',
    icon: PenSquare,
  },
  {
    title: 'Hooks That Stop the Scroll',
    description:
      'Analyze what is performing in your niche and surface stronger opening lines for every pillar.',
    icon: Target,
  },
  {
    title: 'Platform-Specific Output',
    description:
      'Instagram, TikTok, Threads, and LinkedIn outputs are formatted for where the content is actually going.',
    icon: Sparkles,
  },
  {
    title: 'Smarter Tags and Hashtags',
    description:
      'Get relevant suggestions based on current content and live platform behavior, not stale saved lists.',
    icon: Hash,
  },
]

export const testimonials = [
  {
    quote:
      "Brie completely changed how I plan for my clients. I used to spend hours building a content calendar and now Sage does it in minutes.",
    name: 'Marisol R.',
    role: 'Freelance VA, Los Angeles',
    initials: 'MR',
    accent: 'from-[#7c6af7] to-[#5c2cff]',
    featured: false,
  },
  {
    quote:
      "The monthly debrief is unlike anything else I've used. Sage told me exactly why engagement dropped and what to fix before it became a bigger problem.",
    name: 'Jamie L.',
    role: 'Co-Founder, Planster',
    initials: 'JL',
    accent: 'from-[#a89bff] to-[#6d5fff]',
    featured: true,
  },
  {
    quote:
      'I finally know what my content pillars are. Brie gave me clarity on my brand in a way hours of Googling never could.',
    name: 'Anya T.',
    role: 'UGC Creator, UK',
    initials: 'AT',
    accent: 'from-[#4ade80] to-[#15803d]',
    featured: false,
  },
  {
    quote:
      'It asks the right questions first. It feels like it was built by someone who actually does this work.',
    name: 'Sophie K.',
    role: 'Small Business Owner, AU',
    initials: 'SK',
    accent: 'from-[#f472b6] to-[#db2777]',
    featured: false,
  },
  {
    quote:
      'My clients always ask how I come up with so many ideas. Honestly, it is Sage. I just approve the good ones.',
    name: 'Dan N.',
    role: 'Social Media Manager, CA',
    initials: 'DN',
    accent: 'from-[#fb923c] to-[#ea580c]',
    featured: false,
  },
  {
    quote:
      'The carousel recommendations alone saved my engagement rate. Sage saw the pattern before I did.',
    name: 'Priya W.',
    role: 'Lifestyle Creator, PH',
    initials: 'PW',
    accent: 'from-[#22d3ee] to-[#0891b2]',
    featured: false,
  },
]
