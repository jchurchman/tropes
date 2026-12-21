# Cookie consent

`tropes/consent` · functions, no element

A cookie banner that asks before setting optional cookies, with rejecting as easy as accepting,
a settings dialog per category, and the browser's Global Privacy Control signal honored. It
follows the GOV.UK Design System's cookie banner.

**Use it** if your site sets cookies (or similar storage) that aren't strictly needed: analytics,
marketing, embeds.
**Skip it** if you only set essential cookies; then you don't need to ask.

tropes doesn't store the choice, or load or block scripts. Your app saves what `onChange` gives it,
passes it back as `choice` on the next visit, and loads its analytics accordingly. This isn't legal advice; check what your jurisdiction needs.

## Quick start

```ts
import { setupConsent } from "tropes/consent";

const consent = setupConsent({
  policyHref: "/cookies",
  categories: [
    { id: "essential", label: "Essential", description: "Keep you signed in and remember this choice.", required: true },
    { id: "analytics", label: "Analytics", description: "Count visits anonymously so we know what's useful." },
  ],
  choice: savedChoice, // null if there isn't one yet
  onChange: (choice) => {
    saveChoice(choice);
    if (choice.categories.analytics) loadAnalytics();
  },
});

if (consent.has("analytics")) loadAnalytics(); // on later visits

// In your footer: <a href="/cookies" id="cookie-settings">Cookie settings</a>
document.querySelector("#cookie-settings").addEventListener("click", (e) => {
  e.preventDefault();
  consent.openSettings();
});
```

Where you save it is up to you: a cookie, your API, or wherever the rest of your settings live. If it
takes a moment to load, start with `choice: undefined` and set it when it arrives:

```ts
consent.choice = await api.getConsent(); // a choice, or null
```

| `choice` | Banner |
|---|---|
| `undefined` | Hidden: you're still loading it. Optional categories are off. |
| `null` | Shown: there's no choice yet. |
| a choice | Hidden, unless its `version` isn't the current one. |

Set it to `null` later to ask again. There's no need to set what `onChange` just gave you. If a choice
is never saved, the banner is back on the next visit, with everything optional off.

## Options

| Option | |
|---|---|
| `categories` | `{ id, label, description, required? }[]`. `required` ones are always on and shown as such. |
| `policyHref` | Your cookie policy, linked from the banner and the dialog. |
| `version` | Change it when your categories change, to ask everyone again. Default `"1"`. |
| `choice` | The choice you saved, `null` or `undefined`, as above. Required. |
| `onChange` | Called with the choice whenever it's made or changed. Save it here. |
| `honorGlobalPrivacyControl` | Treat `navigator.globalPrivacyControl` as rejecting every optional category, with no banner. Default `true`. |
| `container` | Where the banner goes (inserted first). Default `document.body`. |
| `labels` | Every piece of text: heading, message, buttons, confirmation, dialog. |

`setupConsent` returns `{ choice, has, openSettings, destroy }`. A choice is
`{ version, given, source, categories }`, where `source` is `"accept-all"`, `"reject-all"`,
`"choose"` or `"gpc"`.

## How it behaves

- **Before a choice:** optional categories are off (`has()` is false), and the banner asks.
- **Accept / Reject:** two buttons of equal weight. Either one records the choice and replaces
  the banner with a confirmation: "You've rejected additional cookies. You can change your cookie
  settings at any time.", plus "Hide this message".
- **Choose which cookies:** a modal dialog with a checkbox per category, each with its
  description. Required categories are checked, disabled and marked "Always on". Saving records
  the choice; Cancel or Escape changes nothing.
- **Later visits:** no banner. Offer `openSettings()` from a "Cookie settings" link so people can
  change their mind.
- **Global Privacy Control:** if the browser sends it and `choice` is `null`, every optional
  category is rejected, `onChange` is told once, and the banner isn't shown.

## Accessibility

- **Early, but not in the way:** the banner is the first thing in the page, so keyboard and
  screen-reader users meet it first, but it isn't a modal and doesn't take focus on load; the
  page stays usable.
- **A named region:** a `<section aria-label="Cookie consent">` with a heading.
- **Equal choices:** accept and reject are both real buttons with full-sentence labels ("Reject
  additional cookies"), never a link or an X.
- **Focus after choosing** goes to the confirmation (a `role="status"` message), so people hear
  what happened instead of landing on `<body>` when the button they pressed disappears.
- **The settings dialog** is a native modal `<dialog>` named by its heading; focus starts on the
  first checkbox that can change, each checkbox has a label and is described by its category's
  description (and "Always on" for required ones), and closing returns focus to what opened it.

## Styling hooks

| Selector | What |
|---|---|
| `.trope-consent` | the banner region |
| `.trope-consent__heading`, `__message`, `__actions` | its parts |
| `.trope-consent__accept`, `__reject`, `__choose`, `__policy` | its buttons and link; style accept and reject the same |
| `.trope-consent__confirmation`, `__change`, `__hide` | the message after a choice |
| `.trope-consent__dialog`, `__category`, `__option`, `__always`, `__description`, `__save`, `__cancel` | the settings dialog |

## Agent surface

None: consent is a person's choice and shouldn't be made for them. Browser agents meet a labelled
region with plainly named buttons.

## Reference

[reference/consent](reference/consent.md).
