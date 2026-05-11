import { create } from 'zustand'

interface ApiErrorState {
  message: string | null
  setError: (msg: string | null) => void
}

export const useApiErrorStore = create<ApiErrorState>((set) => ({
  message: null,
  setError: (message) => set({ message }),
}))
