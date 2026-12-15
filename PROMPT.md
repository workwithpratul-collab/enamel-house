# Enamel House: build brief for Claude Code

Build the complete demo described here. Work through every phase in order without stopping for approval. Give one short summary at the end.

To save usage, do not take screenshots. Pratul checks the visuals himself. Do run the build, fix every error and check the console code paths.

## 1. What this is

Enamel House is a fictional premium dental clinic with 4 chairs. The site is a pitch demo for real clinic owners in India. It must make an owner think: "I want this in my clinic."

The idea is "one tooth, start to finish". A patient taps the tooth that hurts. That same tooth then travels through booking, the dentist's plan, treatment, follow-up and the owner's screen.

There are five pages:
1. `index.html`: the clinic homepage.
2. `implants.html`
3. `teeth-alignment.html`
4. `root-canal.html`
5. `how-it-works.html`: a guided split-screen story for the clinic owner.

Navigation on patient pages: logo, Treatments, Prices, Visit, Book. Prices and Visit are homepage sections. Booking opens on top of any page and keeps the visitor's place.

There is no backend, login or database. Everything runs in the page. All patients, doctors, times and prices are invented.

## 2. Stack and files

- Vite, plain HTML, CSS and JavaScript modules. No React, no Tailwind.
- `three`, `gsap` with ScrollTrigger, and `lenis`. Nothing else unless it is essential.
- Set Vite `base: './'` so the build works on GitHub Pages and Cloudflare Pages.
- `public/models/mouth.glb`: 28 teeth and both gums. Node names are `t11` to `t47` (standard tooth numbers), `gum_upper`, `gum_lower`.
- `public/models/tooth36.glb`: one complete molar with its roots. Node name `tooth36`.
- Both models need `MeshoptDecoder`.
- `reference/mouth-reference.js` is working, tested code for the mouth: materials, lighting, jaw hinge, tapping, dragging, the tooth list. Reuse it. Do not redesign it.
- `reference/treatments-reference.js` is working, tested code for straightening teeth and placing an implant, controlled by one slider. Reuse its positions, materials, camera angles and captions.
- `reference/page-reference.html` shows the approved first screen.
- Put all changeable values in `src/config.js`: clinic name, WhatsApp number, phone number, sample prices, opening times. Leave the numbers empty and list them in the final summary.

Use the installed skills where they fit: GSAP skills for the timeline, the landing page skill for structure, and Impeccable and Taste Skill for the final review. If a skill suggests something that conflicts with this brief, this brief wins.

## 3. Look

Colours have jobs. Do not add others.

| Name | Hex | Job |
|---|---|---|
| Gum | `#FFD6DC` | Patient side background |
| Rose | `#CB7087` | Larger patient side shapes, never small text |
| Wine | `#4A1528` | Patient side text and buttons |
| Enamel | `#FBFAF7` | Teeth and phone screens |
| Dye | `#C4006A` | The active tooth and what belongs to it. Nothing else |
| Steel | `#D4D6D9` | Clinic side background |
| Ink | `#1D1B22` | Clinic side text and buttons |
| Healed | `#1F7A6C` | Completed treatment only, always with a word beside it |

The dye colour comes from the pink dye dentists use to reveal plaque. Steel comes from the grey card used when matching tooth shades. Patient side is always gum and wine. Clinic side is always steel and ink. This is how a viewer knows whose screen they are looking at.

- Dye text on gum must be 24px or larger. For smaller text use wine.
- Enamel may be used as a section background on the patient side to let the eye rest.
- Type: Anek Latin from Google Fonts, weights 400, 500 and 600. One family only.
- Headlines are large, tight and in sentence case.
- Corners are 6px on controls. Phone frames may be rounder.

Avoid: cream backgrounds, gold, gradients, glass effects, drop shadows on every card, rows of identical rounded cards, small uppercase labels above headings, 01/02/03 numbering, one coloured word inside a headline, arrows on button labels, emoji, stock photos, floating chat bubbles, pop-ups, and a fade-up on every section.

