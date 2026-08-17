'use client'

import { ReactNode, useEffect } from 'react'
import { createPortal } from 'react-dom'

type ModalProps = {
	isOpen: boolean
	onClose: () => void
	title: string
	children: ReactNode
}

export default function Modal({ isOpen, onClose, title, children }: ModalProps) {
	useEffect(() => {
		if (!isOpen) {
			return
		}

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				onClose()
			}
		}

		document.addEventListener('keydown', handleKeyDown)
		document.body.style.overflow = 'hidden'

		return () => {
			document.removeEventListener('keydown', handleKeyDown)
			document.body.style.overflow = ''
		}
	}, [isOpen, onClose])

	if (!isOpen || typeof document === 'undefined') {
		return null
	}

	return createPortal(
		<div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4">
			<button type="button" aria-label="Cerrar modal" className="absolute inset-0 cursor-default" onClick={onClose} />

			<div className="relative z-10 flex max-h-dvh w-full max-w-full animate-[modal-enter_160ms_ease-out] flex-col overflow-hidden rounded-none border-0 bg-white shadow-[0_24px_80px_rgba(17,24,39,0.22)] sm:max-h-[calc(100dvh-2rem)] sm:max-w-2xl sm:rounded-3xl sm:border sm:border-[#e5e7eb] sm:m-2">
				<div className="flex-none flex items-start justify-between gap-4 border-b border-[#e5e7eb] px-5 py-4 sm:px-8 sm:py-5">
					<div className="min-w-0 flex-1">
						<h2 style={{ fontFamily: 'var(--font-display)' }} className="text-xl font-black tracking-[-0.04em] text-[#111827] sm:text-2xl truncate pr-2">
							{title}
						</h2>
					</div>

					<button
						type="button"
						onClick={onClose}
						aria-label="Cerrar modal"
						className="shrink-0 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D3D3D3] bg-white text-[#4A4A4A] transition hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB]"
					>
						<span className="text-lg leading-none">×</span>
					</button>
				</div>

				<div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">{children}</div>
			</div>

			<style jsx global>{`
				@keyframes modal-enter {
					0% {
						opacity: 0;
						transform: translateY(12px) scale(0.99);
					}
					100% {
						opacity: 1;
						transform: translateY(0) scale(1);
					}
				}
			`}</style>
		</div>,
		document.body,
	)
}