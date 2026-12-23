# Security policy

## Supported versions

Security fixes are made to the latest published version.

## Reporting a vulnerability

Please do not open a public issue. Use [private vulnerability reporting](https://github.com/AbdullahbinAmin/namaz-cli/security/advisories/new) on GitHub, and include the version, the steps to reproduce, and the impact you expect.

## Scope

namaz-cli stores no credentials and needs none. It makes HTTPS requests to the services listed in the [README](README.md#privacy) and reads and writes one local configuration file. Reports about these areas are especially useful:

- terminal escape sequences reaching the screen from a remote response
- unintended disclosure of location or configuration
- the build and release workflows
