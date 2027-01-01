/** Looks up an element that index.html must contain, and checks its type. */
export function byId<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) throw new Error(`index.html: missing #${id} (${type.name})`);
  return element;
}
