import { Store } from "./Store.js";
import { DataTree } from "./DataTree.js";

/** Firebase Realtime Database에 REST로 저장하고, 변경을 실시간으로 받습니다. */
export class FirebaseStore extends Store {
  static TIMEOUT_MS = 10_000;
  #url;
  #source = null;

  constructor(databaseUrl, room) {
    super();
    this.#url = `${databaseUrl.replace(/\/+$/, "")}/rooms/${encodeURIComponent(room)}.json`;
  }

  connect() {
    this.#source?.close();
    const source = new EventSource(this.#url);
    this.#source = source;
    source.addEventListener("put", (event) => this.#receive(event, (path, data) => this.tree.set(path, data)));
    source.addEventListener("patch", (event) => this.#receive(event, (path, data) => this.tree.patch(data, path)));
    source.addEventListener("cancel", () => {
      source.close();
      this.setStatus("offline");
    });
    source.onerror = () => {
      this.setStatus("offline");
      // CLOSED면 브라우저가 스스로 재연결하지 않습니다.
      if (source.readyState === EventSource.CLOSED) setTimeout(() => this.connect(), FirebaseStore.TIMEOUT_MS);
    };
  }

  async update(changes) {
    const response = await fetch(this.#url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
      signal: AbortSignal.timeout(FirebaseStore.TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`저장소가 요청을 거절했습니다. (${response.status})`);
    this.tree.patch(changes);
    this.notify();
  }

  #receive(event, apply) {
    const { path, data } = JSON.parse(event.data);
    if (path === "/" && event.type === "put") this.tree = new DataTree(data ?? {});
    else apply(path, data);
    this.setStatus("online");
    this.notify();
  }
}
