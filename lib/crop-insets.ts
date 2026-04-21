import type { CropInsetDescriptor, DetectionBox } from "@/lib/types";

export const CROP_INSET_LEFT = 26;
export const CROP_INSET_TOP = 96;
export const CROP_INSET_WIDTH = 140;
export const CROP_INSET_GAP = 36;

export function getCropInsetDescriptors(
  boxes: DetectionBox[]
): CropInsetDescriptor[] {
  let currentY = CROP_INSET_TOP;

  return boxes
    .filter((box) => box.visible)
    .map((box) => {
      const height = CROP_INSET_WIDTH;
      const y = currentY;
      currentY += height + CROP_INSET_GAP;

      return {
        id: box.id,
        label: box.label,
        code: box.code,
        frame: {
          x: CROP_INSET_LEFT,
          y,
          width: CROP_INSET_WIDTH,
          height,
          connectorX: CROP_INSET_LEFT + CROP_INSET_WIDTH,
          connectorY: y + height / 2,
        },
      };
    });
}
