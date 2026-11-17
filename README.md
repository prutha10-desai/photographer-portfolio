# Jainam Bhavsar — Portfolio

A minimal, dark portfolio for photography and film: a contact-sheet hero, a
horizontal gallery, two "exhibition" pages and an Info page.
Next.js (App Router) + React + TypeScript. No backend: every project is listed
in one file and its media sits in the `public` folder.

---

## Run it

Needs Node.js 20.19 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run start      # serve the production build
npm run lint       # ESLint
```

Deploy on Vercel (or any host that runs Next.js). Photos and thumbnails are
resized and compressed by `next/image` when they are first requested, so the
host needs to run the Next.js server rather than serve plain static files.
Set `NEXT_PUBLIC_SITE_URL` to the live address so share links resolve.

---

## Where things live

```
public/media/projects/<project-id>/   ← photos & videos for each project
public/media/info/                    ← pictures for the Info page cards
data/projects.ts                      ← ALL project details (edit this)
data/info.ts                          ← Info page: bio, contact, behind-the-scenes cards
app/                                  ← routes: / , /videos , /photography , /info
app/globals.css                       ← colours and shared styles (dark only)
components/ContactSheetHero.tsx       ← home hero + hand-off to the gallery
components/Exhibition.tsx             ← Videos / Photography exhibition pages
components/Darkroom.tsx               ← Info page
lib/projectService.ts                 ← data-access layer (swap for a database later)
types/project.ts                      ← the Project shape
```

---

## Videos and Photography exhibitions

**VIDEOS** (`/videos`) and **PHOTOGRAPHY** (`/photography`) open full-page "exhibitions":
one work per full-screen wall, scrolled with the mouse, swipe, or the keyboard
(↓ / PageDown / Space / J for the next wall, ↑ / PageUp / Shift+Space / K for the previous one,
Home / End for the first and last). Click a work to open it in the usual project viewer.

Both pages read the same `data/projects.ts` as the home page, so there's nothing
extra to maintain:

- **Videos:** one wall per `type: "video"` project, in `order`.
- **Photography:** each `type: "photography"` project becomes a "Room" (its title,
  `description`, and a line with category · `location` · client · year), followed by one
  wall per photograph.

Until real files are added, prints show generated soft, grainy placeholder artwork.

### Photo details (optional)

`images` can hold plain paths or objects. Mix them as you like:

```ts
images: [
  {
    src: "/media/projects/project-02/image-01.jpg",
    title: "Study in Window Light",              // label title (otherwise "Project, 01")
    caption: "One window, late afternoon.",      // short line under the title
    exposure: "85mm · f/1.8 · 1/200s · ISO 200", // small line under a hairline
  },
  "/media/projects/project-02/image-02.jpg",
],
location: "Ahmedabad",                           // shown on labels and the room wall
description: "A short series of quiet portraits.", // the room wall's note
```

## Add photographs (photography project)

1. Put the files in the project's folder, e.g.
   ```
   public/media/projects/project-02/
     thumbnail.webp
     image-01.jpg
     image-02.jpg
     image-03.jpg
   ```
2. In `data/projects.ts`, list them in the order they should appear:
   ```ts
   thumbnail: "/media/projects/project-02/thumbnail.webp",
   images: [
     "/media/projects/project-02/image-01.jpg",
     "/media/projects/project-02/image-02.jpg",
     "/media/projects/project-02/image-03.jpg",
   ],
   ```
   Paths start with `/media/...` — `public` is left out.

Tips: export thumbnails at about **1200 × 800 px, WebP, under 200 KB**. Export
photographs at about **2400 px on the long edge** (WebP or JPG, quality 80).
JPG, PNG and WebP all work. Keep the thumbnail in a 3:2 landscape ratio so it
fills the card. If you use the same file name as before, you don't need to edit anything.

## Add a video (video project)

1. Put the files in the project's folder:
   ```
   public/media/projects/project-01/
     thumbnail.jpg     ← a still frame, ~1200 × 800
     video.mp4
   ```
2. In `data/projects.ts`:
   ```ts
   type: "video",
   thumbnail: "/media/projects/project-01/thumbnail.jpg",
   video: "/media/projects/project-01/video.mp4",
   ```

Export MP4 with H.264 video and AAC audio, 1080p, about 8–12 Mbps, with the
"fast start / web optimised" option on. The video is only downloaded when a
visitor opens the project and presses PLAY.

Very large videos (more than about 100 MB) make the repository heavy and some hosts
reject them. When you get there, host the video on Vimeo, Cloudinary or similar
and paste its full `https://…` URL into `video` — that already works.

