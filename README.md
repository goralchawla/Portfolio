# Goral Chawla · Portfolio

A travel-themed portfolio with a headlight-swept, replayable drive-in title, an interactive expedition map, and a scroll-driven summit sequence connecting the two featured projects. This starter uses HTML, CSS, and JavaScript. It opens as a static site and requires no build or npm install.

## Architecture

```text
portfolio/
├── index.html                         Homepage, project cards, skills, contact
├── projects/
│   ├── pseudo-connect/index.html       Pseudo Connect case study
│   └── processlens/index.html          ProcessLens case study and PR links
├── assets/
│   ├── img/                            Hero and project landscape assets
│   ├── css/site.css                    Shared colors, spacing, responsive layout
│   ├── js/guide.js                     Trail guide and session passport
│   ├── js/intro.js                     Headlight and title sequence
│   ├── js/motion.js                    Hero animation and route controller
│   ├── js/drive.js                     3D road, car, and camera
│   └── vendor/                         Pinned Three.js files and MIT license
├── PRD.md                             Product requirements
└── README.md                          Architecture and setup
```

- **Homepage content** lives in `index.html`. Edit the headline, positioning line, project cards, skills, and public contact link there.
- **Case study content** lives in its own HTML file under `projects/`. Put project screenshots in an `images/` folder inside that project when adding them.
- **Site design** lives in `assets/css/site.css`. The shared tokens are at the top. Hero scenery, mobile layout, and reduced-motion styling live here.
- **Scroll effects** live in `assets/js/motion.js`. The script updates the scroll checkpoints, atmosphere, and route controls. The 3D road and camera live in `assets/js/drive.js`. All text and links are already in the HTML, so the site remains usable without JavaScript.
- **Links** use relative paths so the same files work locally and beneath the GitHub Pages repository path.

The homepage has Work, About, and Contact sections. The full-width expedition links to the two project peaks and has a scroll-tracking checkpoint strip that continues through About and Contact. Each case study has a direct URL. Browse the full portfolio without JavaScript using the same links. The hero also has a pause control and respects the system reduced-motion preference. The driving scene uses a locally bundled Three.js 0.183.2 release and falls back to the interactive route map when WebGL is unavailable. When motion is enabled, native scroll pins the drive until it reaches 100%. The two project peaks then share a scroll-controlled landscape shot. Reduced motion keeps the same content and direct navigation without the pinned sequence.

## Landscape artwork

The homepage uses original images from the built-in image generator. The files in `assets/img/` are compressed for local delivery.

- `alpine-expedition.jpg` and its mobile variant depict a blue-hour alpine gorge with a winding road and low clouds.
- `peak-glacier.jpg` depicts a solitary snowy summit above a blue cloud belt.
- `peak-ember.jpg` depicts a twin summit in warm sunset and violet shadow.
- `explorer-avatar.webp` is the original trail guide illustration, shown in About, in the guide’s header badge, and in the passport. The passport keeps summit stamps in the current browser tab.

The interface uses a locally hosted Latin subset of [Onest](https://fonts.google.com/specimen/Onest) under the [SIL Open Font License](assets/fonts/onest.OFL.txt).

## Preview locally

Run this from the `portfolio` folder and open [the local preview](http://localhost:8000/).

```sh
python3 -m http.server 8000
```

## GitHub

The target is [goralchawla/Portfolio](https://github.com/goralchawla/Portfolio). These commands assume the GitHub repository is empty and this checkout has no remote.


```sh
git remote add origin https://github.com/goralchawla/Portfolio.git
git add index.html assets projects README.md PRD.md
git commit -m "Scaffold travel-themed portfolio"
git push -u origin main
```

If the remote already has commits, use a clone of that repository and copy these starter files into it before committing. For GitHub Pages, publish the root of the branch that contains `index.html`.
