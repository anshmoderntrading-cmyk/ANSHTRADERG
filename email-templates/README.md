# Email templates (Supabase → Authentication → Emails → Templates)

| Supabase template | File | Subject |
|---|---|---|
| Confirm signup | confirm-signup.html | Confirm your email — Ansh Trader G |
| Reset password | reset-password.html | Reset your password — Ansh Trader G |
| Magic link | login-code.html | Your login code — Ansh Trader G |

Open each template in Supabase, replace the whole "Message body" with the file's content, set the subject, Save.
The Magic link template must contain `{{ .Token }}` (it does) so members get a code for "Log in with email code".
