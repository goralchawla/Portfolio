# Goral Chawla · Portfolio

A travel-themed portfolio with a staggered title reveal, a continuous alpine road, and a scroll-driven summit sequence connecting three featured projects. The site uses HTML, CSS, and JavaScript. It opens as a static site and requires no build or npm install.

## Architecture

```text
portfolio/
├── index.html                         Homepage, project cards, skills, contact
├── projects/
│   ├── pseudo-connect/index.html       Pseudo Connect case study
│   ├── processlens/index.html          ProcessLens case study and PR links
│   └── firstping/index.html            FirstPing case study and product concept
├── assets/
│   ├── img/                            Hero and project landscape assets
│   ├── css/site.css                    Shared colors, spacing, responsive layout
│   ├── js/guide.js                     Trail guide and session passport
│   ├── js/intro.js                     Headlight and title sequence
│   ├── js/motion.js                    Hero animation and route controller
│   ├── js/trek.js                      Trail navigation and case study galleries
│   └── fonts/                          Onest and its license
├── PRD.md                             Product requirements
└── README.md                          Architecture and setup
```

- **Homepage content** lives in `index.html`. Edit the headline, positioning line, project cards, skills, and public contact link there.
- **Case study content** lives in its own HTML file under `projects/`. Put project screenshots in an `images/` folder inside that project when adding them.
- **Site design** lives in `assets/css/site.css`. The shared tokens are at the top. Hero scenery, mobile layout, and reduced-motion styling live here.
- **Scroll effects** live in `assets/js/motion.js`. The script tracks the car and active checkpoint as visitors scroll. All text and links are already in the HTML, so the site remains usable without JavaScript.
- **Links** use relative paths so the same files work locally and beneath the GitHub Pages repository path.

The homepage follows the hero, Field Journal, Selected Work and Contact in that order. The Glacier, Ember and Pine project stops link to their case studies. On desktop and mobile, a camera follows the car along the switchbacks in the alpine photograph as visitors scroll. The checkpoint bar links to the chapters. Reduced motion holds the camera and car still.

## Reproducing the project previews

Pseudo Connect and ProcessLens use actual app screenshots from local demos. FirstPing uses an illustrated product concept, not an app screenshot. Sample names and values in the screenshots are demo data, not measures of adoption or business impact.

- [Pseudo Connect at 7dc6375](https://github.com/goralchawla/pseudo-connect/tree/7dc63758735d8837e6642af7c5090e292e62f7e0) uses its built-in demo accounts. Open the same Java question as the student, teacher and administrator. The generated alias can vary between runs.
- [ProcessLens at PR 30](https://github.com/Jainabhi90/processlens/tree/7f14a6ab52b3c346fe43e6a9147730a38ab90dd7) uses the public synthetic procurement and IT incident workbooks in the project’s fixtures. Capture the procurement preview, open procurement case C001, then change the workbook to IT incidents. Check that the app returns to the new ledger and remembers that workbook after a refresh.
- [FirstPing](https://github.com/goralchawla/firstping) has an illustrated concept preview in the case study instead of a screenshot of its access-protected hosted app.

For a new screen, add a WebP file to the project’s `images/` directory and a matching `.preview-frame` figure. Its `data-view` label becomes the view selector. The image link remains available when scripting is disabled.

## Landscape artwork

The homepage uses original images from the built-in image generator. The files in `assets/img/` are compressed for local delivery.

- `alpine-expedition.jpg` depicts an alpine gorge with a winding road and low clouds.
- `peak-glacier.jpg` depicts a solitary snowy summit above a blue cloud belt.
- `peak-ember.jpg` depicts a twin summit in warm sunset and violet shadow.
- `explorer-avatar.webp` is the original trail guide illustration, shown in About, in the guide’s header badge, and in the passport. The passport keeps summit stamps in the current browser tab.

The interface uses a locally hosted Latin subset of [Onest](https://fonts.google.com/specimen/Onest) under the [SIL Open Font License](assets/fonts/onest.OFL.txt).

## Preview locally

Run this from the `portfolio` folder and open [the local preview](http://localhost:8000/).

```sh
python3 -m http.server 8000
```

## Add a project or checkpoint

1. Copy a case study into `projects/<slug>/index.html`. Keep its relative asset paths. Match each link in the case study’s `.trek-route` to a unique section ID to reuse the scroll tracking in `assets/js/trek.js`.
2. Add a case-study link to Selected Work in `index.html`. For a full homepage peak, copy an existing `.peak` article and place it after the closing `.summit-sequence` div, inside `#work`. Give the new article its own ID and landscape. Keep the project summary, source link and preview inside the new article.
3. To include the peak in the expedition rail, add a link to `.journey-rail` in page order, with a short label and its matching hash. The rail derives progress from these links.

Edit the skills and profile links directly in `index.html`. Preview the homepage and new case study, then check the rail at a narrow mobile width when adding a checkpoint.

## GitHub

The source is [goralchawla/Portfolio](https://github.com/goralchawla/Portfolio). Vercel serves the repository root. When changing the public domain, update canonical, Open Graph and structured data URLs along with `sitemap.xml` and `robots.txt`.



