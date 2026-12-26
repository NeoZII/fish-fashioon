import { FaqView } from '@/components/faq-view'
import { JsonLd } from '@/components/json-ld'
import { faqJsonLd } from '@/lib/structured-data'
import { toolMetadata } from '@/lib/tool-metadata'
import { TOOLS_TEXT } from '@/lib/tools-text'

export const metadata = toolMetadata(
  '/faq',
  'FAQ',
  'How ordering through Kakobuy works: payments, shipping cost and time, returns, customs, coupons, and how Fashion Sea makes money.',
)

export default function FaqPage() {
  return (
    <>
      <JsonLd data={faqJsonLd(TOOLS_TEXT.en.faq.groups.flatMap((g) => g.items))} />
      <FaqView />
    </>
  )
}
