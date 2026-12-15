import * as React from 'react'
import { cn } from '../utils/cn'

interface ScrollAreaProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode
  className?: string
  orientation?: 'vertical' | 'horizontal'
}

export function ScrollArea({ className, children, orientation = 'vertical', ...props }: ScrollAreaProps) {
  return (
    <div
      ref={props.ref}
      className={cn(
        'relative overflow-hidden',
        orientation === 'vertical' ? 'flex flex-col' : 'overflow-x-auto',
        className
      )}
      {...props}
    >
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {children}
      </div>
      {orientation === 'vertical' && (
        <div className="absolute right-0 top-0 bottom-0 w-[8px]">
          <div className="relative flex-1">
            <div
              className={cn(
                'bg-muted rounded-full w-full absolute h-[30%]',
                className
              )}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
