# Client portal: the owner's setup, once

**Not yet.** These steps are for the day the code is merged and says it is ready. They are written now so
that the plan can be judged whole: [client-portal-server.md](client-portal-server.md).

Two places, about five minutes, and only the owner does them. No agent makes the project, and none reads,
copies or pastes either value below.

## At Neon

1. **Check the plan.** Open the [Neon console](https://console.neon.tech). In the organization the new
   project will be in, open **Billing**. It must say **Free**. If it says Launch or Scale, stop: a project
   there is billed by use.
2. **Check who else can reach it.** An AI connector or a command-line tool that is signed in to your Neon
   account can read a project's address and run SQL in it. Before real people's answers go in, sign
   such a connector in again for one named project that is not this one (your answer of 2026-12-31), or
   sign it out. The same
   goes for Netlify: an agent that Netlify runs for a project is given that project's secret settings.
3. **Make the project.** **New Project**, with a name of its own, for example `xyian-portal`, and a region
   in the US. It is a new project: leave every other project as it is.
4. **Keep it small.** In the project's compute settings, set the size to the smallest, 0.25, with no
   autoscaling above it.
5. **Copy the address.** Press **Connect**, leave **Connection pooling** on, and copy the connection
   string.

## At Netlify

In the xyian.com project: **Project configuration**, **Environment variables**, **Add a variable**,
**Add a single variable**. Twice:

6. **The database's address.**
   - Key: `PORTAL_DATABASE_URL`
   - Tick **Contains secret values**. Netlify then never shows the value again.
   - Value: the connection string of step 5.
   - Keep the password Neon made in it. Do not set one of your own: the key that tags every code and
     cookie is made from it, and a password somebody could guess would give that key away.
7. **Your own key.**
   - Key: `PORTAL_OWNER_KEY`
   - Tick **Contains secret values**.
   - Value: let your password manager make one, 32 characters or more, and keep it there. You sign in
     with it. Do not make one up: a made-up one can be guessed.

For both: if the form asks for deploy contexts, Production only; if it asks for scopes, Functions only.
Then **Create variable**.

Nothing changes on the live site yet. Netlify hands a new setting to the site at its next build, and that
build is the release that switches the portal on, on your word.

## After that release

8. **Sign in.** Open `/portal/sign-in` on xyian.com and give your key. Your dashboard opens.
9. **Press "Set up the database".** It makes the tables. From then on the dashboard makes companies,
   people and their codes.

## What this costs

$0 a month. Neon's free plan needs no card and stops at its limits; it does not charge. The figures, and
the day they were read, are in [the plan](client-portal-server.md#what-it-costs).

## If something goes wrong

- **One person's phone is lost, or a code went astray:** in your dashboard, "Sign out everywhere" for that
  person, or make them a new code. That voids the old one.
- **Somebody may have your key or the database's address:** at Neon, reset the database's password and
  copy the new address. At Netlify, replace both values. Then ask for a release. After it, every sign-in
  and every unused code is void, for everybody, and no older copy of the site can reach the database.
- **To undo all of it:** download the backup from your dashboard first. Then delete the two settings at
  Netlify and the project at Neon. After the next release the portal runs without a server, as it does
  today, or stays off.
