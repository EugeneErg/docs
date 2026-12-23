# OAuth and OpenID Connect

`OAuth` leads the authorization code flow; a provider is an adapter with two methods.

```php
$google = new OAuth(new ProviderType('google'), $googleProvider, $authorizations, $clock);

// the button
$started = $google->start(new Action('sign-in'), 'https://app.example/oauth/google');
setcookie('oauth', $started->browserToken, [
    'expires' => $started->expiresAt->getTimestamp(), 'path' => '/',
    'httponly' => true, 'secure' => true, 'samesite' => 'Lax',
]);
header('Location: ' . $started->url);

// https://app.example/oauth/google
$finished = $google->finish($_GET['state'] ?? '', $_GET['code'] ?? '', $_COOKIE['oauth'] ?? '', new Action('sign-in'));
$userId = $identities->ownerOf($finished->proof);
```

## An adapter

```php
final readonly class GoogleProvider implements OAuthProviderInterface
{
    public function __construct(private string $clientId, private GoogleTokens $tokens)
    {
    }

    public function authorizationUrl(AuthorizationRequest $request): string
    {
        return 'https://accounts.google.com/o/oauth2/v2/auth?' . http_build_query([
            'client_id' => $this->clientId,
            'response_type' => 'code',
            'scope' => 'openid email profile',
            'redirect_uri' => $request->redirectUri,
            'state' => $request->state,
            'nonce' => $request->nonce,
            'code_challenge' => $request->codeChallenge,
            'code_challenge_method' => 'S256',
        ]);
    }

    public function exchange(string $code, string $codeVerifier, string $nonce, string $redirectUri): ?ExternalAccount
    {
        // your HTTP client: POST to the token endpoint, then the claims of the ID token
        $claims = $this->tokens->claims($code, $codeVerifier, $redirectUri);

        if ($claims === null || ($claims['nonce'] ?? null) !== $nonce) {
            return null;
        }

        return new ExternalAccount(
            new ChannelAddress($claims['sub']),
            $claims['email'] ?? null,
            $claims['email_verified'] ?? false,
            $claims['name'] ?? null,
        );
    }
}
```

With OpenID Connect the adapter must also check `iss`, `aud` and `exp`. Return `null` when the provider refuses; throw when it cannot be reached.

## What it protects from

- **A link that signs you in to a foreign account.** Only the browser with the cookie can finish.
- **A stolen code.** PKCE ties it to the sign-in it was given to.
- **A repeated answer.** An authorization is finished once, whether it succeeds or not.

Give every provider a redirect address of its own, so that an answer of one is never taken for an answer of another.

## The email is not proved

`$finished->proof` is of the account at the provider, its `sub`. `$finished->account->email` is what the provider says, good to fill in a form.

**Do not sign a person in to an existing account because the emails are the same.** A provider that does not check emails would let anybody into any account. Let the owner sign in as before and attach the provider: [Proofs and users](./identities#one-more-way-for-a-user).
