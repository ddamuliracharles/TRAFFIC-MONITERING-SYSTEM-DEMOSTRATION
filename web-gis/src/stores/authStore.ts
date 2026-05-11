import { create } from 'zustand'

export type UserRole = 'Public' | 'Field Surveyor' | 'District Engineer' | 'System Admin'

export interface AuthUser {
  id: string
  email: string
  name: string
  role: UserRole
  district_id: string | null
}

interface AuthState {
  token: string | null
  user: AuthUser | null
  setAuth: (token: string, user: AuthUser) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  setAuth: (token, user) => set({ token, user }),
  logout: () => set({ token: null, user: null }),
}))

export function getAuthToken(): string | null {
  return useAuthStore.getState().token
}
