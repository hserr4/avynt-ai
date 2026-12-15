import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cn } from '@/utils/cn'
import { VariantProps } from 'class-variance-authority'

const buttonVariants = (props?: VariantProps<typeof buttonVariants>) => {
  return cn(
    'inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
    props.variant === 'default' &&
      'bg-primary text-primary-foreground hover:bg-primary/90',
    props.variant === 'destructive' &&
      'bg-destructive text-destructive-foreground hover:bg-destructive/90',
    props.variant === 'outline' &&
      'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
    props.variant === 'secondary' &&
      'bg-secondary text-secondary-foreground hover:bg-secondary/80',
    props.variant === 'ghost' &&
      'hover:bg-accent hover:text-accent-foreground',
    props.size === 'default' && 'h-10 px-4 py-2',
    props.size === 'sm' && 'h-9 px-3',
    props.size === 'lg' && 'h-11 px-8',
    props.size === 'icon' && 'h-10 w-10'
  )
}

export const Button = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>
>(({ className, variant, size, ...props }, ref) => (
  <button
    ref={ref}
    className={cn(buttonVariants({ variant, size, className }))}
    {...props}
  />
))
Button.displayName = 'Button'

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    type={type}
    className={cn(
      'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    ref={ref}
    {...props}
  />
))
Input.displayName = 'Input'

export const Badge = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof badgeVariants>
>(({ className, variant, ...props }, ref) => {
  const badgeVariants = (props?: VariantProps<typeof badgeVariants>) =>
    cn(
      'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
      props.variant === 'default' &&
        'border-transparent bg-primary text-primary-foreground hover:bg-primary/80',
      props.variant === 'secondary' &&
        'border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80',
      props.variant === 'destructive' &&
        'border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/90',
      props.variant === 'outline' &&
        'text-foreground'
    )
  return (
    <div
      ref={ref}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
})
Badge.displayName = 'Badge'
