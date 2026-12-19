# Safwan K P. — Portfolio

This is a static HTML, CSS and JavaScript portfolio. It has no build step or package dependencies.

## Site assets

Keep the resource folders at the repository root, beside `index.html`:

- `images/` contains the photos, CAD renders and project video.
- `cad/` contains the source STEP, STL exports and the GLB used by the interactive CAD viewer.
- `documents/` contains the resume PDF.
- `style.css` and `script.js` are shared by the pages.

The pages refer to these resources with relative paths, such as `images/...` and `documents/Muhammed-Safwan-Resume.pdf`. Do not upload only the `.html` files or move/rename these folders. The deployment workflow uploads the complete repository root (`path: .`), so committed images and documents are published with the site.

The CAD model viewers automatically load `cad/lembo_avndr_.glb`, `cad/Automouse_Drone.glb` and `cad/kart.GLB` when the CAD page opens. The GLBs preserve their exported materials, and the Lamborghini and kart models also include textures. Drag a model to rotate it, pinch to zoom on touchscreens, or use the scroll wheel to zoom on desktop. The kart rotates around its centered vertical axis when dragged horizontally. The viewers use Three.js and its Draco decoder from jsDelivr, so an internet connection is required to load the viewer libraries. Include all three GLB files when deploying the site. The Autodesk share page blocks iframe embedding, so its link opens the original STEP in a new tab; it does not upload the model to Autodesk.

## Publish with GitHub Pages

1. Create a GitHub repository for the site.
2. Upload the complete contents of this folder, including `images/` and `documents/`, at the repository root, beside `index.html`.
3. Use `main` as the default branch, or change the branch in `.github/workflows/deploy-pages.yml`.
4. In the repository, open **Settings → Pages** and set the publishing source to **GitHub Actions**.
5. Push to `main`, or manually run **Deploy portfolio to GitHub Pages** from the **Actions** tab.
6. After the workflow succeeds, open the URL shown in the `github-pages` deployment environment.

For this photo-heavy site, use GitHub Desktop or Git from the project folder if the browser upload is unreliable. Make sure the resource folders are committed and pushed along with the HTML.

For a project repository, the site URL is usually `https://<username>.github.io/<repository>/`. For a user-site repository named `<username>.github.io`, it is `https://<username>.github.io/`.

The site uses relative asset and page links, so it works from either URL format. `.nojekyll` is included for static hosting.

## Preview locally

From this folder, run `py -m http.server 8000`, then open `http://localhost:8000`.