## 4. Clinic website, `index.html`

1. **First screen.** Headline: "Tap the tooth that hurts." The live 3D mouth. The chosen tooth's name. A normal list as a second way to choose. Main button: "See free times". Second link: "I'm not sure which tooth". Short opening, under 2 seconds: the mouth opens and tooth 36 turns dye. The visitor can tap at any moment.
2. **Booking.** It grows out of the chosen tooth, on the same page. One question per screen:
   - What does it feel like? Sharp, dull, sensitive to hot or cold, broken, something else.
   - How long has it been there? Today, a few days, weeks, not sure.
   - Is there facial swelling, fever, or trouble swallowing or breathing? If yes, stop the booking and show: "Please call us now." with the phone button, and say that trouble breathing or swallowing needs emergency care: call 112.
   - Choose a time from sample slots.
   - Name and phone, with the chosen tooth and answers visible above.
   - Finish with "Send on WhatsApp". It opens `https://wa.me/<number>?text=` with a neat message containing the tooth, answers and time. If the number is empty, show the message on the page with a note that the number has to be added in config.
   - Back always keeps the answers. Show progress. Nothing is stored or sent anywhere else.
   - The site never names a disease, suggests a diagnosis or recommends medicine.
3. **Trust facts**, directly under the first screen so they are partly visible before scrolling on a laptop. Four worries, each with an answer that can be checked:
   - Who will treat me? Space for the dentist's photo, name, degree and council registration number. Use marked placeholders, not an invented registration number.
   - Is it clean? Space for a short film of an instrument tray being sterilised, sealed and opened.
   - What will it cost? Price ranges here, and a written plan before treatment.
   - Will it hurt? A plain answer with no promise of "painless".
4. **What patients say.** Design this space with care: large words, first name, treatment and month. In the demo it holds clearly marked placeholders such as "A patient's own words go here". Never write invented quotes. `showTestimonials` in config hides it completely with no gap left behind. Add a code comment: India's National Dental Commission issued an advisory on 14 October 2026 that flags publishing patient testimonials and before and after photos, so the clinic must decide before real ones are added.
5. **Straighten it. Replace it. Save it.** Alignment, implant and root canal on one stage, switched by three buttons and moved by one slider. Each links to its page.
6. **Know the price first.** Six treatments with sample price ranges and number of visits. Choosing one highlights where it applies on the 2D mouth. Mark them as sample prices.
7. **The people and the rooms.** Dentists, 4 chairs, opening times, directions placeholder, call and WhatsApp buttons.
8. **Questions people are shy to ask.** Pain, cost, number of visits, children, missed appointments.
9. **Which tooth is it?** The mouth returns, ready to book.
10. **Footer.** "Enamel House is a concept clinic, not a real business." Link to `how-it-works.html`. Model credit, required by the licence: "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International", linked to https://creativecommons.org/licenses/by/4.0/ with the words "simplified for the web, with an implant and crowding added".

### Treatment pages

Each page has the same order: the interactive scene, stages and visits, who it suits, sample price range, common questions, then Book with that treatment already chosen.

- **Implants:** the visitor places it. Gap, post, healing, connector, new tooth. The gum turns see-through while the post goes in. Say that healing takes the longest and that the dentist confirms the timing.
- **Teeth alignment:** the slider moves crowded teeth into line, one after another, and works in both directions. Explain braces and clear aligners side by side. Mention the retainer.
- **Root canal:** use `tooth36.glb`. Open, clean, fill, crown, with one clear visual change each. Calm, with no blood.

Under every scene write: "An illustration, not a prediction of your result." Make no promises about time, pain or success, and ask a dentist to check all medical text before a real clinic uses it.

On phones, show a slim bottom bar with "Book" and "WhatsApp" after the first screen.

Never include before and after photos, invented testimonials, star ratings, awards, "best dentist" claims or invented statistics.

## 5. Owner story, `how-it-works.html`

Open with: "Follow one tooth through your clinic." One sentence below it, then the story.

