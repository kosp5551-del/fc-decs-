const FORBIDDEN = new Set(["__proto__", "prototype", "constructor"]);

/** "a/b/c" 경로로 읽고 쓰는 JSON 트리. null을 쓰면 삭제됩니다. */
export class DataTree {
  #root;

  constructor(root = {}) {
    this.#root = DataTree.#isObject(root) ? root : {};
  }

  static #isObject(value) { return value !== null && typeof value === "object" && !Array.isArray(value); }

  static #split(path) {
    const keys = path.split("/").filter(Boolean);
    if (keys.some((key) => FORBIDDEN.has(key))) throw new TypeError(`쓸 수 없는 경로: ${path}`);
    return keys;
  }

  get(path) {
    let node = this.#root;
    for (const key of DataTree.#split(path)) {
      if (!DataTree.#isObject(node) || !Object.hasOwn(node, key)) return undefined;
      node = node[key];
    }
    return node;
  }

  set(path, value) {
    const keys = DataTree.#split(path);
    if (keys.length === 0) {
      this.#root = DataTree.#isObject(value) ? value : {};
      return;
    }
    const last = keys.pop();
    let node = this.#root;
    for (const key of keys) {
      if (!Object.hasOwn(node, key) || !DataTree.#isObject(node[key])) {
        if (value === null) return;
        node[key] = {};
      }
      node = node[key];
    }
    if (value === null) delete node[last];
    else node[last] = value;
  }

  patch(changes, base = "") {
    for (const [path, value] of Object.entries(changes)) this.set(`${base}/${path}`, value);
  }

  toJSON() { return this.#root; }
}
