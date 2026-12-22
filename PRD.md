# Goral Chawla’s travel-themed portfolio

**Status** · Draft v0.2

**Target repository** · [goralchawla/Portfolio](https://github.com/goralchawla/Portfolio)

**Working concept** · An illustrated route through my work

## Product goal

Build a personal portfolio that feels like a journey. A scroll-driven route connects selected projects, experience, and contact. Layered scenery gives each section a distinct mood while keeping the visitor's attention on the work.

The first screen should tell a new visitor who I am, what I make, and where to see my best work. The primary audience is provisionally recruiters and collaborators. Final positioning, visual assets, and public contact details are pending confirmation.

## Visual direction

Start with an editorial travel journal. Use warm paper, deep ink, a restrained route accent, and wide landscape compositions. Pair an expressive display headline with a readable sans-serif for navigation and case studies. Use original scenery or assets cleared for public use. The route can be an abstract graphic, so design and implementation can begin before any travel photos are available.

Take inspiration from Hiroto Sato's navigation built around a visual object, Jadhesh VP's direct access to work, and Sébastien Lempens's sense of progression. Give travel cues a job. The route links sections, markers identify places in the page, and landscape changes signal a new chapter. [Hiroto Sato](https://hirotos.com/) · [Sébastien Lempens](https://sebastien-lempens.com/)

## Page structure

1. **Home hero.** Show **Goral Chawla** and **View projects**. Draft positioning: “I build web projects and contribute to collaborative software.” A layered sky and terrain scene frames the intro. The main navigation shows **Work**, **About**, and **Contact**.
2. **Selected work.** Feature **Pseudo Connect**, **ProcessLens**, and **FirstPing** as project stops on the route. Each project has a name, cover, one sentence on what it does, a technology summary, and a case-study link.
3. **Project detail.** Give each featured project a shareable URL. Lead with the problem, my contribution, and the result. Include screenshots, one or two decisions worth explaining, and relevant demo or source links. Describe outcomes in plain language when measured results are unavailable.
4. **About.** Short bio and an editable skills list seeded with Python, Java, JavaScript, HTML, CSS, and C++. Use a timeline only when the supplied milestones form a clear story. Add a résumé link once a public version is available.
5. **Contact.** Show one clear contact action and approved professional links. Use an approved email link or profile as the launch contact method.

## Featured projects

### Pseudo Connect

A college Q&A portal where students can ask subject-specific questions under an alias visible to teachers. Admins can see real identities for moderation. For the case study, show the student question flow and explain the alias and moderation decisions. Goral’s specific responsibilities and any outcomes still need confirmation. [Repository](https://github.com/goralchawla/pseudo-connect)

### ProcessLens

**Role** · Contributor. Goral authored four merged PRs covering the workspace and frontend redesign, analytics views, a local procurement preview, and integration with live dataset APIs. The case study can show the redesigned workspace, then walk through how the selected dataset drives the overview and case views. Link to the PRs as evidence of Goral’s contribution. [Workspace UI #12](https://github.com/Jainabhi90/processlens/pull/12) · [Analytics views #15](https://github.com/Jainabhi90/processlens/pull/15) · [Procurement preview #19](https://github.com/Jainabhi90/processlens/pull/19) · [Live dataset integration #30](https://github.com/Jainabhi90/processlens/pull/30)

### FirstPing

A career discovery app that brings supported Greenhouse and Lever openings in India into a searchable feed, with saved jobs, company follows, optional CV-based suggestions, matching alerts, and application tracking. Its hosted preview is access-protected; the portfolio uses an explicitly labelled illustrated product concept instead of presenting a mock as a live screenshot. [Repository](https://github.com/goralchawla/firstping)

## Motion and interactions

- **First paint.** Show the name, positioning, and primary link immediately. Let scenery settle into place around them. The first screen opens directly into the portfolio.
- **Background motion.** Separate the hero into sky, distant terrain, and a foreground layer. Give the sky a subtle drift and move the layers at different rates as the visitor scrolls. Keep text on a stable layer. Pause ambient motion off-screen and in hidden tabs.
- **Signature scroll interaction.** Draw a route line as the visitor moves from the hero into Selected Work. As each project enters the viewport, activate its route marker and reveal its card once. Clicking or tapping a marker jumps to its project. The main navigation and the hero CTA provide the same destinations.
- **Section transitions.** Use changes in horizon, color, and spacing to mark chapters. Use native scrolling throughout. Reveal effects can replay only when revisiting the page, so scrolling back up keeps already-seen text stable.
- **Desktop and mobile.** Place the route alongside project cards on wide screens and beside a vertical list on mobile. Project links and markers work with touch and keyboard. Hover can add a subtle preview on devices that support it.
- **Reduced motion.** Honor the system preference. Render a static landscape and a fully drawn route, with every section and all links visible. Add a keyboard-accessible pause control if ambient motion runs continuously.

## Release scope

**First release.** Responsive homepage, selected projects and detail pages, About, Contact, the route animation, layered hero scenery, and a static fallback. Include page titles, descriptions, and share previews for the homepage and each published case study.

**Later options.** A second landscape chapter, optional theme switching, or a small 3D scene if the content and device performance justify it. A game world, travel blog, CMS, and contact-form backend sit outside the first release.

## Technical direction

- Inspect the target repo before choosing a framework. If it has no existing app, start with a static-first site that supports file-based project pages and structured project data.
- Use CSS transforms and opacity for motion. Keep project content and navigation in semantic HTML. Add a small scroll animation layer for route progress only if needed.
- Serve sized, responsive assets and reserve their layout space. Keep the initial scene lightweight and load below-the-fold media as visitors approach it. Treat 3D and video as optional enhancements.
- Use the good Core Web Vitals thresholds as launch targets. Before launch, check LCP at or below 2.5 seconds and CLS at or below 0.1 in a mobile lab run. Once sufficient field data exists, check the 75th percentile for those metrics and INP at or below 200 ms. [Core Web Vitals](https://web.dev/articles/vitals)

## Acceptance criteria

- One action from the first screen takes the visitor to Selected Work. Each published case study opens directly from its URL and links back to the project list.
- On phone and desktop, the homepage shows the name, role, and project CTA before motion finishes. The route markers track section changes during normal scrolling. Scrolling works smoothly in both directions.
- Keyboard users can reach every destination with visible focus. Touch visitors can open all work without hover. Layout has no horizontal overflow at 320 px. Verify on current mobile Safari and Chrome plus at least one desktop browser.
- With reduced motion enabled or JavaScript unavailable, the homepage, project links, and contact still work. If a background asset fails, text and navigation stay legible.
- Published pages contain approved copy, working links, and screenshots cleared for sharing. Omit incomplete sections until their content is ready.

## Content to collect in rounds

1. **First round.** Display name, initial skills, and both project links are collected. Confirm the target role or keep the draft positioning.
2. **Project round.** Confirm what Goral personally built in Pseudo Connect. For both projects, gather one decision worth explaining, a result if available, and one to three shareable screenshots.
3. **Personalization round.** Choose the route's scenery, such as mountain or coast, then gather a short bio, any relevant milestones, and optional portrait or travel imagery.
4. **Launch round.** Confirm the public contact method, approved profile links, optional résumé, and any project material that needs to stay private.

## Build order

1. Build the homepage and first case study as static content, then verify the path from hero to work to contact.
2. Establish the visual system and build the route and hero scene on desktop and mobile.
3. Replace draft content with approved material, complete the remaining case studies, and run the launch checks.
