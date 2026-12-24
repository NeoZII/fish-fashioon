/**
 * Fits shown in the menu and on the Community Hub. All were made in the Fit
 * Builder. `link` is what its "Copy link" button puts after `#f=`, so a click
 * opens that exact fit, ready to change. Pictures: public/community/<id>.webp
 * (640 x 800) and <id>-s.webp (128 x 160).
 */
export type CommunityFit = { id: string; name: string; link: string }

export const COMMUNITY_FITS: CommunityFit[] = [
  {
    id: 'wine-dark',
    name: 'Wine dark',
    link: 'WzEsIjQ6NSIsIldpbmUgZGFyayIsImNvbGxhZ2UiLFsic29mdCIsNDAsNDUsOTAsIiMwYzFhMWYiLCIjNGZjM2U4Iiwic29saWQiLCIjZmZmZmZmIix0cnVlLHRydWUsZmFsc2UsdHJ1ZV0sW1siMzAwNCIsMjU1LDMwMCwyMzQuNiwwLDMsMCwwXSxbIjQyMCIsNTc1LDMyNSwzNTAsMCwyLDAsMF0sWyIxNTMiLDQzMCw3MDAsMzMyLjgsMCwxLDAsMF0sWyIxMzI0IiwxNjAsODM1LDE0OC4yNSwwLDQsMCwwXSxbIjEyNjUiLDYwMCw5MiwxMTQuMTgsMCw1LDAsMF0sWyIxMjI2Iiw2ODUsNjQwLDE1Ny40NSwwLDYsMCwwXV1d',
  },
  {
    id: 'violet-hour',
    name: 'Violet hour',
    link: 'WzEsIjQ6NSIsIlZpb2xldCBob3VyIiwiY29sbGFnZSIsWyJzb2Z0Iiw0MCw0NSw5MCwiIzBjMWExZiIsIiM0ZmMzZTgiLCJzb2xpZCIsIiNmZmZmZmYiLHRydWUsdHJ1ZSxmYWxzZSx0cnVlXSxbWyI3MjIiLDI1NSwzMDAsMzcwLjM1LDAsMywwLDBdLFsiNDEzIiw1NzUsMzI1LDMwOC43OCwwLDIsMCwwXSxbIjE2OSIsNDMwLDcwMCwyNDEuNDksMCwxLDAsMF0sWyIxMzI0IiwxNjAsODM1LDE0OC4yNSwwLDQsMCwwXSxbIjExMjkiLDYwMCw5MiwxMjEuODMsMCw1LDAsMF0sWyIxMjI2Iiw2ODUsNjQwLDE1Ny40NSwwLDYsMCwwXV1d',
  },
  {
    id: 'web-spinner',
    name: 'Web spinner',
    link: 'WzEsIjQ6NSIsIldlYiBzcGlubmVyIiwiY29sbGFnZSIsWyJzb2Z0Iiw0MCw0NSw5MCwiIzBjMWExZiIsIiM0ZmMzZTgiLCJzb2xpZCIsIiNkNWQ4ZDkiLHRydWUsdHJ1ZSxmYWxzZSx0cnVlXSxbWyI5OTkiLDI1NSwzMDAsNDIwLDAsMywwLDBdLFsiNDY1Iiw1NzUsMzI1LDI3OS40NSwwLDIsMCwwXSxbIjgwIiw0MzAsNzAwLDM5MCwwLDEsMCwwXSxbIjMzNjUiLDE2MCw4MzUsMjE1LDAsNCwwLDBdLFsiMTk5OCIsNjAwLDkyLDE0NS4wMSwwLDUsMCwwXSxbIjE5OTkiLDY4NSw2NDAsMTc1LDAsNiwwLDBdXV0',
  },
  {
    id: 'leopard-lining',
    name: 'Leopard lining',
    link: 'WzEsIjQ6NSIsIkxlb3BhcmQgbGluaW5nIiwiY29sbGFnZSIsWyJzb2Z0Iiw0MCw0NSw5MCwiIzBjMWExZiIsIiM0ZmMzZTgiLCJzb2xpZCIsIiNlZmU3ZGMiLHRydWUsdHJ1ZSxmYWxzZSx0cnVlXSxbWyIzMzc5IiwyNTUsMzAwLDQyMCwwLDMsMCwwXSxbIjYwOCIsNTc1LDMyNSwzMDUuOTEsMCwyLDAsMF0sWyIyMDAxIiw0MzAsNzAwLDIxMC45MSwwLDEsMCwwXSxbIjEzMjMiLDE2MCw4MzUsMTQ4Ljg0LDAsNCwwLDBdLFsiMTEzNyIsNjAwLDkyLDE3MCwwLDUsMCwwXSxbIjEwOTgiLDY4NSw2NDAsMTc1LDAsNiwwLDBdXV0',
  },
  {
    id: 'pink-noise',
    name: 'Pink noise',
    link: 'WzEsIjQ6NSIsIlBpbmsgbm9pc2UiLCJjb2xsYWdlIixbInNvZnQiLDQwLDQ1LDkwLCIjMGMxYTFmIiwiIzRmYzNlOCIsInNvbGlkIiwiI2U5ZDNkMCIsdHJ1ZSx0cnVlLGZhbHNlLHRydWVdLFtbIjMwMDUiLDI1NSwzMDAsMzg1Ljg1LDAsMywwLDBdLFsiMTA2MCIsNTc1LDMyNSwyNDYuNDcsMCwyLDAsMF0sWyIxNzEiLDQzMCw3MDAsMjIzLjYsMCwxLDAsMF0sWyIzMzY1IiwxNjAsODM1LDIxNSwwLDQsMCwwXSxbIjExMTkiLDYwMCw5MiwxNzAsMCw1LDAsMF0sWyIxMjYzIiw2ODUsNjQwLDc1LjQ0LDAsNiwwLDBdXV0',
  },
  {
    id: 'loose-laces',
    name: 'Loose laces',
    link: 'WzEsIjQ6NSIsIkxvb3NlIGxhY2VzIiwiY29sbGFnZSIsWyJzb2Z0Iiw0MCw0NSw5MCwiIzBjMWExZiIsIiM0ZmMzZTgiLCJzb2xpZCIsIiNmZmZmZmYiLHRydWUsdHJ1ZSxmYWxzZSx0cnVlXSxbWyI5MDgiLDI1NSwzMDAsMzU4Ljc1LDAsMywwLDBdLFsiNTc0Iiw1NzUsMzI1LDM1MCwwLDIsMCwwXSxbIjI5MCIsNDMwLDcwMCwzNDkuNTQsMCwxLDAsMF0sWyIxMzE4IiwxNjAsODM1LDIxNSwwLDQsMCwwXSxbIjExMzIiLDYwMCw5MiwxNjQuODQsMCw1LDAsMF0sWyIxMjY2Iiw2ODUsNjQwLDE3NSwwLDYsMCwwXV1d',
  },
  {
    id: 'cloud-cover',
    name: 'Cloud cover',
    link: 'WzEsIjQ6NSIsIkNsb3VkIGNvdmVyIiwiY29sbGFnZSIsWyJzb2Z0Iiw0MCw0NSw5MCwiIzBjMWExZiIsIiM0ZmMzZTgiLCJzb2xpZCIsIiNiOWM4ZDYiLHRydWUsdHJ1ZSxmYWxzZSx0cnVlXSxbWyI3NDMiLDI1NSwzMDAsMjg4LjgsMCwzLDAsMF0sWyI1NDMiLDU3NSwzMjUsMjk1LjU2LDAsMiwwLDBdLFsiNzEiLDQzMCw3MDAsMTc5LjcxLDAsMSwwLDBdLFsiMTMyMSIsMTYwLDgzNSwxODcuNjMsMCw0LDAsMF0sWyIxMTE3Iiw2MDAsOTIsMTIzLjU2LDAsNSwwLDBdLFsiMTIyMyIsNjg1LDY0MCwxNzQuMzEsMCw2LDAsMF1dXQ',
  },
  {
    id: 'night-shift',
    name: 'Night shift',
    link: 'WzEsIjQ6NSIsIk5pZ2h0IHNoaWZ0IiwiY29sbGFnZSIsWyJzb2Z0Iiw0MCw0NSw5MCwiIzBjMWExZiIsIiM0ZmMzZTgiLCJzb2xpZCIsIiNmZmZmZmYiLHRydWUsdHJ1ZSxmYWxzZSx0cnVlXSxbWyIzMzUyIiwyNTUsMzAwLDI5OC40LDAsMywwLDBdLFsiMTA0NiIsNTc1LDMyNSwzNTAsMCwyLDAsMF0sWyIyMzIiLDQzMCw3MDAsMzE0LjUsMCwxLDAsMF0sWyIxMzIyIiwxNjAsODM1LDE2OC43NSwwLDQsMCwwXSxbIjExMzUiLDYwMCw5MiwxNDMuNTEsMCw1LDAsMF0sWyIxMjEyIiw2ODUsNjQwLDE3NSwwLDYsMCwwXV1d',
  },
]

export const FIT_BUILDER_URL = '/fit-builder/index.html'
export const fitUrl = (fit: CommunityFit) => `${FIT_BUILDER_URL}#f=${fit.link}`
export const fitImage = (fit: CommunityFit, small = false) => `/community/${fit.id}${small ? '-s' : ''}.webp`
