import { format } from 'date-fns'
import { es } from 'date-fns/locale'

/**
 * Formats currency to USD ($X.XX) or VEF (Bs. X,XX)
 */
export function formatCurrency(amount: number, currency: 'USD' | 'VEF' | undefined = 'USD', rate: number | undefined = 1): string {
  if (currency === 'VEF') {
    const amountVef = amount * rate
    return new Intl.NumberFormat('es-VE', {
      style: 'currency',
      currency: 'VES', // ISO code for Bolivares
    }).format(amountVef).replace('.S', '.')
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount)
}

/**
 * Formats a date string to "24 Abr, 2026"
 */
export function formatDate(date: string): string {
  if (!date) return ''
  return format(new Date(date), "dd MMM, yyyy", { locale: es })
    .replace(/^\w/, (c) => c.toUpperCase()) // Capitalize first letter
}

/**
 * Calculates the final price after a discount, ensuring it doesn't drop below zero.
 */
export function calculateDiscount(basePrice: number, discountAmount: number): number {
  return Math.max(0, basePrice - discountAmount)
}

/**
 * Generates a URL-friendly slug from text
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}
