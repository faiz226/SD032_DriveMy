/**
 * Shared Intl formatters. Building an Intl.DateTimeFormat or NumberFormat is slow (it loads locale data),
 * and charts format on every tick and animation frame, so each locale + options pair is built once.
 */
const dateCache = new Map<string, Intl.DateTimeFormat>();
const numberCache = new Map<string, Intl.NumberFormat>();

export function dateFormat(locale: string, options: Intl.DateTimeFormatOptions = {}): Intl.DateTimeFormat {
  const key = locale + JSON.stringify(options);
  let fmt = dateCache.get(key);
  if (!fmt) dateCache.set(key, (fmt = new Intl.DateTimeFormat(locale, options)));
  return fmt;
}

export function numberFormat(locale: string, options: Intl.NumberFormatOptions = {}): Intl.NumberFormat {
  const key = locale + JSON.stringify(options);
  let fmt = numberCache.get(key);
  if (!fmt) numberCache.set(key, (fmt = new Intl.NumberFormat(locale, options)));
  return fmt;
}