The screen splits in two. Left: Riya's phone on gum. Right: the clinic's screen on steel. On a phone, stack them: Riya's phone on top, the clinic below, both visible in one view.

Six scenes. The visitor taps the highlighted control in each scene and the other side reacts. Next and Back buttons and the arrow keys also work. Tooth 36 in dye is visible on both sides in every scene.

| Scene | Riya's phone | Clinic's screen | Line for the owner |
|---|---|---|---|
| 1. 10:40 pm | She taps tooth 36 and books | The booking lands with tooth 36 marked | You get bookings while you're closed. |
| 2. 10:41 pm | WhatsApp confirmation arrives | Chair 2 is reserved for 11:00 | Fewer calls for your front desk. |
| 3. Next day | She opens her tooth, the steps and the price | The dentist adds the plan to the tooth | Patients understand what they're paying for. |
| 4. That evening | She accepts the plan | The plan moves from waiting to accepted, and the ₹ amount rolls up | You see which plans are accepted. |
| 5. Two weeks later | She missed sitting 2 | Riya appears under "Unfinished treatment" | Nobody gets forgotten. |
| 6. A week later | A WhatsApp nudge arrives and she rebooks, then finishes | Tooth 36 turns healed, treatment complete | You recover work you would have lost. |

The connection is the memorable moment. When a tap on one side changes the other, the dye tooth visibly crosses the dividing line between them. Spend the animation budget here.

WhatsApp chats here are simulated. Draw a generic chat, without the WhatsApp logo.

After the story:
- **Your morning, in one screen.** An interactive owner view: 4 chairs across the day, and a list of six invented patients with unfinished treatment, the tooth, the ₹ amount and a "Prepare message" button that shows an editable message. The total must equal the sum of the listed amounts, calculated in code.
- **What is real today.** Plain text: this is a concept with made-up patients. A live version adds a secure database, staff logins, private patient links, patient consent, and WhatsApp sending through an approved provider.
- **Closing.** "Want this for your clinic?" with one WhatsApp button that uses the number from config.

## 6. Speed rules

- The first screen's text, colours and controls appear without waiting for the 3D. Reserve its space so nothing jumps.
- On patient pages, import Three.js and the model after first paint. Elsewhere load them only when that section is near.
- Use one shared WebGL canvas per page and move it between sections. Never run two. Draw only when something changes, stop when off screen or when the tab is hidden, and cap pixel ratio at 2.
- If WebGL fails, or the mouth runs below 30 frames a second during its opening, switch to a tappable 2D SVG mouth with the same 28 teeth. Build this version properly. `?view=2d` must force it for testing.
- In the owner story, use the 2D mouth on both sides. Do not run two 3D scenes.
- Total first load under 2 MB, including fonts and the model.
- No scroll hijacking. Lenis only on desktop with a mouse. Vertical swipes over the 3D mouth must still scroll the page.

## 7. Quality rules

- Design for a 360px phone first, then tablet, then desktop. No sideways scrolling at any width.
- Every tooth can be chosen by keyboard or from the list. Visible focus. Touch targets of at least 44px. Announce the chosen tooth to screen readers.
- Respect reduced motion: no pinned scenes or camera moves. The content stays complete.
- Text contrast of at least 4.5 to 1.
- Plain English a patient understands. Buttons say what happens.
- Add titles, descriptions and a favicon. Add `noindex` to all pages because this is a fictional clinic. No medical business structured data.

## 8. Order of work

1. Project, config, colours, type and shared styles.
2. 2D mouth, then the 3D mouth with the fallback.
3. First screen and the full booking flow with the WhatsApp message.
4. Remaining homepage sections, then the three treatment pages.
5. Owner story, all six scenes, then the owner view.
6. Phone layouts, reduced motion, keyboard use.
7. Review with Impeccable and Taste Skill against section 3. Remove anything that looks like a template.
8. Run the production build, report the first load size, and fix anything over the limit.

Do not push to GitHub or deploy. Finish with: what was built, what was not finished, the first load size, values Pratul must fill in, and exactly what he should check on his phone.
