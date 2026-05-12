const SIXTEEN_BY_NINE_RATIO = 16 / 9
const FOUR_BY_THREE_RATIO = 4 / 3
const ASPECT_TOLERANCE = 0.02

export function isAspectRatio(width: number, height: number, targetW: number, targetH: number, tolerance = ASPECT_TOLERANCE) {
	if (width <= 0 || height <= 0) return false
	const ratio = width / height
	const targetRatio = targetW / targetH
	return Math.abs(ratio - targetRatio) <= tolerance
}

export function isSixteenByNine(width: number, height: number) {
	return isAspectRatio(width, height, 16, 9)
}

export function isFourByThree(width: number, height: number) {
	return isAspectRatio(width, height, 4, 3)
}

export function getImageDimensions(source: string) {
	return new Promise<{ width: number; height: number }>((resolve, reject) => {
		const image = new Image()

		image.onload = () => {
			resolve({ width: image.naturalWidth, height: image.naturalHeight })
		}

		image.onerror = () => {
			reject(new Error('No se pudo cargar la imagen para validar su proporción'))
		}

		image.src = source
	})
}
