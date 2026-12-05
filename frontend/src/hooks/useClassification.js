import { createContext, useContext } from 'react'

export const ClassificationContext = createContext(null)

export function useClassification() {
  const ctx = useContext(ClassificationContext)
  if (!ctx) {
    throw new Error('useClassification must be used within a ClassificationProvider.')
  }
  return ctx
}
