# melonbark.com — GitHub Pages domain + HTTPS checklist

**Status (as of issue #3):** GitHub reported `protected_domain_state: unverified` and `https_enforced: false` while the site still returned HTTP 200. This doc is the overnight hygiene path. **Do not apply irreversible DNS or click Enforce HTTPS until Mark approves.**

## In-repo

- `CNAME` should contain `melonbark.com` (apex). Do not delete it in PRs.
- `.nojekyll` is present for the Blazor/static publish output.

## Cloudflare DNS Mark must approve

GitHub Pages custom domains typically need:

| Type | Name | Target / value | Notes |
|------|------|----------------|-------|
| `A` or `ALIAS`/`ANEAME` | `@` | GitHub Pages IPs *or* Cloudflare CNAME flattening to `<org>.github.io` | Prefer GitHub’s current documented Pages IPs / recommended Cloudflare setup |
| `CNAME` | `www` | `melonbark.github.io` | www → Pages |
| `TXT` | `_github-pages-challenge-MelonBark` (exact name from GitHub UI) | value from GitHub **Settings → Pages → Custom domain → Verify** | Required for verification |

Exact TXT name/value come from the GitHub verification UI — copy them at apply time; do not invent.

Official reference: [Managing a custom domain for your GitHub Pages site](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site).

## GitHub UI steps (Mark)

1. Repo **Settings → Pages → Custom domain**: confirm `melonbark.com`.
2. Click **Verify** and add the TXT record in Cloudflare (Mark-approved).
3. After DNS propagates and domain shows **Verified**, enable **Enforce HTTPS**.
4. Confirm `https://melonbark.com` loads without certificate/domain warnings.

## Out of scope for overnight agents

- Changing Cloudflare records without Mark’s go
- Azure / Terraform / CASS / AddressApi
- Merging this PR without Mark’s later go

## Acceptance for #3

Pages API / UI shows verified domain + `https_enforced: true`, and `https://melonbark.com` is clean.
