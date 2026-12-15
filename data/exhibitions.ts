import type { ExhibitionSettings, ProjectType } from "@/types/project";

/**
 * Settings for each exhibition page (/videos and /photos).
 *
 * `entranceImage`: the photo behind the Photos entrance. Point it at any
 * file in public/, e.g. "/media/projects/project-04/image-02.jpg". Left
 * unset, the first photograph in the exhibition is used.
 */
export const exhibitions: Record<ProjectType, ExhibitionSettings> = {
  video: {},
  photos: {
    entranceImage: undefined,
  },
};
