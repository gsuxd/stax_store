import { create } from 'zustand'

interface NavbarState {
  isCartPreviewOpen: boolean
  openCartPreview: () => void
  closeCartPreview: () => void
  toggleCartPreview: () => void
  isSideMenuOpen: boolean
  openSideMenu: () => void
  closeSideMenu: () => void
  toggleSideMenu: () => void
}

export const useNavbarStore = create<NavbarState>()((set) => ({
  isCartPreviewOpen: false,
  openCartPreview: () => set({ isCartPreviewOpen: true }),
  closeCartPreview: () => set({ isCartPreviewOpen: false }),
  toggleCartPreview: () =>
    set((state) => ({
      isCartPreviewOpen: !state.isCartPreviewOpen,
    })),
  isSideMenuOpen: false,
  openSideMenu: () => set({ isSideMenuOpen: true }),
  closeSideMenu: () => set({ isSideMenuOpen: false }),
  toggleSideMenu: () =>
    set((state) => ({
      isSideMenuOpen: !state.isSideMenuOpen,
    })),
}))