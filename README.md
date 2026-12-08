# SITE 1101 Personal Portfolio

A simple personal portfolio website for SITE 1101 at ADA University. It introduces Nihad, provides space to share a background and interests, and showcases course projects. The site uses plain HTML, CSS, and JavaScript, with no build tools or package installation required.

## Pages

- **Home** (`index.html`) — A short introduction and profile photo.
- **About** (`about.html`) — Background, skills and qualifications, and activities outside the course. Bracketed text is a placeholder to replace with personal details.
- **Projects** (`projects.html`) — Cards for Project 1, Hour of Code, and Robotics, with short descriptions to customize.

All pages share a responsive navigation bar and footer. The mobile navigation menu is controlled by `js/main.js`, and the shared layout and page styles are in `css/style.css`.

## Folder structure

```text
.
├── index.html
├── about.html
├── projects.html
├── css/
│   └── style.css
├── js/
│   └── main.js
└── images/
    ├── profile.jpg
    ├── project1.jpg
    ├── project2.jpg
    └── project3.jpg
```

The image files shown above are expected assets; add your own images to `images/` with those filenames. Until they are added, the corresponding image elements on the Home and Projects pages will not display an image.

## View locally

Open `index.html` in a browser. The navigation links open the other pages, and the CSS and JavaScript load from their folders using relative paths.

## Publish with GitHub Pages

1. Push the site files to the repository on GitHub.
2. Open the repository’s **Settings** and select **Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select the branch containing the site (usually `main`) and the `/(root)` folder, then save.
5. Once the deployment finishes, open the URL shown in the Pages settings.

Because `index.html` is in the repository root, no build command or output folder is needed. After making updates, push them to the selected branch; GitHub Pages will publish the changes.
