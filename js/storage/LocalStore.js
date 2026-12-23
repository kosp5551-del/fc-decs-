import { Store } from "./Store.js";
import { DataTree } from "./DataTree.js";

/** 이 브라우저에만 저장합니다. 다른 사람과 공유되지 않습니다. */
export class LocalStore extends Store {
  static KEY = "fcdecs.plan.v1";
  #storage;

  constructor(storage = globalThis.localStorage) {
    super();
    this.#storage = storage;
  }

  connect() {
    this.tree = this.#read();
    globalThis.addEventListener?.("storage", (event) => {
      if (event.key !== LocalStore.KEY && event.key !== null) return;
      this.tree = this.#read();
      this.notify();
    });
    this.setStatus("local");
    this.notify();
  }

  async update(changes) {
    const next = this.#read(); // 다른 탭이 먼저 저장했을 수 있어 다시 읽습니다.
    next.patch(changes);
    this.#storage.setItem(LocalStore.KEY, JSON.stringify(next));
    this.tree = next;
    this.notify();
  }

  #read() {
    const saved = this.#storage.getItem(LocalStore.KEY);
    if (!saved) return new DataTree();
    try {
      return new DataTree(JSON.parse(saved));
    } catch {
      this.#storage.setItem(`${LocalStore.KEY}.broken`, saved); // 깨진 데이터도 버리지 않고 보관
      return new DataTree();
    }
  }
}
