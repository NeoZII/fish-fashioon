import localFont from 'next/font/local'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { FIT_BUILDER_URL } from '@/lib/community-fits'

const hanken = localFont({ src: '../public/fit-builder/hanken-grotesk.woff2', weight: '100 900', display: 'swap' })

/** Terms and privacy: one white panel on deep teal, the look of the Fit Builder. */
export function LegalPage({ title, updated, other, children }: { title: string; updated: string; other: 'terms' | 'privacy'; children: ReactNode }) {
  const link = 'flex min-h-11 items-center rounded-full px-4 hover:bg-white/10'
  return (
    <div className={`${hanken.className} min-h-dvh bg-[#06323e] px-3 pb-10 text-[17px] leading-[1.6] text-[#0c1a1f]`}>
      <nav className="mx-auto flex max-w-[720px] flex-wrap items-center gap-1 py-3 text-[15px] font-medium text-white" aria-label="Fashion Sea">
        <Link href="/" className={`${link} mr-auto`}>Fashion Sea</Link>
        {/* A static page of its own, so a normal link. */}
        <a href={FIT_BUILDER_URL} className={link}>Fit Builder</a>
        <Link href={`/${other}`} className={link}>{other === 'terms' ? 'Terms' : 'Privacy'}</Link>
      </nav>
      <main className="mx-auto max-w-[720px] rounded-[24px] bg-white px-5 pb-10 pt-8 sm:px-12 [&_a]:underline [&_a]:underline-offset-2 [&_h2]:mb-1.5 [&_h2]:mt-7 [&_h2]:text-[19px] [&_h2]:font-semibold [&_p]:mb-3">
        <h1 className="text-[30px] font-semibold leading-tight">{title}</h1>
        <p className="text-[#66767b]">Last updated {updated}</p>
        {children}
      </main>
    </div>
  )
}

export function Contact() {
  return (
    <>
      <h2>Contact</h2>
      <p>
        Open a ticket in the <a href="https://discord.gg/YePvMM7cgm">Fashion Sea Discord</a>. We answer questions and requests about your data there.
      </p>
    </>
  )
}
