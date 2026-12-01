// A new bundle version can be imported into a page that already runs an older
// one; defining an element twice would throw.

export function define(name, constructor) {
  if (!customElements.get(name)) customElements.define(name, constructor);
}
