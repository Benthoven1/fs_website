# Mulvium

Landing site for Mulvium, the parent organization of four companies: Fiscal
Sponsorship (the nonprofit arm), MulviumSOS or M.SOS (the Mulvium Sponsorship
Operating System of the for-profit arm, which builds an institution and, with PR inside
every project, makes it known), Oak, and a fourth to
be announced.

## Publishing

Every page links its own stylesheets and scripts with a version tag
(`css/style.css?v=20270102e`). Browsers keep the site's files for ten
minutes, so without it a fresh page can arrive with a stylesheet saved from
the last version. When a release changes CSS or JS, bump the tag on every
page in one go (search the HTML and `js/` for `?v=`: the scenes import `js/warm-up.js` with it).

## Tax status

Mulvium is a nonprofit organization whose 501(c)(3) status is pending with
the IRS. The site says so with the waitlist (the hero's terms and hint, under
both email forms, the thank-you) and in the FAQ; it is not in the footers.
Where gifts are called tax-deductible ("How it works", the Fiscal Sponsorship
page), the sentence carries its condition, and the privacy policy and the
emails (`tools/waitlist-apps-script.gs`, `email/launch/`) state it too. When
the IRS decides, search the repository for `501(c)(3)`, update each mention
and redeploy the script.

## Structure

- `index.html` — landing page. A 3D clay-colored solar system on paper: the star is
  Mulvium and each planet is one of its companies. The statement and the mission
  sit beside the cosmos on wide screens and above and below it on narrow ones.
  Hover a planet for its name; click one to open its company's page (Oak's
  sphere reads "Work in Progress" and opens nothing). Click the star to enter
  the overhead orbit view and night sky, then scroll to the founder's letter.
  The hero: the headline ("Start something that matters.") and the one
  filled button, "Join the waitlist", with its terms beneath, left of the
  cosmos, and the mission to its right; on phones the headline sits under the
  wordmark and the button at the foot. The landing is one ordinary page: the
  cosmos is fixed, and the pitch lies one screen below it in the flow, so the
  browser's own scroll (wheel, trackpad, touch, keys) carries it up over the
  cosmos, which drifts up behind it at a little over half the pace (a CSS
  scroll-driven animation on the compositor, so it moves in step with the
  page; `js/main.js` drives it only where that is unsupported). Nothing
  snaps or eases; Escape and the arrow at the pitch's top scroll back up.
  Pinching (or ctrl/⌘ + wheel) zooms, within limits. The home page's address
  is the site's root (`mulvium.org/`): every link to it says `../../` or `/`,
  never `index.html`, and a visit to `/index.html` is shown as `/`. `/#orbit`, the nav's Dear Leader link, opens straight onto
  the orbit view; `#letter` onto the founder's letter; `#waitlist`, every
  footer's "Join the waitlist", onto the pitch. A quiet arrow under the hint
  scrolls to the pitch; one at its top scrolls back.
