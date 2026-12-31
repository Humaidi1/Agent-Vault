# Changelog

## Unreleased

### Fixed

- A decorative square covered part of the intro text on the login and signup pages

## 1.1.0

The first release as a normal source repository. Earlier versions were zip files.

### Added

- Live demo
- Reusable GitHub Action (`action.yml`) that annotates pull requests
- `--rules` and `--format github` in the audit CLI
- Favicon and link preview image
- Contributor guide, code of conduct, security policy and issue templates

### Changed

- Everything is under the MIT license. The paid tiers are retired.

### Fixed

- The audit CLI skipped most rules in projects without a `src/` folder and could report a false pass
- The sidebar wordmark was cut off by the collapse button
- A falling metric showed a rising arrow
