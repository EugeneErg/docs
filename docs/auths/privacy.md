# Who has an account is a secret

"There is no user with this email" tells anybody whether a colleague is registered with a clinic, a bank or a dating site. The library keeps this secret in its part; the texts and the forms are yours.

## What the library does

- `Otp::start()` never looks for a user. It does the same for any address.
- `verify()` has one error for a wrong, an expired, a used and an unknown code.
- `Password::verify()` spends the time of a check on a login that does not exist, and limits it the same.
- The limits count addresses and logins, not users.

## What you do

| Where | Instead of | Say |
|---|---|---|
| Sign-in by a code | "Unknown email" | "If the address is right, we have sent a code" |
| Sign-in by a password | "Unknown user" | "Wrong login or password" |
| Registration | "This email is taken" | "We have sent you a letter"; then sign the person in, as they are its owner |
| Reset of a password | "We have no such user" | "If there is such an account, we have sent a letter" |
| Attaching an address | "It belongs to another user" | "It could not be attached" |

- **Decide after the proof.** Before it, answer the same. After it the person owns the address, and may know what is there.
- **Send always.** When you send a letter to known addresses only, the time of the answer tells it. Put sending into a queue.
- **Watch the edges**: a search of users, an invitation, "share with" fields and the API tell it as easily as the sign-in form.
