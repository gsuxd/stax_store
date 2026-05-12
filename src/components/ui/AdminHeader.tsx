import React, { ReactNode } from 'react'

type AdminHeaderProps = {
	title: string
	description?: string
	section?: string
	actionButton?: ReactNode
}

export default function AdminHeader({ title, description, section = 'Administración', actionButton }: AdminHeaderProps) {
	return (
		<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
			<div>
				<p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0047AB]">
					{section}
				</p>
				<h2
					style={{ fontFamily: 'var(--font-display)' }}
					className="mt-2 text-xl font-black tracking-[-0.04em] text-[#111827] sm:text-2xl"
				>
					{title}
				</h2>
				{description && (
					<p className="mt-1 text-sm text-[#6b7280]">
						{description}
					</p>
				)}
			</div>
			{actionButton && (
				<div>
					{actionButton}
				</div>
			)}
		</div>
	)
}
