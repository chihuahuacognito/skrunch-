/** An image search for an exercise, for the library entries that ship without photos. */
export function imageSearchUrl(name: string): string {
  return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`${name} exercise`)}`;
}
