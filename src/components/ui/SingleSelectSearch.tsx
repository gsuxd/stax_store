'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Search } from 'lucide-react'
import { useFloatingDropdownPosition } from '@/hooks/useFloatingDropdownPosition'

export type SingleSelectOption = {
	id: string
	name: string
	subtitle?: string
}

type SingleSelectSearchProps = {
	options: SingleSelectOption[]
	value: string
	onChange: (value: string) => void
	placeholder?: string
	disabled?: boolean
	className?: string
}

export default function SingleSelectSearch({
	options,
	value,
	onChange,
	placeholder = 'Seleccionar...',
	disabled = false,
	className = '',
}: SingleSelectSearchProps) {
	const [isOpen, setIsOpen] = useState(false)
	const [query, setQuery] = useState('')
	const inputRef = useRef<HTMLInputElement>(null)
	const { containerRef, dropdownRef, position, refresh } = useFloatingDropdownPosition<HTMLDivElement>(isOpen)

	const selectedOption = options.find((opt) => opt.id === value)

	const filteredOptions = options.filter(
		(opt) =>
			opt.name.toLowerCase().includes(query.toLowerCase()) ||
			(opt.subtitle && opt.subtitle.toLowerCase().includes(query.toLowerCase()))
	)

	const close = useCallback(() => {
		setIsOpen(false)
		setQuery('')
	}, [])

	const open = useCallback(() => {
		setIsOpen(true)
		refresh()
	}, [refresh])

	const toggle = useCallback(() => {
		if (isOpen) {
			close()
		} else {
			open()
		}
	}, [isOpen, close, open])

	useEffect(() => {
		if (!isOpen) return
		const handleClickOutside = (event: MouseEvent) => {
			const target = event.target as Node
			if (containerRef.current?.contains(target)) return
			if (dropdownRef.current?.contains(target)) return
			close()
		}
		document.addEventListener('mousedown', handleClickOutside)
		return () => {
			document.removeEventListener('mousedown', handleClickOutside)
		}
	}, [isOpen, close, containerRef, dropdownRef])

	useEffect(() => {
		if (isOpen && inputRef.current) {
			inputRef.current.focus()
		}
	}, [isOpen])

	return (
		<>
			<div className={`relative ${className}`} ref={containerRef}>
				<div
					className={`flex min-h-[40px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 transition duration-200 ${
						disabled
							? 'cursor-not-allowed border-[#d3d3d3] bg-[#f1f5f9] opacity-50'
							: isOpen
							? 'border-[#0047AB] bg-white ring-2 ring-[#0047AB]/20'
							: 'border-[#d3d3d3] bg-[#f8fafc] hover:border-[#b0b0b0]'
					}`}
					onClick={() => {
						if (!disabled) toggle()
					}}
				>
					<div className="flex-1 overflow-hidden">
						{isOpen ? (
							<div className="flex items-center gap-2">
								<Search size={14} className="text-slate-400" />
								<input
									ref={inputRef}
									type="text"
									className="w-full bg-transparent text-sm text-[#1C1C1C] outline-none placeholder:text-slate-400"
									placeholder="Buscar..."
									value={query}
									onChange={(e) => setQuery(e.target.value)}
									onClick={(e) => e.stopPropagation()}
								/>
							</div>
						) : (
							<span className={`block truncate text-sm ${selectedOption ? 'text-[#1C1C1C]' : 'text-slate-400'}`}>
								{selectedOption ? selectedOption.name : placeholder}
							</span>
						)}
					</div>
					<ChevronDown size={16} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
				</div>
			</div>

			{isOpen && !disabled && position
				? createPortal(
						<div
							ref={dropdownRef}
							style={position}
							className="max-h-60 overflow-y-auto rounded-xl border border-[#e5e7eb] bg-white py-1 shadow-lg"
						>
							{filteredOptions.length === 0 ? (
								<div className="px-3 py-2 text-sm text-slate-500">No se encontraron resultados</div>
							) : (
								filteredOptions.map((opt) => (
									<button
										key={opt.id}
										type="button"
										className={`flex w-full flex-col px-3 py-2 text-left text-sm transition-colors hover:bg-[#f8fafc] ${
											opt.id === value ? 'bg-[#eef6ff] text-[#0047AB] font-medium' : 'text-slate-700'
										}`}
										onClick={() => {
											onChange(opt.id)
											setIsOpen(false)
											setQuery('')
										}}
									>
										<span>{opt.name}</span>
										{opt.subtitle && (
											<span className={`text-[10px] mt-0.5 ${opt.id === value ? 'text-[#0047AB]/70' : 'text-slate-500'}`}>
												{opt.subtitle}
											</span>
										)}
									</button>
								))
							)}
						</div>,
						document.body,
					)
				: null}
		</>
	)
}
