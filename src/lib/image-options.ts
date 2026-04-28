export const IMAGE_SIZES = [
  "auto",
  "1:1",
  "3:2",
  "2:3",
  "4:3",
  "3:4",
  "5:4",
  "4:5",
  "16:9",
  "9:16",
  "2:1",
  "1:2",
  "21:9",
  "9:21",
] as const;

export const IMAGE_RESOLUTIONS = ["1k", "2k", "4k"] as const;

export const FOUR_K_SUPPORTED_SIZES = [
  "16:9",
  "9:16",
  "2:1",
  "1:2",
  "21:9",
  "9:21",
] as const;

export type ImageSize = (typeof IMAGE_SIZES)[number];
export type ImageResolution = (typeof IMAGE_RESOLUTIONS)[number];

export function isImageSize(value: string): value is ImageSize {
  return IMAGE_SIZES.includes(value as ImageSize);
}

export function isImageResolution(value: string): value is ImageResolution {
  return IMAGE_RESOLUTIONS.includes(value as ImageResolution);
}

export function isUnsupported4kSize(size: ImageSize, resolution: ImageResolution) {
  return (
    resolution === "4k" &&
    !FOUR_K_SUPPORTED_SIZES.includes(size as (typeof FOUR_K_SUPPORTED_SIZES)[number])
  );
}
