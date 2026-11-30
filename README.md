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

To retry a release, select its existing tag when running `npm-publish.yml`. Configure the npm trusted publisher for `wpmoo-org/ui-astro` and the workflow file `npm-publish.yml` with permission to publish.
