import Image from 'next/image'

const footerSections: Array<{ title: string; links: string[] }> = [
  { title: 'Why Brie?', links: ['Strategy', 'Research', 'Debriefs'] },
  { title: 'Features', links: ['Calendar', 'Analytics', 'Content Creation'] },
  { title: 'Resources', links: ['Templates', 'Guides', 'Use Cases'] },
  { title: 'Company', links: ['About', 'Contact', 'Privacy'] },
]

export default function Footer() {
  return (
    <footer className="px-6 py-12">
      <div className="mx-auto max-w-[1780px] rounded-[30px] border border-white/10 bg-[#171b28]/70 px-8 py-10 text-sm text-white/55 backdrop-blur-sm">
        <div className="grid gap-10 border-b border-white/10 pb-10 lg:grid-cols-[1.2fr_repeat(4,0.8fr)]">
          <div>
            <div className="flex items-center gap-3">
              <Image
                src="/logos/brie-logo.svg"
                alt="Brie AI Logo"
                width={40}
                height={40}
                className="h-10 w-10"
              />
              <span className="text-xl font-semibold tracking-tight text-white">
                BRIE AI
              </span>
            </div>
            <p className="mt-4 max-w-xs leading-7 text-white/50">
              AI-powered content planning for creators, assistants, and modern brands that want more clarity and consistency.
            </p>
          </div>

          {footerSections.map((section) => (
            <div key={section.title}>
              <div className="text-xs font-semibold uppercase tracking-[0.22em] text-white/35">
                {section.title}
              </div>
              <div className="mt-4 space-y-3">
                {section.links.map((link) => (
                  <a
                    key={link}
                    href="#"
                    className="block text-white/55 transition-colors hover:text-white"
                  >
                    {link}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-4 text-white/40 lg:flex-row">
          <div>
            © 2026 Brie AI. All rights reserved.
          </div>

          <div className="flex gap-6">
            <a href="#" className="transition-colors hover:text-white">Privacy</a>
            <a href="#" className="transition-colors hover:text-white">Terms</a>
            <a href="#" className="transition-colors hover:text-white">Contact</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
