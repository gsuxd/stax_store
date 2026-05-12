'use client'

import React, { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import { UploadCloud, X } from 'lucide-react'

export interface ImageGalleryUploadProps {
	existingImages?: string[]
	onChange: (data: { existing: string[]; newFiles: File[] }) => void
}

export default function ImageGalleryUpload({ existingImages = [], onChange }: ImageGalleryUploadProps) {
	const [existing, setExisting] = useState<string[]>(existingImages)
	const [newFiles, setNewFiles] = useState<File[]>([])
	const [previews, setPreviews] = useState<string[]>([])
	
	const fileInputRef = useRef<HTMLInputElement>(null)

	// Clean up and recreate object URLs for previews to prevent memory leaks
	useEffect(() => {
		const newPreviews = newFiles.map((file: File) => URL.createObjectURL(file))
		// eslint-disable-next-line react-hooks/set-state-in-effect
		setPreviews(newPreviews)
		
		return () => {
			newPreviews.forEach((url: string) => URL.revokeObjectURL(url))
		}
	}, [newFiles])

	const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		if (e.target.files && e.target.files.length > 0) {
			const filesArray = Array.from(e.target.files)
			const updatedFiles = [...newFiles, ...filesArray]
			setNewFiles(updatedFiles)
			onChange({ existing, newFiles: updatedFiles })
			
			// Reset input so the same file can be selected again if needed
			if (fileInputRef.current) {
				fileInputRef.current.value = ''
			}
		}
	}

	const handleRemoveExisting = (indexToRemove: number) => {
		const updatedExisting = existing.filter((_, i) => i !== indexToRemove)
		setExisting(updatedExisting)
		onChange({ existing: updatedExisting, newFiles })
	}

	const handleRemoveNewFile = (indexToRemove: number) => {
		const updatedFiles = newFiles.filter((_, i) => i !== indexToRemove)
		setNewFiles(updatedFiles)
		onChange({ existing, newFiles: updatedFiles })
	}

	const handleDragOver = (e: React.DragEvent) => {
		e.preventDefault()
	}

	const handleDrop = (e: React.DragEvent) => {
		e.preventDefault()
		if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
			const filesArray = Array.from(e.dataTransfer.files).filter(file => file.type.startsWith('image/'))
			const updatedFiles = [...newFiles, ...filesArray]
			setNewFiles(updatedFiles)
			onChange({ existing, newFiles: updatedFiles })
		}
	}

	return (
		<div className="space-y-4">
			{/* Drag & Drop Zone */}
			<div 
				className="group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d3d3d3] bg-[#f8fafc] p-8 transition-colors hover:border-[#0047AB] hover:bg-[#0047AB]/5 cursor-pointer"
				onDragOver={handleDragOver}
				onDrop={handleDrop}
				onClick={() => fileInputRef.current?.click()}
			>
				<div className="mb-3 rounded-full bg-white p-3 shadow-sm transition-transform group-hover:scale-110">
					<UploadCloud className="h-6 w-6 text-[#8A8A8A] group-hover:text-[#0047AB]" />
				</div>
				<p className="text-sm font-semibold text-[#1C1C1C]">Haz clic o arrastra imágenes aquí</p>
				<p className="mt-1 text-xs text-[#8A8A8A]">Formatos soportados: JPG, PNG, WEBP</p>
				<input 
					type="file" 
					ref={fileInputRef} 
					className="hidden" 
					accept="image/*" 
					multiple 
					onChange={handleFileChange} 
				/>
			</div>

			{/* Thumbnails Grid */}
			{(existing.length > 0 || previews.length > 0) && (
				<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
					{/* Existing Images */}
					{existing.map((url, i) => (
						<div key={`existing-${i}`} className="group relative aspect-square overflow-hidden rounded-xl border border-[#d3d3d3] bg-white shadow-sm transition-transform hover:scale-[1.02]">
							<Image src={url} alt={`Imagen ${i}`} fill className="object-cover" unoptimized />
							{i === 0 && (
								<div className="absolute bottom-0 left-0 right-0 bg-[#0047AB]/90 py-1.5 text-center text-[10px] font-bold tracking-widest text-white uppercase backdrop-blur-sm">
									Principal
								</div>
							)}
							<button
								type="button"
								onClick={(e) => {
									e.stopPropagation()
									handleRemoveExisting(i)
								}}
								className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-red-500 opacity-0 shadow-md transition-all group-hover:opacity-100 hover:bg-red-500 hover:text-white"
							>
								<X size={14} strokeWidth={3} />
							</button>
						</div>
					))}
					
					{/* New Images */}
					{previews.map((url, i) => {
						const isPrincipal = existing.length === 0 && i === 0
						return (
							<div key={`new-${i}`} className="group relative aspect-square overflow-hidden rounded-xl border border-[#d3d3d3] bg-white shadow-sm transition-transform hover:scale-[1.02]">
								<Image src={url} alt={`Nueva ${i}`} fill className="object-cover" unoptimized />
								{isPrincipal && (
									<div className="absolute bottom-0 left-0 right-0 bg-[#0047AB]/90 py-1.5 text-center text-[10px] font-bold tracking-widest text-white uppercase backdrop-blur-sm">
										Principal
									</div>
								)}
								<button
									type="button"
									onClick={(e) => {
										e.stopPropagation()
										handleRemoveNewFile(i)
									}}
									className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-red-500 opacity-0 shadow-md transition-all group-hover:opacity-100 hover:bg-red-500 hover:text-white"
								>
									<X size={14} strokeWidth={3} />
								</button>
							</div>
						)
					})}
				</div>
			)}
		</div>
	)
}
