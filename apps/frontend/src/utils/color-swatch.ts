const COLOR_SWATCH_MAP: Record<string, string> = {
  black: '#1C1C1C',
  'matte black': '#1C1C1C',
  charcoal: '#3E3E3C',
  'dark charcoal': '#252525',
  graphite: '#4A4A48',
  slate: '#5D666F',
  grey: '#9E9E9C',
  gray: '#9E9E9C',
  'heather grey': '#A5A4A0',
  'light heather': '#D4D6D9',
  ash: '#B9B7B1',
  silver: '#C8C6C2',
  white: '#FFFFFF',
  'crisp white': '#FFFFFF',
  'off white': '#F7F5F0',
  ivory: '#F3EFE6',
  cream: '#EFEAE0',
  'warm cream': '#EFEAE0',
  ecru: '#E7E1D3',
  oatmeal: '#DDD4C3',
  sand: '#D6CBB8',
  'warm sand': '#D6CBB8',
  beige: '#D2C5B0',
  stone: '#C6BEB1',
  khaki: '#B7AA92',
  taupe: '#9B8F80',
  camel: '#B58D63',
  tan: '#BA946C',
  brown: '#6B4C3B',
  espresso: '#4E3629',
  'espresso brown': '#4E3629',
  chocolate: '#4A3124',
  olive: '#68745E',
  'muted olive': '#68745E',
  sage: '#8E9B84',
  moss: '#55614B',
  forest: '#334234',
  navy: '#1B263B',
  'midnight navy': '#1B263B',
  indigo: '#283655',
  denim: '#4A6382',
  blue: '#3A5878',
  burgundy: '#5C262E',
  wine: '#6A2E35',
  terracotta: '#A96149',
  rust: '#9C4D36',
  tortoise: '#63412C',
};

export function resolveColorHex(colorName: string | null | undefined): string {
  if (!colorName) return '#DDD9D1';
  const normalized = colorName.trim().toLowerCase();
  if (/^#[0-9a-f]{3,6}$/i.test(normalized)) {
    return normalized;
  }
  if (COLOR_SWATCH_MAP[normalized]) {
    return COLOR_SWATCH_MAP[normalized];
  }
  for (const [key, hex] of Object.entries(COLOR_SWATCH_MAP)) {
    if (normalized.includes(key)) {
      return hex;
    }
  }
  return '#C8C6C2';
}
