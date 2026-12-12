/**
 * Every piece of website wording the shop can change. `def` is shown on the website until the shop writes its own.
 * The website and the editor screen both read this one list, so a new text only needs adding here.
 * Lists are written one item per line.
 */
export interface Field { key: string; label: string; def: string; multiline?: boolean; hint?: string }
export interface Group { id: string; title: string; note?: string; fields: Field[] }

const why = [
  ['Quality you can rely on', 'We stock parts we are confident to stand behind.'],
  ['A wide range', 'Browse the full catalogue by category, brand or part number.'],
  ['Easy enquiry', 'Ask for price and availability in a minute, no sign-up.'],
  ['Friendly support', 'Real people answer your calls and messages.'],
  ['Help finding the right part', 'Not sure of the part number? Send the machine model or a photo.'],
  ['Talk on WhatsApp', 'Share photos and get answers on the app you already use.'],
]

export const GROUPS: Group[] = [
  {
    id: 'menu', title: 'Menu',
    fields: [
      { key: 'nav.home', label: 'Home', def: 'Home' },
      { key: 'nav.products', label: 'Products', def: 'Products' },
      { key: 'nav.hose', label: 'Hose crimping', def: 'Hose Crimping' },
      { key: 'nav.what', label: 'What we do', def: 'What we do' },
      { key: 'nav.about', label: 'About us', def: 'About us' },
      { key: 'nav.docs', label: 'Documents', def: 'Documents' },
      { key: 'nav.contact', label: 'Contact', def: 'Contact' },
      { key: 'nav.quote', label: 'Quote button', def: 'Get a Quote' },
    ],
  },
  {
    id: 'home', title: 'Home page',
    fields: [
      { key: 'home.eyebrow', label: 'Small line above the heading', def: 'Quality  •  Reliable  •  Always near you' },
      { key: 'home.title', label: 'Main heading', def: 'Powering your machines with quality' },
      { key: 'home.accent', label: 'Main heading, highlighted words', def: 'spare parts' },
      { key: 'home.subtitle', label: 'Text under the heading', multiline: true,
        def: 'Send us a part number, machine model or a photo of the part and we will confirm the price and availability.' },
      { key: 'home.btn1', label: 'First button', def: 'Browse Products' },
      { key: 'home.btn2', label: 'Second button', def: 'Contact Us' },
      { key: 'home.t1', label: 'Trust box 1, title', def: 'Quality products' }, { key: 'home.d1', label: 'Trust box 1, text', def: 'Parts we stand behind' },
      { key: 'home.t2', label: 'Trust box 2, title', def: 'Wide range' }, { key: 'home.d2', label: 'Trust box 2, text', def: 'Search by part number' },
      { key: 'home.t3', label: 'Trust box 3, title', def: 'Fast support' }, { key: 'home.d3', label: 'Trust box 3, text', def: 'Call, WhatsApp or enquire' },
      { key: 'home.t4', label: 'Trust box 4, title', def: 'Local presence' }, { key: 'home.d4', label: 'Trust box 4, text', def: 'Visit our shop' },
      { key: 'home.what.title', label: '"What we do" section title', def: 'What we do' },
      { key: 'home.products.title', label: 'Products section title', def: 'Our products' },
      { key: 'home.latest.title', label: 'Latest parts section title', def: 'Parts in our shop' },
      { key: 'home.why.title', label: '"Why choose us" section title', def: 'Why customers choose us' },
      ...why.flatMap(([t, d], i) => [
        { key: `home.why${i + 1}t`, label: `Reason ${i + 1}, title`, def: t },
        { key: `home.why${i + 1}d`, label: `Reason ${i + 1}, text`, def: d, multiline: true },
      ]),
      { key: 'home.cta.title', label: 'Yellow band, title', def: 'Looking for a specific part?' },
      { key: 'home.cta.text', label: 'Yellow band, text', def: 'Tell us what you need and we will get back to you.' },
    ],
  },
  {
    id: 'what', title: 'What we do page',
    fields: [
      { key: 'what.banner', label: 'Page heading', def: 'What we do' },
      { key: 'what.sub', label: 'Line under the heading', def: 'Quality spare parts, and help finding the right one.' },
      { key: 'what.s1t', label: 'Service 1, title', def: 'Spare parts supply' },
      { key: 'what.s1d', label: 'Service 1, text', multiline: true, def: 'Quality spare parts for your machines, from one shop. Browse the catalogue by category, brand or part number.' },
      { key: 'what.s2t', label: 'Service 2, title', def: 'Part identification support' },
      { key: 'what.s2d', label: 'Service 2, text', multiline: true, def: 'Not sure of the part number? Send the machine model or a photo of the old part and we will help you find the right one.' },
      { key: 'what.s3t', label: 'Service 3, title', def: 'Enquiries and quotes' },
      { key: 'what.s3d', label: 'Service 3, text', multiline: true, def: 'Ask for the price and availability of any part. No sign-up needed. We reply by phone or WhatsApp.' },
      { key: 'what.supply.title', label: '"What we supply" title', def: 'What we supply' },
      { key: 'what.how.title', label: '"How it works" title', def: 'How it works' },
      { key: 'what.h1t', label: 'Step 1, title', def: 'Tell us what you need' },
      { key: 'what.h1d', label: 'Step 1, text', def: 'Send a part number, the machine model, or a photo of the part.' },
      { key: 'what.h2t', label: 'Step 2, title', def: 'We confirm' },
      { key: 'what.h2d', label: 'Step 2, text', def: 'We check the part and reply with the price and availability.' },
      { key: 'what.h3t', label: 'Step 3, title', def: 'Collect it' },
      { key: 'what.h3d', label: 'Step 3, text', def: 'Pick the part up from our shop, or ask us how to get it to you.' },
    ],
  },
  {
    id: 'about', title: 'About us page',
    note: 'The "Who we are", "How we serve you" and "Our commitment" paragraphs are edited in Settings, Website.',
    fields: [
      { key: 'about.banner', label: 'Page heading (leave empty for "About" + shop name)', def: '' },
      { key: 'about.who', label: '"Who we are" title', def: 'Who we are' },
      { key: 'about.serve', label: '"How we serve you" title', def: 'How we serve you' },
      { key: 'about.commit', label: '"Our commitment" title', def: 'Our commitment' },
      { key: 'about.visit', label: 'Visit card title', def: 'Visit our shop' },
    ],
  },
  {
    id: 'docs', title: 'Documents page',
    fields: [
      { key: 'docs.banner', label: 'Page heading', def: 'Documents & certifications' },
      { key: 'docs.sub', label: 'Line under the heading', def: 'Catalogues and documents we have chosen to share.' },
      { key: 'docs.empty', label: 'Text when there are no documents', def: 'Contact us if you need a specific document or catalogue.' },
    ],
  },
  {
    id: 'contact', title: 'Contact page',
    fields: [
      { key: 'contact.banner', label: 'Page heading', def: 'Contact us' },
      { key: 'contact.sub', label: 'Line under the heading', multiline: true, def: 'Send a part number, machine model or a photo of the part. We will reply with price and availability.' },
      { key: 'contact.form', label: 'Form title', def: 'Send an enquiry' },
      { key: 'contact.thanks', label: 'Message after sending', def: 'Thank you! We have received your enquiry and will contact you soon.' },
    ],
  },
  {
    id: 'hose', title: 'Hose crimping page',
    note: 'Write only facts that are true for your shop. A list is one item per line. A section with an empty list is hidden.',
    fields: [
      { key: 'hose.banner', label: 'Page heading', def: 'Hydraulic Hose Crimping Services' },
      { key: 'hose.sub', label: 'Line under the heading', multiline: true, def: 'Custom hose assemblies made to your required size and fittings, with quick turnaround.' },
      { key: 'hose.cta1', label: 'First button', def: 'Request a Quote' },
      { key: 'hose.cta2', label: 'WhatsApp button', def: 'Send Hose Photo on WhatsApp' },
      { key: 'hose.intro', label: 'Introduction paragraph (optional)', multiline: true, def: '' },
      { key: 'hose.specs.title', label: 'Specifications title', def: 'Technical specifications' },
      { key: 'hose.specs', label: 'Specifications (one per line, "Name: value")', multiline: true, def: '',
        hint: 'Example:\nCrimping range: 1/4 inch to 2 inch\nCrimping force: up to 350 tons' },
      { key: 'hose.types.title', label: 'Hose types title', def: 'Hose types we handle' },
      { key: 'hose.types', label: 'Hose types (one per line)', multiline: true, def: '',
        hint: 'Example:\n1-wire and 2-wire braid\n4-spiral and 6-spiral\nThermoplastic' },
      { key: 'hose.fittings.title', label: 'Fittings title', def: 'Fitting standards' },
      { key: 'hose.fittings', label: 'Fitting standards (one per line)', multiline: true, def: '',
        hint: 'Example:\nBSP\nJIC\nORFS\nNPT\nMetric' },
      { key: 'hose.industries.title', label: 'Industries title', def: 'Industries we serve' },
      { key: 'hose.industries', label: 'Industries (one per line)', multiline: true,
        def: 'Construction\nEarthmoving\nAgriculture\nManufacturing\nMining\nMarine' },
      { key: 'hose.why.title', label: 'Why choose us title', def: 'Why choose us' },
      { key: 'hose.why', label: 'Why choose us (one per line)', multiline: true, def: '',
        hint: 'Only what you really do, for example:\nPressure testing of finished assemblies\nWhile-you-wait service' },
      { key: 'hose.steps.title', label: 'How to order title', def: 'How to order' },
      { key: 'hose.steps', label: 'How to order (one step per line)', multiline: true,
        def: 'Bring the old hose, or send a photo of the hose and its fittings\nWe confirm the hose type, size and price\nYour hose assembly is made to the length you need' },
      { key: 'hose.gallery.title', label: 'Photo gallery title', def: 'Photo gallery' },
      { key: 'hose.cta.title', label: 'Bottom band, title', def: 'Hose burst? Need a new assembly?' },
      { key: 'hose.cta.text', label: 'Bottom band, text', def: 'Send us a photo of the hose and fittings and we will get back to you.' },
    ],
  },
]

export const DEFAULTS: Record<string, string> = Object.fromEntries(GROUPS.flatMap((g) => g.fields.map((f) => [f.key, f.def])))
