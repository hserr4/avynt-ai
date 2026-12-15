import * as React from 'react'
import { cn } from '@/utils/cn'

export function ScrollArea({ className, children, ...props }) {
  return (
    <div ref={props.ref} className={cn('relative overflow-hidden', className)} {...props}>
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {children}
      </div>
      <ScrollBar orientation="vertical" className="w-[8px]" />
    </div>
  )
}

export function ScrollBar({ className, orientation, ...props }) {
  const isVertical = orientation === 'vertical'
  return (
    <div
      className={cn(
        'flex flex-col touch-none select-none',
        isVertical && 'w-[8px] flex-col',
        className
      )}
      {...props}
    >
      <div className="flex-1 relative">
        <div className="w-full bg-muted rounded-full h-full relative">
          <div
            className={cn(
              'bg-primary w-full absolute top-0 h-[30%] rounded-full',
              className
            )}
          />
        </div>
      </div>
    </div>
  )
}
