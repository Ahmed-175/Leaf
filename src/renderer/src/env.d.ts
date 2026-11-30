import type { LeafApi } from '@shared/types'

declare global {
  interface Window {
    leaf: LeafApi
  }
}

export {}
