'use client'

import * as React from 'react'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'

interface TooltipProps {
	children: React.ReactNode
	content: string
}

export function Tooltip({ children, content }: TooltipProps) {
	return (
		<TooltipPrimitive.Provider delayDuration={200}>
			<TooltipPrimitive.Root>
				<TooltipPrimitive.Trigger asChild>
					{children}
				</TooltipPrimitive.Trigger>
				<TooltipPrimitive.Portal>
					<TooltipPrimitive.Content
						className="px-2 py-1 bg-slate-800 text-white text-xs rounded shadow-lg z-[9999]"
						sideOffset={5}
					>
						{content}
						<TooltipPrimitive.Arrow className="fill-slate-800" />
					</TooltipPrimitive.Content>
				</TooltipPrimitive.Portal>
			</TooltipPrimitive.Root>
		</TooltipPrimitive.Provider>
	)
}
