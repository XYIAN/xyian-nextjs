/**
 * A code as somebody typed it, made even: no spaces or dashes, capitals, and the letters that look like
 * digits read as the digits. The server and the browser use this one, so that both take the same typing
 * for the same code.
 */
export const tidyCode = (typed: string): string => typed.replace(/[\s-]/g, '').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1');
