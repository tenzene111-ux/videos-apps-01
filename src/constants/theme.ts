export const colors = {
  background: '#000000',
  surface: '#121212',
  surfaceAlt: '#1c1c1e',
  border: '#2a2a2c',
  text: '#ffffff',
  textDim: '#a8a8a8',
  accent: '#fe2c55',
  accentAlt: '#25f4ee',
  online: '#2ecc71',
};

export const filterPresets: { key: string; label: string; overlay?: string; opacity?: number }[] = [
  { key: 'normal', label: 'Normal' },
  { key: 'vivid', label: 'Vivid', overlay: '#ff5f6d', opacity: 0.08 },
  { key: 'mono', label: 'B&W', overlay: '#000000', opacity: 0 },
  { key: 'warm', label: 'Warm', overlay: '#ff9a3c', opacity: 0.12 },
  { key: 'cool', label: 'Cool', overlay: '#3ca7ff', opacity: 0.12 },
  { key: 'vintage', label: 'Vintage', overlay: '#b08968', opacity: 0.18 },
];
