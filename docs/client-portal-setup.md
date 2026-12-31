# Client portal: the owner's setup, once

**Not yet.** These steps are for the day the code of slice 2 is merged; the file in step 3 comes with it.
They are written now so that the plan can be judged whole: [client-portal-server.md](client-portal-server.md).

Two places, about five minutes, and only the owner does them. No agent makes the project, and none
reads, copies or pastes the database's address: it has the password in it.

## At Neon

1. **Check the plan.** Open the [Neon console](https://console.neon.tech). In the organization the new
   project will be in, open **Billing**. It must say **Free**. If it says Launch or Scale, stop: a project
   there is billed by use.
2. **Make the project.** **New Project**, with a name of its own, for example `xyian-portal`, and a region
   in the US. It is a new project: leave every other project as it is.
3. **Make the tables and your own code.** Open the **SQL Editor** of the new project, paste the whole of
   `db/portal/001-layout.sql` from this repo, and run it. The result shows one code of 25 letters and
   digits. Keep it for step 6: it works once and runs out after 7 days. Running the file again does no
   harm and gives a fresh code.
4. **Copy the address.** Press **Connect**, leave **Connection pooling** on, and copy the connection
   string.

## At Netlify

5. **Paste it as one setting.** In the xyian.com project: **Project configuration**, **Environment
   variables**, **Add a variable**, **Add a single variable**.
   - Key: `PORTAL_DATABASE_URL`
   - Tick **Contains secret values**. Netlify then never shows the value again.
   - Value: the connection string of step 4.
   - If the form asks for deploy contexts: Production only. If it asks for scopes: Functions only.
   - **Create variable**.

Nothing changes on the live site yet. Netlify hands a new setting to the site at its next build, and that
build is the release that switches the portal on, on your word.

## After that release

6. **Sign in.** Open `/portal/sign-in` on xyian.com and type the code of step 3. Your dashboard opens. It
   says whether the database matches the code, and it makes the codes for your clients.

## What this costs

$0 a month. Neon's free plan needs no card and stops at its limits; it does not charge. The figures, and
the day they were read, are in [the plan](client-portal-server.md#what-it-costs).

## To undo it

Delete the setting at Netlify and the project at Neon. The portal then runs without a server after the
next release, as it does today, or stays off.
