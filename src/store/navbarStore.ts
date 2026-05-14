import { create } from 'zustand'

interface NavbarState {
  isCartPreviewOpen: boolean
  openCartPreview: () => void
  closeCartPreview: () => void
  toggleCartPreview: () => void
}

export const useNavbarStore = create<NavbarState>()((set) => ({
  isCartPreviewOpen: false,
  openCartPreview: () => set({ isCartPreviewOpen: true }),
  closeCartPreview: () => set({ isCartPreviewOpen: false }),
  toggleCartPreview: () =>
    set((state) => ({
      isCartPreviewOpen: !state.isCartPreviewOpen,
    })),
}))