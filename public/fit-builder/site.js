// The addresses and facts shown in the tool and printed on everything it exports.
export const SITE = {
  name: 'Fashion Sea',
  // The small text on every picture and video: "made using fashionsea".
  mark: 'fashionsea',
  // Printed on the end card. Videos stay online for years, so this is the real domain.
  show: 'fashionsea.online',
  // Used in links and QR codes. Same rule as LINK_URL in lib/site.ts: some networks still block
  // the new domain, so links use the backup address. Change both together (about mid-January 2027).
  link: 'https://v0-fashionsea.vercel.app',
  discord: 'https://discord.gg/q2EJG25Ebc',
  members: '11.8k',
  // The day the prices in pieces.json were copied from the catalogue.
  prices: '2026-12-24',
};
