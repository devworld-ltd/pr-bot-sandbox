// 할 일 목록. 메모리에만 두며 서버를 다시 켜면 비워진다.
export class Todos {
  #items = [];
  #next = 1;

  list() {
    return this.#items.map((t) => ({ ...t }));
  }

  /** 제목이 비었거나 100자를 넘으면 null */
  add(title) {
    const text = typeof title === "string" ? title.trim() : "";
    if (!text || text.length > 100) return null;
    const item = { id: this.#next++, title: text };
    this.#items.push(item);
    return { ...item };
  }
}
