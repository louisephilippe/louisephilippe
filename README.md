Personal Site > louisephilippe.com

## Announcement controls

Edit the `announcement` section of `site-controls.json` to control the box above the link cards.

- `enabled` allows the banner to show when `true` and hides it when `false`.
- `showFrom` and `showUntil` are optional. Leave either as `null` for no limit, or use a timestamp with a time zone, such as `"2026-12-20T09:00:00+08:00"` for 9 a.m. Manila time. The schedule is checked on page load. The start is inclusive and the end is exclusive.
- `title` and `message` are plain text. Use `""` to omit either one.
- `button` can be `null` to omit it, or an object like `{ "label": "Learn More", "url": "/verify/" }`. Use a site-relative link or a full `https://` URL. Buttons open in a new tab.

The `announcement` section also has `expanded`. Set its `title` and `paragraphs` to control the full-screen view that opens when readers select the box. Set `expanded` to `null` to disable that view.

## Posts

The feed starts collapsed. Select the down arrow in the lower-right corner to open it and scroll to the posts. Select it again to close the feed.

To publish a post, edit `posts/feed.json` on GitHub. Add an entry inside the square brackets, with a comma between entries, and commit that one file.

```json
{
    "date": "2026-12-05",
    "title": "A quick update",
    "text": "Write your post here. Use \n\n for paragraph breaks.",
    "link": {
        "label": "Learn more",
        "url": "/verify/"
    }
}
```

Only `date` (`YYYY-MM-DD`) and `text` are required. Posts display newest first, with same-day posts in the order they appear in the file. To hide the feed, replace its contents with `[]`.