- The waitlist drawer (`#waitlist` in `index.html`; `css/waitlist.css`,
  `css/pitch.css`, `js/waitlist.js`, `js/pitch.js`; scrolled to by
  `js/main.js`, which also moves the site's footer into it for the 3D view and
  back under the letter for the orbit view) is the pitch. Phones get one
  column; from 960px the desktop has its own wider composition. It opens on
  the offer and its form: the headline's noun turns over (idea, festival,
  research, charity, initiative, passion, as on the fiscal sponsorship page)
  in a box as wide as the widest word, so no line ever reflows. Then short
  slides, each arriving as it scrolls into view: the problem (rows of
  institutions drifting past in one italic ink, a short clay rule between
  them), everything between an idea and reality (a
  slice of the M.SOS word globe, drawn from `js/fsos-cloud.js` and turning
  slowly), the answer (you, patrons and Mulvium), how it works, $0 upfront, and the vision under a night sky ("Beautify
  the world around you through a new kind of institution."); then
  questions founders ask (an accordion of thirteen, one open at a time, which
  also says what a founder receives), and the close with the second form.
  "Why build an institution?" and three lines from the founder's letter float
  beside it as thought bubbles, alternately right and left (on wide screens
  those by the two forms and the questions sit in the margin beside them),
  each linking to the letter in its own words.
  `?for=festival|science|community|arts|education|film` fixes the headline's
  noun; `?v=b` shows the letter's line instead. Each email is checked: the
  page offers a fix for a mistyped domain (`suggest` in the config), and the
  back end refuses domains that take no mail and throwaway inboxes. The back
  end can also confirm each email with a six-digit code, entered in the
  form's place (`CODE` in the Apps Script, off for now; the page follows it).
  Then a card of five questions follows (what excites them, when they want
  to begin, the project's field and form, how they heard of Mulvium, and
  their name, which is optional), with Previous and Continue to change an
  answer before Submit; Continue waits for an answer. Then a thank you.
  Meanwhile the other signup box offers a way back to the code or the
  questions, and says "You're on the list." once they are done.
  `js/waitlist-config.js` holds every outside service (the form endpoint,
  Umami analytics) and the typo check's switch; with no endpoint, a signup
  still opens the questions, but nothing is kept and no email is sent.
  `tools/waitlist-apps-script.gs` is the free endpoint: a Google Sheet that
  checks each email (and confirms it, with `CODE` on), records every answer,
  sends each new person one welcome email, by name if they gave it (or after
  twenty minutes if they leave the questions early), and tells
  hello@mulvium.org about them.
- `css/style.css` — the stylesheet every page shares; `css/fiscal.css`, `css/oak.css`,
  `css/values.css` and `css/about.css` hold rules only one page needs, and only that page
  loads them.
- Type: three faces from Google Fonts. Newsreader for headings and prose (display
  headings at 400 to 500); Instrument Sans for the interface (navigation, footers,
  buttons, forms, the M.SOS demonstrations); Major Mono Display for small labels, always
  set lowercase. The MULVIUM wordmark (the hero's, the navbar's and the home footer's) stays in Lora, as in
  the press kit and the film, and the M.SOS word globe keeps Lora and IBM Plex Sans,
  since its words are packed by the shape of those letters.
- The main menu: Dear Leader, Offerings (Fiscal Sponsorship and MulviumSOS), About Us,
  and "Join the waitlist", which opens the waitlist drawer on the home page. `font-size-adjust` on `html` scales every face to one x-height,
  so sizes set in px keep the layout's measure.
- `css/editorial.css` and `js/fiscal.js` — the type and motion the Fiscal Sponsorship,
  MulviumSOS, Oak and Values pages share: headings whose words rise, reveals, definitions
  with highlighter strokes, steps as cards, numbered lists, and the closing links.
- `js/main.js` — Three.js module for the landing page: the cosmos and its framing
  per layout, the hero, the 2D night transition, and interactions.
- `js/fsos.js` — the MulviumSOS page (`pages/offerings/msos.html`; MulviumSOS was called
  FSOS, and its files and CSS classes keep the `fsos` prefix): the green planet dissolves
  into a sphere made only of words (the agents that build the institution and those of its PR, and the work they
  handle) as a porcelain figure grows beneath it; the
  sphere is its head. The page's text then scrolls up over the scene, as on the Oak page.
- `js/msos.js` — the MulviumSOS page, told as a pitch (the problem, the market with its
  sources, the solution, what it does, why it is hard to copy). Its two animations are
  M.SOS's own, brought from its web app (Benthoven1/MulviumSOS) with its colours: the
  workspace canvas, where work flows from the blueprint to the agents and on to review,
  and an agent at work, its steps and draft arriving behind a caret until a person
  approves; and a project's PR board (views, share of voice, message penetration),
  with example figures. Then the market's figures count up, and the operating-system
  figure lights each layer's counterpart.
- `js/fsos-words.js` — the MulviumSOS vocabulary: each agent, its focus and its eight words,
  and the faces the word sphere draws them in.
- `js/fsos-cloud.js` — generated: where each word sits on the sphere, packed by the shape of
  its letters so the words fit together like puzzle pieces. After changing the vocabulary,
  open `tools/pack-fsos-cloud.html` over HTTP and save its output over this file.
- `js/bowl.js` — the Fiscal Sponsorship page's opening: the blue planet's upper half
  lifts away, revealing a bowl, and four project spheres settle into it, each painted
  with one of the loading screen's four pictures.
- `js/fiscal.js` — the Fiscal Sponsorship page's text motion: rising headings, a turning
  word, reveals, the steps' timeline, and the plain-terms rows that open.
- Oak is unlisted while it is a work in progress: no menu, footer or sphere
  leads to `pages/offerings/oak.html`, it is out of the sitemap and marked
  noindex, and it opens only from its URL.
- `js/oak.js` — the Oak page: the planet becomes an acorn among leaves, and
  scrolling pulls back to the whole oak on its esplanade. The tree's shaders,
  buffers and textures are readied while the acorn forms, before scrolling is
  allowed, so the pull-back never stalls. The copy is one story, from the Oak
  deck: an evening's conversation whose specifics are first plain, then all
  highlighted, then all redacted, why it should be kept, the deck's features
  with the app's own screens (the tree, an acorn, the chickadee's article, the
  forest), the market as the deck shows it (`images/oak/market.webp`), and
  privacy and consent, with a consent code that turns over.
- `js/oak-screens.js` — Oak's screens rebuilt in HTML and SVG from the app's
  stills, not pictures of them: it draws their seeded trees (trunk, forking
  limbs, leaf clumps, acorns that grow in); the phones are styled in `css/oak.css`.
- `pages/offerings/` — Fiscal Sponsorship (what a fiscal sponsor is, how it works, and
  four hypothetical projects, each set beside one of Mulvium's four beautiful things:
  the aesthetic > the grotesque, the sublime > the spectacle, role models >
  parasocial icons, myth & epic > conspiracy), MulviumSOS (building the institution and its PR, on one
  operating system, and how people approve each step; `css/msos.css`), and Oak (unlisted).
  `fsos.html` forwards old links to `msos.html`. Each of the four projects is shown with one
  of the loading screen's pictures (`Musical.webp`, `Batad.webp`, `Luxor.webp`,
  `Pictorial.webp`), the same files the loading screen uses: replace a file and both follow.
