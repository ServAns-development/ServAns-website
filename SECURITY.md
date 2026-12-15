# Security policy

## Supported versions

| Version | Supported |
| --- | --- |
| Latest `main` / current production | Yes |
| Older deployments | Update to the latest revision |

## Reporting a vulnerability

Please do **not** open a public issue for a security problem. Report it privately through GitHub:

https://github.com/ServAns-development/ServAns-website/security/advisories/new

Include the affected route or component, reproduction steps and the impact you expect. Do not include
real account credentials, server keys, database URIs, Stripe keys or personal data.

We aim to acknowledge a report within three business days. Please give us reasonable time to release
a fix before disclosing the issue publicly.

## Scope

Relevant reports include, for example:

- Authentication, session or permission bypass
- Access to another account's servers, shares, applications or player data
- Server-key or invite-token handling issues
- Injection, request forgery or rate-limit bypass
- Exposure of secrets through a page, API response, log or build artifact

Please test only against your own account and servers. Do not access, modify or retain other users'
data while investigating.