## Add a new project

1. Create a folder: `public/media/projects/project-09/` and add the media.
2. Add one entry to the `projects` array in `data/projects.ts`:
   ```ts
   {
     id: "project-09",
     title: "Monsoon Diaries",
     category: "TRAVEL",
     type: "photography",            // or "video"
     thumbnail: "/media/projects/project-09/thumbnail.webp",
     images: ["/media/projects/project-09/image-01.jpg"],
     // video: "/media/projects/project-09/video.mp4",   ← for video projects
     client: "Client Name",
     director: "Jainam Bhavsar",
     year: "2026",
     order: 9,
   },
   ```
That's all. You don't need to change any component.

## Other edits (all in `data/projects.ts`)

| Want to…              | Do this                                      |
| --------------------- | -------------------------------------------- |
| Reorder projects      | change `order` (lower = earlier)             |
| Hide a project        | add `hidden: true`                           |
| Feature a project     | add `featured: true`                         |
| Rename / recategorise | edit `title` / `category`                    |
| Credits               | edit `client`, `director`, `year`            |
| Placeholder colour    | `placeholderColor: "#6F8A5F"` (while media is missing) |

Missing files never break the site. A card with no media shows a soft tinted
placeholder, and a video with no file shows "VIDEO COMING SOON".

---

## Interactions

- **Home hero:** two film strips of the projects drift behind the name. Hover a
  frame to pause and see its title; click it to open the project. **Enter the
  gallery** (or scroll down, swipe up, ↓ / PageDown / Space, or drag the strips
  sideways) straightens the strip and hands over to the gallery. **Back** (or ↑,
  or scrolling up on the first card) returns. The choice is remembered for the
  visit; the name on the exhibition pages always returns to the hero.
- **Gallery:** mouse wheel, trackpad, click-and-drag, touch swipe, ← → keys. The
  card in the centre grows. Hovering a card zooms it slightly and shows its
  category underneath. Click a card to open it.
- **Videos / Photography** (top left): open that exhibition (the current one is underlined). The name goes back home. **INDEX** lists every work on the page.
- **INFO** opens the Info page (`/info`). Move the mouse or a finger to light the
  behind-the-scenes cards; left alone, the light wanders. Edit the text, contact
  rows and cards in `data/info.ts`; card pictures go in `public/media/info/`.
- **Project view:** PLAY / Space to play or pause, controls appear when you move the
  mouse. Photos: PREV / NEXT, ← →, or swipe. Close with CLOSE, Esc, or a click on the frame.

---

## Later: admin dashboard

Components never import `projects.ts`. They go through `projectService`:

```ts
interface ProjectService {
  getAllProjects(): Promise<Project[]>;
  getProjectById(id: string): Promise<Project | undefined>;
  getFeaturedProjects(): Promise<Project[]>;
  getProjectsByType(type: ProjectType): Promise<Project[]>;
}
```

To move to Supabase (or similar):

1. Create a `projects` table with the same fields as `types/project.ts`.
2. Write `supabaseProjectService` implementing the interface above.
3. Change the single line `export const projectService = localProjectService;`.
4. Store media in Supabase Storage / Cloudinary. `resolveMediaUrl()` already
   accepts full URLs.

The admin UI (login, uploads, editing, reordering) can then be a separate
protected route that writes to that table. The public site stays as it is.
