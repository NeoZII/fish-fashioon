import type { Metadata } from 'next'
import { Contact, LegalPage } from '@/components/legal-page'

export const metadata: Metadata = {
  title: 'Terms of use · Fashion Sea',
  description: 'The terms for the Fashion Sea website and Fit Builder, on the web and inside Discord.',
  alternates: { canonical: '/terms' },
}

export default function Terms() {
  return (
    <LegalPage title="Terms of use" updated="December 25, 2026" other="privacy">
      <p>
        These terms cover the Fashion Sea website and Fit Builder, on the web and as an app inside Discord. By using them you agree to these terms.
        Inside Discord, <a href="https://discord.com/terms">Discord&apos;s terms</a> and age rules apply too.
      </p>
      <h2>What it is</h2>
      <p>
        Fashion Sea is a free catalogue of clothes sold by other shops. Fit Builder is a free tool to put outfits together and save them as a picture or a video.
        We don&apos;t sell anything ourselves.
      </p>
      <h2>What you make</h2>
      <p>
        You can post the pictures and videos you make wherever you like. Only add photos that you have the right to use, and don&apos;t use Fit Builder to make
        anything illegal, hateful, sexual or meant to harass someone.
      </p>
      <h2>Links to your fits</h2>
      <p>A link to a fit holds the pieces, the layout and the name you gave it. Anyone who has the link can open the fit and change their own copy of it.</p>
      <h2>Prices and shops</h2>
      <p>
        Prices are copied from the catalogue on the date shown and can be out of date. The shop page shows the real price. Shop links go to Kakobuy and are
        affiliate links: we can earn a commission when you order. Orders, delivery and returns are between you and the shop.
      </p>
      <h2>Names and pictures of products</h2>
      <p>Product names, brands and product pictures belong to their owners. If something of yours should not be here, tell us and we will look at it.</p>
      <h2>No guarantee</h2>
      <p>The website and Fit Builder are provided as they are. They can change, break or stop at any time.</p>
      <Contact />
    </LegalPage>
  )
}
