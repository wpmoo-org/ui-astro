# Moo UI Astro

A shared foundation for Astro websites and themes, built on Moo UI.
This repository contains the SDK, its development demo and verification tools.

Install the SDK in an Astro application with `npm install @wpmoo/astro astro@7.3.8`.
The repository workspace and demo stay private.

## Get Started

- [Moo UI Astro](packages/astro/README.md): components, layouts and site features.
- [Moo Astro Starter](https://github.com/wpmoo-org/astro-moo-starter): a separate Astro project using the foundation directly.
- [Guide](docs/guide.md): installation, examples and development.
- [Compatibility](packages/astro/COMPATIBILITY.md): supported versions.

## Releases

For a version bump, align the SDK, workspace and consumer fixture pins. Select a Starter commit that declares the new SDK version in the release workflow.

Merge a new SDK version from `dev` into `main` to create its `v<version>` tag. The release workflow tests the SDK, certifies one tarball in the packed consumer and Starter profiles, publishes those bytes to npm, and generates GitHub Release notes. Merges that keep the same version reuse its existing tag. Stable versions use `latest` and prereleases use `rc`.

To retry a release, select its existing tag when running `npm-publish.yml`. Stable releases check the current npm `latest` version before publishing.

When the npm package name is new, the tag workflow certifies the archive and records the one-time setup in its summary. An npm maintainer with `@wpmoo` package creation rights can download the certified `.tgz` and stage it with `npm stage publish ./wpmoo-astro-<version>.tgz --access public`. Approve the staged version with 2FA and configure the package’s GitHub Actions trusted publisher for `wpmoo-org/ui-astro`, workflow `npm-publish.yml`, with direct publish permission. Dispatch the workflow again from the same tag to confirm the published integrity and generate the release notes. Subsequent versions use OIDC directly. [npm staged publishing](https://docs.npmjs.com/staged-publishing/) · [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/)
