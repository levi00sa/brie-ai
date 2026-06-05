import { cn } from '@/lib/utils'
import { Slot } from '@radix-ui/react-slot'
import { ButtonHTMLAttributes } from 'react'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean
  variant?: 'primary' | 'secondary' | 'ghost'
}

export default function Button({
  asChild = false,
  className,
  variant = 'primary',
  ...props
}: Props) {
  const Component = asChild ? Slot : 'button'

  return (
    <Component
      className={cn(
        'rounded-full px-6 py-3 text-sm font-medium transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary/40',
        variant === 'primary'
          ? 'bg-black text-white hover:scale-[1.02] hover:opacity-90'
          : variant === 'secondary'
            ? 'border border-gray-300 bg-white hover:bg-gray-100'
            : 'border bg-transparent text-white hover:bg-white/10',
        className,
      )}
      {...props}
    />
  )
}
