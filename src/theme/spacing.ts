export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 56,
} as const;

/**
 * Escala de radios de la app. Antes había 10 valores sueltos (6, 9, 10, 11, 12,
 * 14, 16, 18, 28, 999); ahora todo mapea a estos seis.
 */
export const radius = {
  xs: 6,    // badges, checkboxes
  sm: 12,   // inputs, chips cuadrados, tiles de icono, celdas del calendario
  md: 14,   // botones, tarjetas internas, banners
  lg: 18,   // cards
  xl: 28,   // bottom sheets
  full: 999, // pills
} as const;
