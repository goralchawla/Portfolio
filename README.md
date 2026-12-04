# Goral Chawla · Portfolio

A travel-themed portfolio with a scroll route connecting selected projects. This starter uses HTML, CSS, and JavaScript. It opens as a static site and requires no build or npm install.

## Architecture

```text
portfolio/
├── index.html                         Homepage, project cards, skills, contact
├── projects/
│   ├── pseudo-connect/index.html       Pseudo Connect case study
│   └── processlens/index.html          ProcessLens case study and PR links
├── assets/
│   ├── css/site.css                    Shared colors, spacing, responsive layout
│   └── js/motion.js                    Homepage scenery and route progress
├── PRD.md                             Product requirements
└── README.md                          Architecture and setup
```

- **Homepage content** lives in `index.html`. Edit the headline, positioning line, project cards, skills, and public contact link there.
- **Case study content** lives in its own HTML file under `projects/`. Put project screenshots in an `images/` folder inside that project when adding them.
- **Site design** lives in `assets/css/site.css`. The shared tokens are at the top. Hero scenery, mobile layout, and reduced-motion styling live here.
- **Scroll effects** live in `assets/js/motion.js`. The script updates CSS properties for the route and landscape. All text and links are already in the HTML, so the site remains usable without JavaScript.
- **Links** use relative paths so the same files work locally and beneath the GitHub Pages repository path.

The project supports three page URLs. The homepage has Work, About, and Contact sections. Each project page can be opened directly. The current CSS landscape is the starter treatment. Final imagery, the Pseudo Connect contribution, and case-study screenshots can be added in the files above.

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
