# Releasing

Pushing a version tag starts `.github/workflows/release.yml`. It verifies the project, waits for approval, publishes to npm with [trusted publishing](https://docs.npmjs.com/trusted-publishers), and creates a GitHub release. No npm token is stored anywhere.

## One-time setup

1. **GitHub environment.** In the repository settings, create an environment named `npm`. Add yourself as a required reviewer and limit deployments to tags matching `v*`. Without the reviewer, publishing does not wait for approval.
2. **npm trusted publisher.** In the settings of the `namaz-cli` package on npmjs.com, add a GitHub Actions trusted publisher:
   - Organization or user: `AbdullahbinAmin`
   - Repository: `namaz-cli`
   - Workflow filename: `release.yml`
   - Environment name: `npm`
   - Allowed actions: `npm publish`
3. **Repository security.** Enable private vulnerability reporting, the dependency graph, and Dependabot alerts. Protect `main` and require the CI checks.
4. After the first successful release, disallow token-based publishing in the npm package settings.

## Each release

1. Choose the version: major for breaking changes, minor for features, patch for fixes.
2. In `CHANGELOG.md`, rename `## [Unreleased]` to `## [X.Y.Z] - YYYY-MM-DD` and add a new empty `Unreleased` section above it. This section becomes the release notes.
3. Run the checks and commit the changelog:

   ```bash
   npm ci
   npm run check
   npm run test:package
   npm run test:live
   git commit -am "docs: prepare X.Y.Z"
   ```

4. Create the version commit and tag, then push both:

   ```bash
   npm version X.Y.Z
   git push --follow-tags
   ```

5. Open the workflow run, review the uploaded tarball, and approve the `npm` deployment.
6. Check the result with `npx namaz-cli@X.Y.Z --version`.

npm adds a provenance statement automatically. A published version cannot be replaced: to fix a bad release, publish a new patch version and run `npm deprecate namaz-cli@X.Y.Z "reason"`.
