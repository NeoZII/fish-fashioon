import type { Metadata } from 'next'
import { Contact, LegalPage } from '@/components/legal-page'

export const metadata: Metadata = {
  title: 'Privacy policy · Fashion Sea',
  description: 'What the Fashion Sea website and Fit Builder do with your data, on the web and inside Discord.',
  alternates: { canonical: '/privacy' },
}

export default function Privacy() {
  return (
    <LegalPage title="Privacy policy" updated="December 27, 2026" other="terms">
      <p>
        This page covers the Fashion Sea website and Fit Builder, on the web and as an app inside Discord. In short: no accounts, no ads, we don&apos;t sell
        data, and your pictures and videos are made on your own device.
      </p>
      <h2>Fit Builder: what stays on your device</h2>
      <p>
        Pictures and videos are made in your browser. They are not uploaded to us, and neither are photos you add. Your posts, your
        settings, and the photos and sounds you add are saved in your own browser, on this device, so you find them again next time. You can delete photos and
        posts in the app, or everything at once by clearing this site&apos;s data in your browser.
      </p>
      <h2>When you share a link to a fit</h2>
      <p>
        The link itself holds the fit: the pieces, the layout and the name you gave it. Photos you added are left out. When someone opens or posts the link, our
        host uses it to draw a preview picture and can keep a copy of that preview to show it faster. We don&apos;t keep a list of fits.
      </p>
      <h2>Fit Builder inside Discord</h2>
      <p>
        Discord tells the app which server, channel and session it was opened in. We don&apos;t use or save this, but it is part of the page address, so it can
        appear for a short time in our host&apos;s technical logs. Requests go through Discord&apos;s own proxy.
      </p>
      <p>
        When you choose Send to Discord or Save, Discord asks if the app may see your basic profile (username, avatar and banner). Discord needs this step to
        accept a file from you. We don&apos;t read, store or share your profile. The access stays in your browser and is gone when you close the app. The picture
        or video you chose goes straight to Discord, where <a href="https://discord.com/privacy">Discord&apos;s privacy policy</a> applies.
      </p>
      <h2>The website</h2>
      <p>
        Favourites and preferences are saved in your browser. We count visits with Vercel Web Analytics, which works without cookies. We also count which items
        are opened in a shop, where visits come from and taps on the Kakobuy sign-up. So that one person counts once a day, we keep a scrambled code made from
        the IP address and browser type. We don&apos;t keep the address itself, and the code is deleted after two days.
      </p>
      <h2>Hosting</h2>
      <p>The site is hosted by Vercel, which processes technical data such as IP addresses to deliver the pages and keep them safe. The counts are kept at Upstash.</p>
      <h2>Links to shops</h2>
      <p>Items link to shop pages on Kakobuy. These are affiliate links, and Kakobuy&apos;s own policy applies there. Product pictures on the website load from the shops&apos; own servers.</p>
      <h2>Removing your data</h2>
      <p>
        Clear this site&apos;s data in your browser to remove saved fits, favourites and preferences. You can remove the app&apos;s access in Discord under User
        Settings, Authorized Apps.
      </p>
      <Contact />
    </LegalPage>
  )
}
