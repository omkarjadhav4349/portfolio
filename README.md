# Omkar Jadhav portfolio

Edit projects.json to add a project. The array order controls display order.
Copy an existing entry, update its name, description and HTTPS URL, and set
published to true. To use a screenshot, place it in dist and add image and
imageAlt fields. Unpublished entries are skipped.

Run node build.mjs and deploy the dist directory. The build generates static
HTML from the project list and requires no dependencies.

Edit skills.json to update skills. Set section to "other" for a project
without a public site. Open dist/index.html after building to preview.

## GitHub Pages

Copy this source to a GitHub repository with a main branch. In Settings →
Pages, choose GitHub Actions as the source. Run the Deploy portfolio
workflow from Actions or push to main. Later pushes to main rebuild the
site automatically. For a repository named portfolio under
omkarjadhav4349, the usual URL is https://omkarjadhav4349.github.io/portfolio/.
