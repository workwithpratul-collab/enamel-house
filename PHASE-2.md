# Enamel House: fixes, final look and Phase 2

Read this whole file, then PROMPT.md and DESIGN-RULES.md. Where they differ, this file wins.

Do parts A, B and C in order without stopping for approval. Commit after each part. Do not start Phase 3, push or deploy.

## Before you start

Check that these exist. If any is missing, stop and say which one.

- public/models/mouth.glb and public/models/tooth36.glb
- reference/treatments-reference.js
- reference/look/index.html, main.js, look.css and mouth3d.js

public/images/room.jpg and public/images/tray.jpg are optional. If one is missing, use the version without a photo described below. Never show an empty grey box or a broken image.

## What went wrong in Phase 1

The 3D files were missing, so only the 2D mouth was built. The page also came out flat and empty, because the old rules banned all depth. The visitor saw a form beside a drawing. It must feel like a lit studio with one extraordinary object in it.

## Part A. Fix Phase 1 and apply the final look

reference/look holds the finished, tested first screen. It is the visual standard for the whole site.

1. Compare those four files with the current ones. Apply them: index.html at the root, and main.js, look.css and mouth3d.js in src. If a current file has a useful fix that the reference lacks, keep it.
2. Merge look.css into style.css cleanly and remove rules it replaces. The result must look the same.
3. Check everything from Phase 1 still works:
   - tapping, dragging, hovering, the list and "I'm not sure which tooth"
   - the name tag and its line follow the tooth on both jaws, while turning and after resizing
   - the 2D mouth with ?view=2d, when WebGL fails and when the opening is slow
   - swiping up and down over the mouth scrolls the page on a phone
   - the full booking, Back, and the safety question that stops the booking
   - the booking screen still shows the chosen tooth's name
4. Give the booking screen the same quality: the studio backdrop stays visible beside it, answers are large and calm, and the chosen answer is obvious.
5. On laptops the headline may tuck slightly behind the gum, but every word must stay easy to read between 900 and 1920 pixels wide.

Add to DESIGN-RULES.md:

- Depth is allowed when it comes from light: the studio backdrop, real 3D shadows, and one object overlapping another.
- Still banned: decorative gradients, glass, glow, neon, shadows on cards, and rows of identical cards.
- Every section needs one strong visual idea. A heading, a paragraph and some boxes is not a design.

## Part B. The homepage

Keep the first screen. Build these sections below it. Each has its own composition. No two neighbouring sections may share a layout.

1. **Trust facts.** Enamel background. Not four cards. One large question at a time fills the left: Who will treat me? Is it clean? What will it cost? Will it hurt? The answer sits on the right. On laptops the questions are one tall list and the active one is large. On phones they are simple open and close rows. Use tray.jpg beside "Is it clean?" when it exists. Dentist name, degree and registration number are clearly marked placeholders. Never promise "painless".

2. **What patients say.** One very large line of type across the page: "A patient's own words go here." Below it, first name, treatment and month as placeholders, plus the label "Sample layout". Never invent a quote. showTestimonials in config.js hides the section with no gap. Add a code comment that India's National Dental Commission issued an advisory on 14 October 2026 flagging patient testimonials and before and after photos, so the clinic must decide before using real ones.

3. **Straighten it. Replace it. Save it.** The signature moment of the homepage. Wine background, full width, at least the height of the screen, with its own studio light. One large 3D stage, three buttons and one slider.
   - Alignment and Implant: use the positions, stages, camera and captions in reference/treatments-reference.js. Use the materials, lights and shadows from mouth3d.js so both scenes look like the same world.
   - Root canal: use tooth36.glb, standing alone and large. Four stages: open, clean, fill, crown. Show the inside with a clean cut through the tooth, simple coloured canals and no blood.
   - Dragging the slider moves the treatment forwards and backwards. The stage name changes in large type.
   - Each treatment links to its page.

4. **Know the price first.** Gum background. A clear list of six treatments in large type with visits and a sample range in ₹. Choosing one opens its details in place and lights up where it applies on a small 2D mouth. Label the section "Sample prices". Put prices in config.js.

5. **The clinic.** With room.jpg: a full-width picture, with opening times and directions on an enamel panel that overlaps its edge, and a small "Illustration" label. Without it: a simple floor plan of four chairs drawn in SVG, large and confident. Add call and WhatsApp buttons from config.js.

6. **Questions people are shy to ask.** Two columns on laptops: a large heading that stays in place and the questions that scroll. Pain, cost, number of visits, children, missed appointments. Short, honest answers.

7. **Closing.** The studio returns. The same mouth moves here from the first screen. "Which tooth is it?" and the Book button. If the visitor chose a tooth earlier, it is still chosen.

8. **Footer.** Wine background with the Enamel House mark very large. Contact, page links, the concept note and the model credit.

## Part C. Navigation and treatment pages

**Navigation.** Laptop: Treatments, Prices, Visit and a Book button. Phone: the mark, Book, and a menu button that opens a full-screen wine menu with large light links. Follow the navigation rules in DESIGN-RULES.md. On phones, a slim bar with Book and WhatsApp appears after the first screen.

**Pages:** implants.html, teeth-alignment.html and root-canal.html. Add them to the Vite build.

- The first screen is that treatment's 3D scene with its slider, as strong as the homepage's first screen, not a smaller copy of it.
- Then: stages and visits as a horizontal line on laptops and a vertical line on phones, who it suits, sample price, common questions, and Book.
- Alignment also compares braces and clear aligners in plain words and mentions the retainer.
- Implants say that healing takes the longest and that the dentist confirms the timing.
- Under each scene: "An illustration, not a prediction of your result."
- Book opens the same booking on top of the page with the treatment already chosen. Show the treatment instead of a tooth in the summary and the WhatsApp message. Add tests for this.
- Mark medical text in a code comment as "to be checked by the clinic's dentist".

Do not add a link to the owner story yet.

## Skills

- landing-page-design: section order and calls to action in part B.
- GSAP skills with ScrollTrigger: only to move the mouth to the closing section and to pin the treatment stage on laptops. Install gsap. Use Lenis only on laptops with a mouse, and only if scrolling stays natural.
- scroll-craft: the rhythm between loud and calm sections.
- Impeccable and Taste Skill: review after part B and again after part C. Fix what they find.
- web-design-guidelines: final accessibility check.
- Do not use 21st.dev or any paid tool. React Bits and Motion Primitives are for ideas only.
- If a skill is missing, say so and continue. Report only skills you really used.

## Speed

- One WebGL canvas per page, moved between sections. Never two.
- Draw only when something changes. Stop when off screen or when the tab is hidden.
- Load tooth36.glb only when root canal is opened.
- First load under 2 MB without the optional photos. Photos load when near and are compressed to under 250 KB each.
- Keep the automatic 2D fallback. Every treatment also needs a simple 2D version or clear still steps.

## Check before finishing

Design for 360, 390, 768, 1280 and 1440 pixels wide. No sideways scrolling. Keyboard, reduced motion and contrast all work. Run the tests and the production build and fix every error.

You may take up to 8 screenshots in total to judge the look: after part A, after part B and after part C. For each ask: does this look as rich as the first screen? Does any section look like a template? Fix it before continuing. If you cannot take screenshots, say so plainly.

## Finish with

1. What was built, in simple words
2. What was fixed from Phase 1
3. What is unfinished or untested
4. Skills really used
5. First load size
6. How to open it: npm run dev on the laptop, npm run phone for a phone on the same Wi-Fi. Not Live Server.
7. Ten things to check

Then stop.
