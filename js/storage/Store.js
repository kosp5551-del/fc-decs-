import { DataTree } from "./DataTree.js";

/**
 * 저장소의 공통 역할. 화면과 PlanRepository는 이 클래스만 알면 됩니다.
 * 이벤트: "change"(데이터 변경), "status"(연결 상태 변경)
 */
export class Store extends EventTarget {
  tree = new DataTree();
  /** local | connecting | online | offline */
  status = "connecting";

  /** 저장소를 열고 첫 데이터를 읽습니다. */
  connect() { throw new Error("connect()를 구현해야 합니다."); }

  /** 여러 경로를 한 번에 바꿉니다. 실패하면 예외를 던집니다. */
  async update(_changes) { throw new Error("update()를 구현해야 합니다."); }

  setStatus(status) {
    if (this.status === status) return;
    this.status = status;
    this.dispatchEvent(new Event("status"));
  }

  notify() { this.dispatchEvent(new Event("change")); }
}
