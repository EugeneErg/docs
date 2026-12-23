# Proofs and users

A `Proof` says: this person has just shown they own this address. `Identities` says whose the address is.

```php
$identities = new Identities($identityRepository, $clock);

$identities->ownerOf($proof);          // UserId, or null: nobody has it
$identities->attach($userId, $proof);  // AttachResult
$identities->of($userId);              // list of Identity: type, address, attachedAt
$identities->detach($userId, $type, $address);
```

`ownerOf()` and `attach()` take a proof, so an address that was only typed into a form cannot get into an account.

## One more way for a user

Start with the current user, and only they can finish:

```php
$attach = new Action('attach');
$started = $google->start($attach, $redirectUri, $currentUserId);
// …
$finished = $google->finish($state, $code, $cookie, $attach);

$message = match ($identities->attach($currentUserId, $finished->proof)) {
    AttachResult::Attached, AttachResult::AlreadyAttached => 'Google is attached.',
    AttachResult::OwnedByAnother => 'This account could not be attached.',
};
```

A proof started by one user and given for another is `ProofOfAnotherUserException`.

## When an address is taken

`OwnedByAnother` changes nothing. The person has proved the address is theirs, so it is most often their second account: you may offer to sign in to it. Never move the address by yourself, that is how accounts are stolen.

## Taking an address away

`detach()` needs no proof, as people detach what they have lost. It returns false when the address is not of this user. Check first that they have another way to sign in, and ask them to confirm it by one of those left:

```php
if (count($identities->of($currentUserId)) === 1 && !$users->hasPassword($currentUserId)) {
    exit('It is your only way to sign in: attach another one first.');
}

$identities->detach($currentUserId, $type, $address);
```

The same list makes a page "Ways to sign in". It has no password, as the library does not know who has one.
