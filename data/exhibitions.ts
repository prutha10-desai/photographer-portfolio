import type { ExhibitionSettings, ProjectType } from "@/types/project";

/**
 * Settings for each exhibition page (/videos and /photography).
 *
 * `entranceImage`: the photo behind the Photography entrance. Point it at any
 * file in public/, e.g. "/media/projects/project-04/image-02.jpg". Left
 * unset, the first photograph in the exhibition is used.
 */
export const exhibitions: Record<ProjectType, ExhibitionSettings> = {
  video: {},
  photography: {
    entranceImage: undefined,
  },
};
