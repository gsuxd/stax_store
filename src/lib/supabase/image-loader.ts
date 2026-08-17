'use client'

/**
 * A custom image loader for Next.js that integrates with Supabase's image transformation capabilities.
 * This loader constructs a URL with query parameters to specify the desired width, quality, and resizing behavior for images stored in Supabase.
 * @param param0 An object containing the source URL of the image, the desired width, and an optional quality parameter.
 * @returns A URL string that includes the necessary query parameters for image transformation.
 */
export default function supabaseLoader({ src, width, quality }: { src: string, width: number, quality?: number }) {
  const params = [
    `width=${width}`,
    `quality=${quality || 75}`,
    'resize=contain'
  ]
  return `${src}?${params.join('&')}`
}