# Media

One folder per project, named after the project's `id` in `src/data/projects.ts`:

    projects/project-01/thumbnail.jpg   ← gallery preview (3:2, ~1200×800, WebP/JPG/PNG)
    projects/project-01/video.mp4       ← video projects (H.264 MP4)
    projects/project-02/image-01.jpg    ← photography projects (as many as you like)

Reference files as "/media/projects/<id>/<file>" in projects.ts.
Missing files are fine: the site shows a neutral placeholder.
