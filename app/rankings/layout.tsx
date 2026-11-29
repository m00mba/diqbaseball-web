import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Top Players | Diamond IQ Baseball',
  description: 'Diamond IQ rankings of active baseball players with public profiles.',
}

export default function RankingsLayout({ children }: { children: React.ReactNode }) {
  return children
}
