/**
 * Ordinary words and well-known names that may be written "Hoodie" when the
 * sheet has "HOODIE" (see lib/tidy-title.ts). A capitals word that is not here
 * (ERD, VTM, KLICK CLAK, 14FW...) may be a label or an abbreviation, so it
 * keeps its capitals. Server only: never import this in a client component.
 */
export const TITLE_WORDS: ReadonlySet<string> = new Set(
  `
about abstract acid acne action active addiction adidas against age air airborne airbrush akane akimbo akira
alice all alone alphafly alt alyx amazing ambulance amiri and andy angel angelina angels anglomania angry
anime anniversary anon anonymous anti antwerp aoi april arabic arch archive arcteryx are arena argyle arm
armor armour army art arte artie ashlyn asian assemblage asuka asymmetrical at auaa authentic autumn ayanami
baby back backpack backpacks backstage bag baggy bags balaclava balance balenciaga ball balmain banana bandage
bape barbed barcelona barcode baseball basket bass bastard bat batch battlefield batwing beaded beanie beanies
bear beast beauty bedrock behelit beige being bell belt belted belts belvet beret berserk best beta between
beware beyblades bicycle big biker bill bird birkenstocks black blade blank blazer blink bloke blood bloody
blossom blue blues body boi bolans bomb bomber bone bones bono books boot bootcut boots bottle bottoms bow box
boxer boxers boxing boxy boy bracelet bracelets brad brand brandless brent briefs bro bronze brooch brown
bruce brushed bubble buddha budget bug built bullet bully bunny burberry burgundy burned but butcher butterfly
button buttons by cab calvin camo camouflage camp canada candy canvas cap caps car card cardigan cardigans
cards cargo cargos carhartt carpenter carpets carson carti cartoon case cashew cashmere castle cat celine
censored certified chain chains chainsaw champions chance chanel chaos charcoal charm chateau cheap checkered
cherry chief chinese choker christian chromakopia chrome cinder cindy city claires class clawmarks climbing
clockwork cloned cloth club coat coats cobain cobra code coffin cold collab collar collared collection college
colombia colored colors colorway colorways combat comedy comet comfy comic comme concept confront contort
control cooler corduroy corduroys core cotton couch cowboy crash cream creator creeper crewneck crime
crocodile cropped cross crossbody crosses crow crows cruise crust cry crybaby crying crystal crystals cuban
curious cursive custom cut cute cyrus damaged damian dark darkness dead death decapitated decides
deconstructed definition demna demon demonia denim denji depression des desert design destroy destroyed
destruction detachable details detroit devil diamond dice die died diesel diet digimon dio dior dirty disco
distressed dog dolce don don't donda doom dot double dove down dragon drain drake dream dregs dress dried
drill drip droland drop dropout drug drugs duffel duffle dumbo durag dye dyed dynamite earings early earrings
eat eden edgy edition effect egoism eleven emblem embossed embroidered embroidery emil emma emoji emosen
empire ends enemy enfants england english era escape essential evangelion every everyone everything evil evisu
exclusive existence extended eye eyes face faded fairy faith faiyaz fake falcon famiglia fantasies fantasy far
fascination fashion fast fat fate fav feather federal feel feet female fender fermenting figure figures film
final fine fire fisherman fit fitted five flag flame flames flannel flare flared flash fleece flex floral
flower fly flying fog follow foot football for forbidden force form fortnite found frank frayed freak freedom
french friends from fruit fuck full fur futures gabbana gallery gang garderobe garment gats gazer gel gem
gemini gemstone generation genesis genius geobasket ghost girl girls givenchy glamour glasses glitter gloves
go goat god gods goggle going gold good goose gore got goth gothic gradient graffiti grails graphic gray green
grey griffith grill gucci guitar gun gundam gunmetal guru guts guy gyro hair half hammer hand happens harlow
harry hat hates hats head headache headed headset headshot heart hearts heat heaven heavy heavyweight hedi
heels held heliot hello helmut hem henley heretics high hiking hill hirst hogwash hoka holder hole holiday
hollywood holy homixide homme hood hooded hoodie hoodies horse horses house huge human hunt hunting hurricane
hybrid hydrogen hysteric i'm ice iced iceland iconic ideology idle idol if ifsixwasnine impossible in inch
industry initial initiator insane inside inspired interested inverted is island it's ito ivory jack jacket
jackets jade jaded jaestudios japan japanese jean jeans jeans' jeremy jersey jerseys jesus jeweler joestar
johnny jojo jonathan joris jorts joseph journal junior junji junya just kankan kanye kapital kappa kardashian
karma kate kawai keef keep ken kendrick key keychain keyring khaki kick kicking kid kids kiko kill killer
kills kingship kira kiss kitty klaus klein knife knight knit knitted know korean krueger kurt lab label lace
laced ladder lady lain lamar lamb lang languid large lauren laurent lavender layer layered layers leaf league
lean leather leave led lee leg legacy legalize leggings lego lemaire leopard less lettering letters levi
liberty life light lighter lightning lightweight like lilac limited linen links lip live loafers logo logos
london lonely long longsleeve longsleeves loop loose loud louis love low luce luster lusters luxury mad made
madrid mafia magician magliano maison makima man manchester margiela marlboro marmont maroon mart martine mask
mass master mastermind matrix max maximum may maya me medic medicine medieval memories menes merch merge
mermaid mesh messenger metal metallica metro mewtwo mic mickey mid migration mihara miku miller mind misa
miserables missing mist mittens miu mohair mohawk molly moncler money mongolz monitored monroe monsters moon
moose moral morant more mosen moshpit moss motor mottled mouse mouthed mowalola mud mules multi multimer
multiple musashi music musical my nails nana nancy napoleon narcissist narcissus national nations navy neck
necklace necklaces nemesis nemu neon neptunes nerdy nesport net never new next niche night nike nimbus nine no
nokia north nostalgic not note notes number ny nylon ocean odyssey of off official old olive on one opener
opium or orange orb orbs order original orochi our out oversize oversized owens pack pain paint painted palm
panda panel paneled panels pant pants paramedic paris parka parody parquet part party passport patched patches
patchwork patriot pattern peace pearl pegasus pendant pentagram perfect perfection permit person personal
phoenix phone photography piece pierced pin pink plaid play playboi playstation pleated pocket pockets poem
polar polka polo polos pony ponytail pop pornstar porterville portrait pouch power prada pre prehysteric
prelude premium preorder presale preworks primavera print printed prison private prod project pseudo psychic
psycho public puffer pullover pulse puma punk puppy purple python quality queen quilted rabbit racer radar raf
rain rainbow ralph rammstein ramones rangers rapper rappers rare rascal rattle raver raw ready real realtree
rebel rebels rebirth red register regular relaxed release religion remake remember removable reshape resident
resist rest restock reverse reversible revival reworked reze rhinestone rhinestones rib richard riches rick
right ring rings riot ripoff ripped road robe rock rocky rohan role rolling romance root rory rose rottweiler
royal ruby rueful rules runners runway sabre safe sahur sailor saint sake sakura sale salem salomon samba
sandals satan satchel satin saturn saucony save say scab scarf school scott screw script season secret self
selvedge sequin series serpent set sets seven sex sexy shadow shawl shearling sherman sherpa shibuya shield
shin shiny shirt shirts shit shoe shoes shop short shorts sick sicking sickle silent silk silver simons singer
singing sir size skeleton ski skin skinny skirt skull skullpanda skulls sky skyline skylon slander sleeve
sleeveless sleeves slide slides slim slogan slut small smell smile smoked smoking snake sneaker sneakers snow
so soccer socks soldier soloist sonic sorry soul soviet space special speed spider spiderman spiderweb spiked
spiral spirit splash splatter sports spray spring stacked stain stained stand star stark starry stars states
statue sterling still stitch stitched stock stones storm straight street strike strings strip striped stripes
structure studded studio studios studs style styles subculture succubus sucks sue suede suit suits summer sun
sunglasses sunrise sup super superstar supreme surf swag sweater sweatpant sweatpants sweatshirt swim swirl
sword tag tags tale talk tank tanktop target tattoo teal team tear tech tee teen tequila terry the then
thermal thorn thorns thug tie ties tiger tights timberland time tink tips tire titanic titanium to tokyo too
top tops toque tornado total tote touch tour tower town toxic track trackpants tracksuit trail trainers travel
travis tree trench trendy tribal tribute triple trollface trompe trousers trucker true turban turquoise
turtleneck tweed two tyga tyler type ugg uggs ultra umbro under undercover underwear unfinished unique united
unity unordinary up updates upgraded ushanka ushankas vaccine vagabond vague valentine vampire van vans
varsity vein velvet venom version very vest vests vetements vezere vice victim video vintage virginia visual
vitality vivienne vlone voices vomero vuitton vulcan vultures waffle waist waisted wall wallet walter wanted
war warhol warning wash washed wassup wasted watanabe watch watches wave wavy waxed we weapons web weeb west
westwood what whatever whisker whiskers white who whoosis wide wig wild windbreaker windbreakers wing wings
winter wire witch witchy with without wizard wolf wolves women womens wool words work workpants world worlds
worldwide worn writing xavier yamamoto yarn yarns yasuhiro year yeezy yellow yes yohji yoke you young yourself
yoyo zebra zip zipped zipper zippers zoo zoom zoro
`
    .trim()
    .split(/\s+/),
)
