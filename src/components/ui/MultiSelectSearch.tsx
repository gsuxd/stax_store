'use client'

import { useState, useEffect, KeyboardEvent, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useFloatingDropdownPosition } from '@/hooks/useFloatingDropdownPosition'

export type MultiSelectOption = {
	id: string
	name: string
}

type MultiSelectSearchProps = {
	options: MultiSelectOption[]
	selectedIds: string[]
	onSelect: (newIds: string[]) => void
	placeholder?: string
	noOptionsMessage?: string
}

export default function MultiSelectSearch({
	options,
	selectedIds,
	onSelect,
	placeholder = 'Buscar...',
	noOptionsMessage = 'No se encontraron opciones',
}: MultiSelectSearchProps) {
	const [query, setQuery] = useState('')
	const [isOpen, setIsOpen] = useState(false)
	const inputRef = useRef<HTMLInputElement>(null)
	const { containerRef, dropdownRef, position, refresh } = useFloatingDropdownPosition<HTMLDivElement>(isOpen)

	const open = useCallback(() => {
		setIsOpen(true)
		refresh()
		inputRef.current?.focus()
	}, [refresh])

	const selectedOptions = options.filter((opt) => selectedIds.includes(opt.id))
	const availableOptions = options.filter((opt) => !selectedIds.includes(opt.id))

	const filteredOptions = availableOptions.filter((opt) =>
		opt.name.toLowerCase().includes(query.toLowerCase())
	)

	const close = useCallback(() => {
		setIsOpen(false)
		setQuery('')
	}, [])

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

	const handleSelect = (id: string) => {
		onSelect([...selectedIds, id])
		setQuery('')
		inputRef.current?.focus()
	}

	const handleRemove = (idToRemove: string) => {
		onSelect(selectedIds.filter((id) => id !== idToRemove))
		inputRef.current?.focus()
	}

	const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'Backspace' && query === '' && selectedIds.length > 0) {
			handleRemove(selectedIds[selectedIds.length - 1])
		}
	}

	return (
		<>
			<div className="relative" ref={containerRef}>
				<div
					className={`flex min-h-12 w-full cursor-text flex-wrap items-center gap-2 rounded-2xl border px-3 py-2 transition duration-200 ${
						isOpen ? 'border-[#0047AB] bg-white ring-2 ring-[#0047AB]/20' : 'border-[#d3d3d3] bg-[#f8fafc]'
					}`}
					onClick={() => {
						if (!isOpen) open()
					}}
				>
					{selectedOptions.map((opt) => (
						<span
							key={opt.id}
							className="flex items-center gap-1.5 rounded-lg bg-[#0047AB] px-2.5 py-1 text-xs font-medium text-white shadow-sm"
						>
							{opt.name}
							<button
								type="button"
								onClick={(e) => {
									e.stopPropagation()
									handleRemove(opt.id)
								}}
								className="inline-flex h-4 w-4 items-center justify-center rounded-full text-white/70 hover:bg-white/20 hover:text-white focus:outline-none"
								aria-label={`Eliminar ${opt.name}`}
							>
								<span className="text-[10px] font-bold leading-none">×</span>
							</button>
						</span>
					))}

					<input
						ref={inputRef}
						type="text"
						className="min-w-30 flex-1 border-none bg-transparent text-sm text-[#1C1C1C] outline-none placeholder:text-[#8A8A8A]"
						placeholder={selectedIds.length === 0 ? placeholder : ''}
						value={query}
					onChange={(e) => {
						setQuery(e.target.value)
						if (!isOpen) open()
					}}
					onFocus={() => {
						if (!isOpen) open()
					}}
						onKeyDown={handleKeyDown}
					/>
				</div>
			</div>

			{isOpen && position
				? createPortal(
						<div
							ref={dropdownRef}
							style={position}
							className="max-h-60 overflow-y-auto rounded-2xl border border-[#e5e7eb] bg-white p-2 shadow-[0_24px_80px_rgba(17,24,39,0.12)]"
						>
							{filteredOptions.length === 0 ? (
								<div className="px-4 py-3 text-center text-sm text-[#8A8A8A]">
									{noOptionsMessage}
								</div>
							) : (
								<ul className="flex flex-col gap-1">
									{filteredOptions.map((opt) => (
										<li key={opt.id}>
											<button
												type="button"
												onClick={() => handleSelect(opt.id)}
												className="w-full rounded-xl px-4 py-2.5 text-left text-sm font-medium text-[#4A4A4A] transition duration-200 hover:bg-[#eef6ff] hover:text-[#0047AB] focus:bg-[#eef6ff] focus:text-[#0047AB] focus:outline-none"
											>
												{opt.name}
											</button>
										</li>
									))}
								</ul>
							)}
						</div>,
						document.body,
					)
				: null}
		</>
	)
}
