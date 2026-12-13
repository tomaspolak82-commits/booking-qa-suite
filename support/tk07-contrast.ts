// The contrast of two colours by the WCAG formula (relative luminance, ratio (L1 + 0.05) / (L2 + 0.05)), computed in the test from the
// colours the browser reports for the elements (TC-07-66, 67, 93). A colour is [red, green, blue, alpha], each 0 to 255.
export type Rgba = [number, number, number, number];
export type Rgb = [number, number, number];

const WHITE: Rgb = [255, 255, 255];

// Puts one colour with its alpha over an opaque one.
export function over(top: Rgba, below: Rgb): Rgb {
  const alpha = top[3] / 255;
  return [0, 1, 2].map((i) => top[i] * alpha + below[i] * (1 - alpha)) as Rgb;
}

// The colour the eye sees where the layers lie one over another (the first is the lowest); the ground under all of them is white.
export function composeLayers(layers: Rgba[]): Rgb {
  return layers.reduce<Rgb>((below, layer) => over(layer, below), WHITE);
}

function channel(value: number): number {
  const scaled = value / 255;
  return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
}

export function luminance(colour: Rgb): number {
  return 0.2126 * channel(colour[0]) + 0.7152 * channel(colour[1]) + 0.0722 * channel(colour[2]);
}

export function contrastRatio(first: Rgb, second: Rgb): number {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

// A text, a border or an outline `colour` (it may be translucent) lying on `layers`: the ratio between it and the colour under it.
export function ratioOnLayers(colour: Rgba, layers: Rgba[]): number {
  const ground = composeLayers(layers);
  return contrastRatio(over(colour, ground), ground);
}

// "Large text" of WCAG: from 24 px, or from 18.66 px (14 pt) when bold (weight 700 and more).
export const isLargeText = (fontPx: number, weight: number): boolean => fontPx >= 24 || (fontPx >= 18.66 && weight >= 700);

export const round2 = (value: number): number => Math.round(value * 100) / 100;
