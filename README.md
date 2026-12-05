Personal Site > louisephilippe.com

## Banner controls

Edit `site-controls.json` and commit that file to GitHub. Use `profile` for the banner above the profile card and `maintenance` for the banner fixed to the top of the page. Each has the same settings.

- `enabled` allows the banner to show when `true` and hides it when `false`.
- `showFrom` and `showUntil` are optional. Leave either as `null` for no limit, or use a timestamp with a time zone, such as `"2026-12-20T09:00:00+08:00"` for 9 a.m. Manila time. The schedule is checked on page load. The start is inclusive and the end is exclusive.
- `title` and `message` are plain text. Use `""` to omit either one.
- `button` can be `null` to omit it, or an object like `{ "label": "Learn More", "url": "/verify/" }`. Use a site-relative link or a full `https://` URL. Buttons open in a new tab.