- `pages/about/` — People, Careers, Contact Us (the email address alone, over
  the mesh of `js/contact-mesh.js`), On the Name, and Values, drawn from the
  founder's vision deck: beauty (in anything, not only art) is vanishing, the four
  values as inequalities, and the patron, maker and citizen as three spheres
  (`css/values.css`, `js/values.js`, pictures in `images/values/`).
- `privacy/` — the privacy policy the waitlist links to.
- `brand/` — the press kit (`mulvium.org/brand/`): the launch film, and the
  central sphere and the hero as images for profile icons, posts and banners,
  all rendered from the site itself, previewed from `brand/thumbs/`;
  `brand/README.md` lists each size and how to make them again. The film
  comes wide and tall (for phones); its source is `brand/film/`: a page that
  draws any frame of either on demand (and plays it, with its score, in a
  browser), the cue sheet, the score's generator and the renderer.
- Every "Join the waitlist" on the site (`js/waitlist-state.js`) follows the
  visit's place in it, from waitlist.js's record in sessionStorage: once an
  email is given it reads "Continue the questionnaire" and leads to the
  questionnaire; once the questions are done, "You're on the list".
- Every page opens the same way, after the press kit: a flat bar with the
  wordmark (`brand/mulvium-wordmark-ink.svg`, in the colour of its text) on
  the left and plain links on the right (`css/frame.css`; the navbar with menus
  is in `css/style.css`). On the home page the same navbar stands over the cosmos
  from the start; its wordmark appears once the hero has scrolled away
  (`body.past-hero`), or in the orbit view. Bars over a 3D canvas stay a hair short of opaque
  (`--paper-bar`): a fully opaque one can cut the canvas short.
- Every page but the home page closes with the press kit's foot
  (`css/frame.css`): the line drawing of the cosmos (`brand/cosmos-lines.svg`;
  left out on About Us), a row of links, a closing line, the email address
  and the waitlist.
- The home page's footer (`css/home-footer.css`, `js/footer.js`): a closing
  line and the waitlist, the site's links in three columns, then MULVIUM
  across the page. As it comes into view its letters run through the film's
  many faces and settle on their own, as at the end of the launch film;
  pointing at a letter turns it over again. The faces are fetched only as the
  footer nears, cut down to the letters of MULVIUM. Under it, the copyright,
  privacy policy and email address.
- `images/` — stills of each company's animation, shown in the Offerings menu.
  `offer-fiscal.webp` is the Fiscal Sponsorship page's bowl, rendered at 960 × 720 from
  the page itself, so it shows the four current pictures; render it again when one changes.

## Images and speed

The loading screen (`js/ls.js`) is a real one. It starts with the page's first
paint and stays until the page is ready: the photographs open as each arrives
and hold, and the window opens only once the typefaces are in and, on a page
with a 3D scene (`data-scene`), the scene has reported itself ready. A fine
line shows progress if that takes over two seconds. `js/warm-up.js` gets a
scene ready behind it: shaders compiled, everything drawn once, then frames
timed; a device that can't keep pace gets a slightly less sharp picture, chosen
there rather than in view. A new scene must call `warmUp()`. If a scene fails
to load, or takes over 20 seconds, the page opens without it. The import map
stands before the `modulepreload` links, which need it.

Pictures are WebP, sized no wider than they are ever shown (1920 px for the
loading screen's). To swap one, export a WebP at that size under the same name;
pages preload the four loading pictures, lazy-load anything below the fold, load
only the font weights they draw with, and use the minified Three.js build.

## Running locally

ES modules and an import map are used, so open over HTTP rather than `file://`:

```
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Source material

Fiscal Sponsorship and MulviumSOS content is adapted from the FiscalSponsor design
documents (`docs/` in the FiscalSponsor repository, where MulviumSOS is still called
FSOS); Oak content from the Oak repository.
