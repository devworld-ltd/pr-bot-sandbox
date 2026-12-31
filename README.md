# pr-bot-sandbox

PR을 만드는 봇의 동작을 확인하는 시험용 저장소입니다. 브랜치와 PR은 언제든 지워질 수 있습니다.

## 할 일 API

의존성 없이 Node.js 22 이상에서 돕니다. 자료는 메모리에만 둡니다.

| 요청 | 결과 |
|---|---|
| `GET /health` | `200 {"ok":true}` |
| `GET /todos` | `200 {"items":[{"id":1,"title":"…","done":false}]}` |
| `POST /todos` `{"title":"…"}` | `201 {"id":1,"title":"…","done":false}`. 제목은 1~100자이고, 아니면 `400 {"error":"…"}` |
| `POST /todos/{id}/complete` | 완료로 표시하고 `200 {"id":1,"title":"…","done":true}`. 없는 번호면 `404 {"error":"…"}` |
| `POST /todos/{id}/reopen` | 완료를 되돌리고 `200 {"id":1,"title":"…","done":false}`. 없는 번호면 `404 {"error":"…"}` |

## 명령

- `npm start`: 서버를 켭니다. 포트는 환경 변수 `PORT`이고 기본은 3000입니다.
- `npm test`: 단위 시험 `tests/unit/**/*.test.mjs`
- `npm run test:e2e`: 켜 둔 서버(`http://127.0.0.1:$PORT`)에 HTTP로 요청하는 시험 `tests/e2e/**/*.test.mjs`

## 약속

- 패키지를 추가하지 않습니다. 시험은 `node:test`와 `node:assert`만 씁니다.
- 목록을 다루는 코드는 `src/todos.mjs`, HTTP 처리는 `src/server.mjs`에 둡니다.
- API가 바뀌면 이 문서의 표도 고칩니다.
