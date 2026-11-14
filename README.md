# Jainam Bhavsar — Portfolio

A minimal, horizontal-gallery portfolio for photography and film.
React + TypeScript + Vite. No backend: every project is listed in one file and
its media sits in the `public` folder.

---

## Run it

Needs Node.js 20.19 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the production build
```

`dist/` is a static site — drop it on Vercel, Netlify, Cloudflare Pages or any host.

---

## Where things live

```
public/media/projects/<project-id>/   ← photos & videos for each project
src/data/projects.ts                  ← ALL project details (edit this)
src/pages/InfoPage.tsx                ← Info page: bio, email, phone, Instagram
src/data/work.ts                      ← Videos & Photography page items
src/services/projectService.ts        ← data-access layer (swap for a database later)
src/types/project.ts                  ← the Project shape
```

---

## Videos & Photography page (`/work`)

Clicking **Videos** or **Photography** on the home page opens this page. It shows every
edit, reel and photograph in one vertical scroll, each with a short description.

1. Put files in `public/media/work/` (e.g. `photo-01.jpg`, `reel-01.mp4`, `reel-01-poster.jpg`).
2. Edit `src/data/work.ts`: each entry has `kind` (`edit` / `reel` / `photo`), `title`,
   `description`, `src`, optional `poster` (videos), `ratio` (e.g. `"9:16"`), `year`.
   Order in the file = order on the page. Using the same file names as the placeholders
   means you only need to drop the files in.

Videos play silently on loop while on screen (visitors can turn sound on). An empty
slot shows a placeholder labelled with the expected format, e.g. "REEL — 9:16".

Hosting: `vercel.json` and `public/_redirects` (Netlify) make `/work` load correctly
when opened directly. On other hosts, enable "SPA fallback to index.html".

## Add photographs (photography project)

1. Put the files in the project's folder, e.g.
   ```
   public/media/projects/project-02/
     thumbnail.webp
     image-01.jpg
     image-02.jpg
     image-03.jpg
   ```
2. In `src/data/projects.ts`, list them in the order they should appear:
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
2. In `src/data/projects.ts`:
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
2. Add one entry to the `projects` array in `src/data/projects.ts`:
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

## Other edits (all in `src/data/projects.ts`)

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

- **Gallery:** mouse wheel, trackpad, click-and-drag, touch swipe, ← → keys. The
  card in the centre grows. Hovering a card zooms it slightly and shows its
  category underneath. Click a card to open it.
- **Videos / Photography** (top left): open the Videos & Photography page.
- **INFO** opens the Info page (`/info`); put the portrait at `public/media/info/portrait.jpg`. **●** switches between light and dark (the choice is remembered).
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

1. Create a `projects` table with the same fields as `src/types/project.ts`.
2. Write `supabaseProjectService` implementing the interface above.
3. Change the single line `export const projectService = localProjectService;`.
4. Store media in Supabase Storage / Cloudinary. `resolveMediaUrl()` already
   accepts full URLs.

The admin UI (login, uploads, editing, reordering) can then be a separate
protected route that writes to that table. The public site stays as it is.
