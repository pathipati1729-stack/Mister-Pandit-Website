/** Which list a day of the calendar belongs to. Used by the build and by the festival page. */
export function festivalGroup(id) {
  if (/ekadashi/.test(id)) return /tholi|vaikuntha|mukkoti/.test(id) ? "main" : "ekadashi";
  if (/^(purnima|amavasya)$/.test(id)) return "moon";
  if (/pradosh|masa-shivaratri|sankashta/.test(id)) return "shiva";
  if (/sankranti/.test(id)) return /makara/.test(id) ? "main" : "sankranti";
  return "main";
}
