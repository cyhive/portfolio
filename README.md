# Kinoframe — editable portfolio

A portfolio site where every page, section, font, color and image is edited visually in the browser.

## Opening the editor

There is no admin button on the public site. Type the address yourself:

- `https://your-site/#/admin` (works everywhere), or
- `https://your-site/admin` (needs the hosting rewrite in `firebase.json`)

Sign in with username **`admin`** and your password. There is exactly **one** admin account, linked to the owner email in `BOOTSTRAPPED_ADMIN_EMAIL` (`src/types/portfolio.ts`). No other account can open the editor or change data — the app and the Firestore rules both check for that email.

**Setting or changing the password:** on the sign-in page click **Forgot password?**, enter `admin`, and open the link sent to the owner email. Only someone with access to that inbox can set the password. (Firebase Console → Authentication → Sign-in method → **Email/Password** must be enabled.)

## What the editor can do

| Area | How |
| --- | --- |
| Add sections | **Add** panel: drag a section onto the page, or click it. The **+ Add** button under any section inserts there. |
| Reorder | Drag a section by its blue ⠿ label, use the ↑ ↓ buttons, or drag rows in the **Sections** panel. |
| Edit text | Click any text in the preview and type. Every field is also in the right-hand **Content** tab. |
| Design | **Design** tab per section: width, alignment, spacing, heading/body size, fonts, weight, colors, background image, corner rounding. *Copy design / Paste design* reuses a style. |
| Free placement | Add a **Free Canvas** section, then drag text, images, video, buttons and shapes anywhere; pull handles to resize; arrow keys nudge (Shift = bigger steps). |
| Pages | **Pages** panel: create, rename, change web address, show/hide in menu, reorder, duplicate, delete, set as home. |
| Site theme | **Design** rail: quick themes, colors, fonts, button shape, logo, top menu links, footer and social links. |
| Media | Upload photos/videos (drag files onto any media field or the library), or paste image / YouTube / Vimeo / MP4 links. |
| Devices | Computer / tablet / phone preview. Sections can be hidden per device (Settings tab). |
| Safety | Undo/redo (Ctrl+Z / Ctrl+Shift+Z), automatic local draft, and nothing is visible to visitors until **Publish** (Ctrl+S). |

Projects, services, testimonials, contact inquiries are managed in **Content & Inbox**; place them on any page with the *Video Projects*, *Services List*, *Testimonials* and *Contact Form* sections.

## One-time setup: deploy the database rules

The editor stores pages in new Firestore collections (`builder`, `pages`, `media`). Publish and uploads fail with a permissions error until the updated rules are deployed:

```bash
npm i -g firebase-tools
firebase login
firebase deploy --only firestore:rules
firebase deploy --only storage   # optional, see below
```

### Uploads

- **Images** always work: if Firebase Storage is not enabled they are optimised (WebP, ≤ ~900 KB) and stored in Firestore.
- **Video files** need Firebase Storage (Blaze plan). Enable Storage in the Firebase console and deploy `storage.rules`. Add other admins' emails to the list in `storage.rules` if they should upload. Without Storage, use YouTube/Vimeo links.

## Development

```bash
npm install
npm run dev      # http://localhost:3000, editor at http://localhost:3000/#/admin
npm run lint     # type-check
npm run build
```

Code layout: `src/builder/` — `types.ts` (data model), `registry.ts` (section types and their fields), `render/` (public rendering, shared with the editor preview), `editor/` (the studio UI), `store.ts` (Firestore / Storage).
