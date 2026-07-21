'use client'

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'

const GAP = 8
const DEFAULT_DROPDOWN_HEIGHT = 240

export type DropdownPosition = {
	position: 'fixed'
	top: number
	left: number
	width: number
	zIndex: number
}

export function useFloatingDropdownPosition<T extends HTMLElement>(
	isOpen: boolean,
): {
	containerRef: RefObject<T | null>
	dropdownRef: RefObject<HTMLDivElement | null>
	position: DropdownPosition | null
	refresh: () => void
} {
	const containerRef = useRef<T>(null)
	const dropdownRef = useRef<HTMLDivElement>(null)
	const [position, setPosition] = useState<DropdownPosition | null>(null)

	const refresh = useCallback(() => {
		const el = containerRef.current
		if (!el) return
		const rect = el.getBoundingClientRect()
		const dropdownHeight = dropdownRef.current?.offsetHeight ?? DEFAULT_DROPDOWN_HEIGHT
		const spaceBelow = window.innerHeight - rect.bottom
		const flipUp = spaceBelow < dropdownHeight + GAP && rect.top > spaceBelow

		setPosition({
			position: 'fixed',
			top: flipUp ? rect.top - dropdownHeight - GAP : rect.bottom + GAP,
			left: rect.left,
			width: rect.width,
			zIndex: 9999,
		})
	}, [])

	useEffect(() => {
		if (!isOpen) return
		const onReposition = () => refresh()
		window.addEventListener('scroll', onReposition, true)
		window.addEventListener('resize', onReposition)
		return () => {
			window.removeEventListener('scroll', onReposition, true)
			window.removeEventListener('resize', onReposition)
		}
	}, [isOpen, refresh])

	return { containerRef, dropdownRef, position, refresh }
}
