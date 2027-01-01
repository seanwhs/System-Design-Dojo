# Identity and auth architecture

> Authentication says who you are. Authorisation says what you may do. Confuse the two and you leak.

## Authentication vs authorisation
Authentication proves identity: a password, a passkey, a signed token. Authorisation decides access: scopes, roles, object-level checks, see [security](#/security). A 401 means who are you; a 403 means not yours.

Most breaches here are authorisation bugs wearing an authentication costume: valid login, missing object check, see [secarch](#/secarch).

<div class="deep">

### Deep dive: OAuth2 authorises, it does not authenticate
An access token says this client may call this API. It says nothing about who the human is, and systems that treated it as identity leaked accounts. OIDC adds the id_token: a signed assertion of who logged in, with its own audience. Access token and id_token have different audiences, and each verifier must check its own.
</div>

## Flows that fit
| Flow | Fits | Notes |
|---|---|---|
| Authorization code + PKCE | Web apps, SPAs, mobile | The default for anything with a user |
| Client credentials | Service to service, no user | Token for the service itself |
| Implicit | Nothing new | Deprecated, tokens in the URL fragment |
| Password grant | Nothing new | Deprecated, harvests passwords |

```mermaid
sequenceDiagram
  Browser->>Auth: start login with PKCE challenge
  Auth-->>Browser: login and consent
  Browser->>Auth: approve scopes
  Auth-->>Browser: redirect with one time code
  Browser->>App: code arrives via redirect
  App->>Auth: exchange code plus verifier
  Auth-->>App: id token and access token
  App->>API: call with access token
  API->>Auth: verify signature and claims
```

## JWT anatomy
A JWT is three base64url parts joined by dots: header, claims, signature. The header names the algorithm and key id; the claims say who, what, until.

| Claim | Meaning | The verifier checks |
|---|---|---|
| iss | Issuer | Against an allowlist |
| aud | Intended API | Its own identifier |
| sub | Subject | Loads the account |
| exp | Expiry | Rejects if past |
| scope | Permitted actions | Per endpoint |

It is signed, not encrypted: anyone holding the token can read it, so never put secrets in claims. HMAC means every verifier can also mint, so prefer RSA or ECDSA with a public key any service can verify.

## JWT vs server sessions
| | Signed JWT | Server session |
|---|---|---|
| Verification | Local, no lookup | One cache read per request |
| Revocation | Only by waiting for expiry | Instant |
| Store | None | Redis, about 1 KB per session |
| At 10M sessions | No cost | About 10 GB of cache |

The usual compromise: access tokens that live 5 to 15 minutes, so a stolen one expires before it can do much, plus refresh tokens that are revocable server side.

## Refresh rotation and theft detection
Issue refresh tokens once and mark each spent when used, returning a new pair every time. If a spent token is presented again, someone copied it: revoke the whole family and tell the user. Rotation gives theft detection for free, because the thief and the owner cannot both hold the newest one.

## Scopes, audience and JWKS
A token minted for your API carries aud = your API, and a third-party API must refuse it. Passing your token onward bypasses their consent record, and your scopes say nothing about their permissions, see [agents](#/agents) for the same trap in tool calls. Mint one token per audience.

Publish signing keys at a JWKS URL. The token header carries kid, verifiers fetch the JWKS, match the key and cache it with a TTL. Rotate with overlap: publish the new key, sign with it, retire the old after every cache has expired.

## Services and passwordless
Service to service: mTLS gives both sides identity with no tokens to steal, and a mesh manages the certificates. The token alternative is short-lived credentials, minutes not months, from a workload identity service. A static key in config outlives every review that approved it.

WebAuthn passkeys: the server sends a challenge, the device signs with a private key that never leaves it, and the signature is bound to the origin, so phishing fails. Magic links are simpler but inherit the security of the inbox. Session storage at scale is a cache: logout everywhere means a per-user session version, bumped on compromise and checked on every refresh.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Mobile app | Code + PKCE, tokens in secure storage | Platform keychain quirks |
| Internal service calls | mTLS or client credentials | Certificate rotation |
| Partner API access | OAuth2 with scoped tokens | Scope design matters |
| Shared admin console | SSO with short sessions | One more provider |


## Dojo card
- **Mental model:** Who you are and what you may do are different checks.
- **Estimation rule:** Access tokens live 5 to 15 minutes; refreshes are revocable server side.
- **Trade-off:** Stateless verification vs instant revocation.
- **Illustrative failure and fix:** A forwarded token opened a third-party API. Mint per audience and check aud.
