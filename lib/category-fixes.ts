import type { Product } from './data'

/**
 * Single items whose name does not tell what they are ("Nostalgic Hoodie" with
 * a full zip, "RL vintage" which is a polo). Checked on the photos, 31 Dec 2026.
 *
 * [key, category it had, right category]. A fix only applies while the item
 * still has the old category, so a later correction in the sheet always wins.
 */
const FIXES: [key: string, from: string, to: string][] = [
  ['0y0i3se1dr', 'JACKETS', 'ZIP-UPS'], // SECRETAGENTS VKEI Jacket
  ['1e0u0nl1me', 'JACKETS', 'ZIP-UPS'], // LGB Star Zip Boxer Parka Hoodie
  ['1y48y601qb', 'JACKETS', 'ZIP-UPS'], // Artiemaster distressed raw-edge full-zip hoodie jacket, 4 colors
  ['1yeq6an1wb', 'HOODIES', 'ZIP-UPS'], // Nostalgic Hoodie
  ['1h29vd91cp', 'HOODIES', 'ZIP-UPS'], // WEBBAR Cute Hoodie
  ['1tm24r611l', 'HOODIES', 'ZIP-UPS'], // RYE CHASIN Kiss Hoodie
  ['06hiyd21u9', 'HOODIES', 'ZIP-UPS'], // GRAILZ Project Beware of God SS25 Hoodie
  ['09iaxrq1us', 'HOODIES', 'ZIP-UPS'], // Yeezy Hoodie
  ['1ujrms31n8', 'HOODIES', 'ZIP-UPS'], // 14th Addiction B Terry Cross Hoodie
  ['06nklij12h', 'HOODIES', 'ZIP-UPS'], // Balenciaga Blank Tower Hoodie (Best Batch)
  ['03as6ua0kf', 'HOODIES', 'ZIP-UPS'], // Maison Margiela Unfinished Embroidery Hoodie
  ['0y22e5j1gr', 'HOODIES', 'ZIP-UPS'], // United States Flag Pattern Hoodie
  ['0gs686o13f', 'HOODIES', 'ZIP-UPS'], // Hysteric Glamour "Destroy" Studded Hoodie w/ Removable Sleeves
  ['1v45gw51me', 'HOODIES', 'ZIP-UPS'], // Maris Rock Bunny Ear Hoodie
  ['1qtukxq01z', 'HOODIES', 'ZIP-UPS'], // Sterling Ruby USA Candles Hoodie
  ['11va5xu00s', 'HOODIES', 'ZIP-UPS'], // Share Spirit Goggles Hooded Sweatshirt
  ['1clr1z91v0', 'HOODIES', 'ZIP-UPS'], // Ezwik Studded Distressed Skull Cross Visual Kei Hoodie
  ['03z87y41pn', 'HOODIES', 'ZIP-UPS'], // Nemu Punk Lace Fur Collar Hoodie
  ['19jdhqn0yz', 'HOODIES', 'ZIP-UPS'], // Serumcore Ekam Wizard Hood Multi-Zip Paneled Hoodie
  ['0cqk1dm149', 'HOODIES', 'ZIP-UPS'], // SS21 Rick Owens 'Phlegethon' Dark Cherry Gimp Hoodie
  ['1ot1xcw09e', 'HOODIES', 'ZIP-UPS'], // LE LOSANGE Mohawk Hoodie 430g
  ['1fnvki41ei', 'HOODIES', 'ZIP-UPS'], // Acne Studios 1996 Charcoal Collared Zip Sweatshirt
  ['058igvn0tq', 'HOODIES', 'ZIP-UPS'], // FW15 Brown Mountain Cropped Slim Wizard Hoodie
  ['1xbkyj61wc', 'HOODIES', 'ZIP-UPS'], // Martine Rose Heavyweight Washed Blue Patch Asymmetric Zip Fleece
  ['0wq9fai1d3', 'LONGSLEEVES', 'ZIP-UPS'], // Chainsaw Man Makima Longsleeve Zip-Up
  ['06eejhr0vl', 'LONGSLEEVES', 'ZIP-UPS'], // burberry Black Label Fur Collar
  ['1honpmn1pv', 'SWEATS', 'ZIP-UPS'], // JCAESAR FW23 Dirty Dyed White Sweater Zip-Up
  ['1qp630s04q', 'SWEATS', 'ZIP-UPS'], // Fyredwrld Double-Sided Plaid Sweatshirt - Navy
  ['0war74x09k', 'SWEATS', 'ZIP-UPS'], // Fyredwrld Double-Sided Plaid Sweatshirt Black-blue
  ['1kxu6jm0cd', 'SWEATS', 'ZIP-UPS'], // Fyredwrld Double-Sided Plaid Sweatshirt Reddish-brown
  ['0s8ar0i108', 'SWEATS', 'ZIP-UPS'], // Fyredwrld Double-Sided Plaid Sweatshirt Greyish-yellow
  ['0765qpm09d', 'SWEATS', 'ZIP-UPS'], // WINFARLAB Patchwork Frayed Distressed Grey Sweatshirt
  ['1ecu3hg1oe', 'SWEATS', 'ZIP-UPS'], // LE LOSANGE Mohawk Batwing Boxy Sweatshirt
  ['1k896g10d0', 'SWEATERS', 'ZIP-UPS'], // Supreme Zipper sweater
  ['0yu4e8714e', 'SWEATERS', 'ZIP-UPS'], // Basicannals Skeleton Jacquard Hooded Zip Knit Sweater
  ['0xqkimd1r5', 'JACKETS', 'SWEATERS'], // FIVEKOH Paramedic Longsleeve Sweater
  ['0ip3mlt0hb', 'SWEATS', 'SWEATERS'], // supreme FW26 Jacquard Sleeve Half Zip Sweater
  ['06f6p3y1pe', 'JACKETS', 'SETS'], // Black Nike new tech fleece (3 Colorways)
  ['0k4l2bm0a5', 'JACKETS', 'SETS'], // Supreme Division Tracksuit
  ['01v4ngv1gm', 'PANTS', 'SETS'], // Heavyweight Crest Tracksuit - England Exclusive
  ['0ynx57t1yh', 'PANTS', 'SETS'], // Heavyweight Crest Tracksuit - Italy Exclusive
  ['1s7jl0806w', 'PANTS', 'SETS'], // Heavyweight Crest Tracksuit - Japan Exclusive
  ['177tac006x', 'PANTS', 'SETS'], // Heavyweight Crest Tracksuit - France Exclusive
  ['0y4kvrs0cs', 'PANTS', 'SETS'], // Heavyweight Crest Tracksuit - Brazil Exclusive
  ['00vl8k5127', 'PANTS', 'SETS'], // supreme FW26 Cotton Ripstop Track
  ['1b7qbl31xf', 'SWEATPANTS', 'SETS'], // KLICKCLAK Bloke Core Sweatpants Sets
  ['1bqe3760sc', 'JACKETS', 'PANTS'], // Balmain Homme 14FW Leather Biker
  ['0vumbga14g', 'SWEATPANTS', 'PANTS'], // Undercover AW02 "REBELGODS" Hybrid Denim Sweatpants
  ['0g637fr0t6', 'SWEATPANTS', 'PANTS'], // 420 GSM 100% Cotton Loose-Fit Trousers (3 Colorways)
  ['1v7tf2k0rn', 'SWEATPANTS', 'PANTS'], // Rick Owens DRKSHDW Creatch Cargo Pants
  ['0oj46wx0xq', 'JACKETS', 'COATS'], // Le Grande Bleu (L.G.B.) Black Mid-Length Parka Black Medium Parka
  ['1h8zkg5100', 'JACKETS', 'COATS'], // L.G.B. Mid and Long Fur Parka
  ['0p1jelg0y4', 'COATS', 'JACKETS'], // Fur Collar Hooded Fleece-Lined Padded Coat
  ['10aizh31qy', 'COATS', 'JACKETS'], // Navy Big Fur Collar Padded Coat
  ['1pc361401u', 'COATS', 'JACKETS'], // No Faith Studios Padded Double-Breasted Asymmetric Zip Work Parka
  ['1rb73d6192', 'HOODIES', 'JACKETS'], // 14th Addiction Early Horizon Leather Panel Patchwork Hoodie
  ['03mjwmh13u', 'HOODIES', 'JACKETS'], // 14th Addiction Early Horizon Leather Panel Patchwork Hoodie
  ['1gnpt6r188', 'SWEATERS', 'JACKETS'], // No Faith Studios Matte Light Khaki Deconstructed Knit-Collar Bomber Ja
  ['1yb6vgu06e', 'HOODIES', 'LONGSLEEVES'], // Enfants Riches Déprimés Print Waffle Thermal
  ['1358ata1pb', 'HOODIES', 'LONGSLEEVES'], // Beauty:Beast AW98 ‘Hyper Overdrive Faith’ Longsleeve (Best)
  ['0v793so193', 'T-SHIRTS', 'LONGSLEEVES'], // SHIBU Lain Shirt
  ['19hqw7d0bc', 'T-SHIRTS', 'LONGSLEEVES'], // WINFARLAB Medieval Shirt
  ['1dmz54b1up', 'T-SHIRTS', 'LONGSLEEVES'], // Drain Gang x Sad Boy Bladee Cold Visions
  ['1yxjxh4164', 'T-SHIRTS', 'LONGSLEEVES'], // Che Sayso Says Unreleased Merch
  ['0hh8sog09n', 'T-SHIRTS', 'LONGSLEEVES'], // SOLVA "SHADOWLINE" Slim Fit Modal Blend Tee - Black
  ['0b3tth10d8', 'T-SHIRTS', 'LONGSLEEVES'], // Ann Demeulemeester 2026 Burgundy Portrait Print Tee
  ['0rnyqcd1i6', 'T-SHIRTS', 'LONGSLEEVES'], // Acne Studios 1996 Night Black Linen-Cotton Pocket Tee
  ['1bx2rjg0kv', 'SWEATS', 'LONGSLEEVES'], // Hysteric Glamour Guitar Girl
  ['0izhyzq19e', 'SWEATS', 'LONGSLEEVES'], // VINKID Ladder Peace Shirt
  ['1k0t7vo108', 'SWEATERS', 'LONGSLEEVES'], // WINFARLAB Knight Cropped Sweater
  ['0cuwx2e0dv', 'SWEATERS', 'LONGSLEEVES'], // Hysteric Glamour Sweater
  ['0bb4b420ty', 'SWEATERS', 'LONGSLEEVES'], // FIVEKOH the Hunt Sweater
  ['0kd9hzs0c8', 'SWEATERS', 'LONGSLEEVES'], // Artiemaster vintage washed waffle-knit Henley long-sleeve shirt, 6 col
  ['0qjcv600ci', 'SHIRTS', 'LONGSLEEVES'], // LCE Button Up Longsleeve Shirts
  ['1mpmss51dn', 'HOODIES', 'SHIRTS'], // Supreme x Number (N)ine Hooded Flannel
  ['0roqk8p0ff', 'T-SHIRTS', 'SHIRTS'], // Peace in War Shirt
  ['0f0wqbp162', 'T-SHIRTS', 'SHIRTS'], // Yung Lean x Sad Boys Stranger
  ['1777ah81w6', 'T-SHIRTS', 'SHIRTS'], // Polo Ralph Lauren Green Asian Dragon Shirt
  ['1uats3y0jy', 'T-SHIRTS', 'SHIRTS'], // Ralph Lauren Plaid Short-Sleeve Shirt
  ['1v9oaco08s', 'T-SHIRTS', 'SHIRTS'], // RL vintage
  ['1fpll3b0rt', 'T-SHIRTS', 'SHIRTS'], // RL No. 6 Short-Sleeve Shirt
  ['0gwc2xc06k', 'T-SHIRTS', 'SHIRTS'], // RL No. 10 Short-Sleeve Shirt
  ['1ldq10g15q', 'T-SHIRTS', 'SHIRTS'], // RL White Tee
  ['1q1e72c0j3', 'T-SHIRTS', 'SHIRTS'], // RL Classic No. 3 Short-Sleeve Shirt (4 Colorways)
  ['1vtilxs00j', 'T-SHIRTS', 'SHIRTS'], // Polo Ralph Lauren Custom Slim Fit Big Pony City Polo T-Shirt (8 Colorw
  ['1msbowt1ym', 'T-SHIRTS', 'SHIRTS'], // Ralph Lauren Striped T-Shirt
  ['0x2fomy06a', 'T-SHIRTS', 'SHIRTS'], // LE LOSANGE Mohawk Warhorse Embroidered Waffle Polo Tee
  ['06189451vd', 'LONGSLEEVES', 'SHIRTS'], // Yohji Yamamoto REI Ayanami Shirt
  ['1uz4wji1rb', 'LONGSLEEVES', 'SHIRTS'], // SANSLAWS Girls Stars Embroidered Shirt
  ['1h9ktgw04b', 'SWEATS', 'SHIRTS'], // 99CLUB Striped Sweatshirt
  ['1jrbyhl0kp', 'T-SHIRTS', 'TANKTOPS'], // WANNA LAB 3 PRECENT Shirt
  ['0thxxxl06f', 'T-SHIRTS', 'TANKTOPS'], // WINFARLAB Star Shirt
  ['113mjcv1yx', 'T-SHIRTS', 'TANKTOPS'], // Martine Rose Navy Deconstructed Logo Double Vest
  ['1ingkq11oy', 'T-SHIRTS', 'JERSEYS'], // Bladee x Drain Fiend Jersey Tee
  ['1c9sqyz1x2', 'T-SHIRTS', 'JERSEYS'], // LE LOSANGE Mohawk Speaker Skull Jersey Tee
  ['1fg44fp1bd', 'LONGSLEEVES', 'JERSEYS'], // Real Madrid Chainsaw Man Reze Shirt
  ['11v1kva1ja', 'T-SHIRTS', 'SWEATS'], // Supreme Badge half-zip shirt
  ['08gx6o41bk', 'SWEATERS', 'SWEATS'], // Number Nine Double Skull Sweater
  ['09ca5fz0s9', 'SWEATERS', 'SWEATS'], // Givenchy Stars Sweater
  ['1p9a2oh1jb', 'SWEATERS', 'SWEATS'], // Givenchy Stars Sweater Red
  ['0fkh1x30wn', 'SWEATERS', 'SWEATS'], // Givenchy Stars Sweater
  ['1jddf920fn', 'SWEATERS', 'SWEATS'], // Givenchy Stars Sweater Gold
  ['1h12gm81hn', 'SWEATERS', 'SWEATS'], // ERD 24FW Ny YRC Sweater (Best Batch)
  ['0zpbksf1td', 'SWEATERS', 'SWEATS'], // Celine SS20 "My Own Worst Enemy" Sweater
  ['1rwkdlk111', 'SWEATERS', 'SWEATS'], // Celine SS20 David Kramer "Nostalgia" Crewneck Sweater
  ['0wtfjt205j', 'SWEATERS', 'SWEATS'], // Undercover AW02 "Witch's Cell Division" Velcro Patch Round Neck Sweate
  ['1pcx8o50bw', 'SWEATERS', 'SWEATS'], // Saint Laurent Paris AW15 Five-Zip Sweatshirt
  ['0v0ko6e0u6', 'SWEATERS', 'SWEATS'], // Beauty:Beast Spiderweb Embroidered Longsleeve Sweater
  ['06jaucm1g2', 'ZIP-UPS', 'HOODIES'], // roniny
  ['1tbzdwv1gl', 'ZIP-UPS', 'HOODIES'], // Vetements FW18 Titanic Hoodie
  ['0zwo6b907w', 'ZIP-UPS', 'HOODIES'], // A Knife Hoodie
  ['1a5julh0mi', 'ZIP-UPS', 'HOODIES'], // Berserk Guts Hoodie
  ['13krc0o164', 'SWEATS', 'HOODIES'], // Supreme x MM6 Distressed sweatshirt
  ['0w9e9gn0jv', 'SWEATS', 'HOODIES'], // Fear of God Inspired Sherpa Half-Zip Sweatshirt
  ['1809z711tm', 'SWEATS', 'HOODIES'], // DETW Red Star Badge Studded Collared Sweatshirt
  ['0ivntna1ic', 'SWEATS', 'HOODIES'], // DEHZ 26AW Dark Alley Thorns Boxy Button Sweatshirt
  ['1xmocmd1gl', 'SWEATERS', 'HOODIES'], // Without Me Destroyed Sweater
  ['0kmtqtt0yb', 'SWEATERS', 'T-SHIRTS'], // Magliano 26SS Cream Henley Ribbed Knit Tee
  ['1ugpcnp00s', 'SWEATERS', 'T-SHIRTS'], // ERD Pearl Cotton Sheer Knit Print Boxy Tee
  ['1xqcef51m8', 'SWEATERS', 'T-SHIRTS'], // ERD 555 Red & White Print Knit Boxy Tee
  ['0bupxtk1db', 'PANTS', 'T-SHIRTS'], // LGB Cross Black and White Patchwork
  ['0rhlxue0os', 'PANTS', 'SHORTS'], // White Dirty-Dyed Splatter 2006 Cropped Curved Jeans
  ['1q0jkoq03q', 'PANTS', 'SHORTS'], // Washed Blue Ripped Straight Cropped Jeans
  ['05yi99b043', 'SHORTS', 'BOXERS'], // Supreme Plaid Shorts
  ['0x8fths0qc', 'ACCESSORIES', 'HATS'], // Drill Hood Zipper Mask
  ['1qtncvr1eq', 'CAPS', 'HATS'], // Ambulance Beret
  ['1rgiixp087', 'BAGS', 'BACKPACKS'], // Givenchy Rottweiler Bag
  ['0a1t7gk1gw', 'BOOTS', 'SHOES'], // Balenciaga Rhino Derpy
  ['1bempn51o4', 'BOOTS', 'SHOES'], // Balenciaga Steroid Boot Derby
  ['0krxscb1jv', 'BOOTS', 'SHOES'], // Prada Loafers / Boots (20+ styles)
  ['1r1qplj0ki', 'BOOTS', 'SHOES'], // SM 06 Swear London Platform Shoes
  ['1dnba7q1m6', 'BOOTS', 'SHOES'], // Demonia Neptunes (Restock)
  ['0z6aeju0vn', 'BOOTS', 'SHOES'], // Swear London Alternative Mad Planet 07 Shoes
  ['00gx8ae026', 'BOOTS', 'SHOES'], // Swear London Alternative Mad Planet 07 Shoes grey
  ['02f9viq12o', 'BOOTS', 'SHOES'], // The Old Curiosity Shop Spiked Low Hog Toes
  ['07pkbms1go', 'SHOES', 'BOOTS'], // Rick Owens Kiss Heels
  ['0f1p9vg0i2', 'SHOES', 'SLIDES'], // Rick Owens x Birkenstock (Over priced af lol)
  ['1np8kks1bf', 'SHOES', 'SLIDES'], // Dior Birkenstocks
  ['18pneei0b1', 'SHOES', 'SLIDES'], // Balenciaga Birkenstocks
  ['0muywnl1ca', 'SHOES', 'SLIDES'], // LE LOSANGE Mohawk Horsehair Clogs
  ['1vxi1y0190', 'SHOES', 'SLIDES'], // No Faith Studios Black Leather Mules
  ['1viijvp0jg', 'SWEATS', 'HOODIES'], // KLICK CLAK Heavyweight Purple Vampire Destroyed Sweatshirt
  ['1vu3bzt141', 'SWEATS', 'HOODIES'], // KLICK CLAK Crystal Pink Graffiti Destroyed Sweatshirt
  ['1xxl3qj085', 'SWEATS', 'HOODIES'], // KLICK CLAK Apple Green Pixel Dot Sweatshirt
  ['1kj15cb1ne', 'SHOES', 'BOOTS'], // CCP 2687p 2.0
  ['0gy9n6i0ry', 'LONGSLEEVES', 'SHIRTS'], // KLICK CLAK Washed Plaid Sleeve Layered Polo Long Sleeve
  ['00jsc791eu', 'LONGSLEEVES', 'SHIRTS'], // KLICK CLAK Distressed Browser 3D Print Polo Long Sleeve
  ['1qkoa1w157', 'SWEATERS', 'JACKETS'], // KLICK CLAK Knit Collar Harrington Padded Jacket
]

const BY_KEY = new Map(FIXES.map(([key, from, to]) => [key, { from, to }]))

export const fixCategoriesByPhoto = (items: Product[]): Product[] =>
  items.map((item) => {
    const fix = BY_KEY.get(item.key)
    return fix && item.category === fix.from ? { ...item, category: fix.to } : item
  })
