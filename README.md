# ssoolee.github.io

직접 만들어 Firebase에 올린 웹앱 서비스를 소개하는 정적 사이트입니다.
→ https://ssoolee.github.io

## 구조

| 파일 | 역할 |
|---|---|
| `data/projects.json` | **직접 고치는 곳.** 사이트 문구, 분류, 프로젝트별 한글 소제목·설명·기능·스택 |
| `data/repos.json` | GitHub에서 자동으로 받은 별·언어·갱신일 (빌드할 때마다 덮어씀) |
| `scripts/build.mjs` | 두 파일을 합쳐 `dist/index.html` 생성 (의존성 없음, Node 18+) |
| `assets/` | 스타일과 스크립트 |
| `assets/ferry.js` | 첫 화면 호수의 양평환경선 3D 모형. 자동 투어에서 평안이가 이 배를 타고 프로젝트 집을 차례로 들릅니다(Page Down 다음 · Page Up 이전 · Esc 끝내기). |
| `assets/planes.js` | 뒷산 위를 서로 반대쪽에서 날아와 엇갈리는 노란색·파란색 경비행기 두 대와, 각각 뒤에 매달려 펄럭이는 「축 AI경진대회 우수상」·「축 지식on연구동아리 최우수상!」 현수막. 1분에 한 번 산 너머 큰 고양이가 앞발로 노란 비행기를 툭 친다(`tour.js` 의 `giantSwipe`). |
| `assets/airshow.js` | 에어쇼. 90초마다 곡예 비행기 세 대가 빨강·노랑·파랑 연기를 뿜으며 나란히 루프와 배럴 롤을 돌고, 두 대가 하늘에 빨간 하트를 그리면 남은 한 대가 하트를 꿰뚫는 파란 큐피드 화살을 긋는다. |
| `assets/drones.js` | 야간 모드 드론쇼. 밤이 되면 비행기 대신 드론 50대가 떠올라 빛 커튼 → 두근거리는 하트 → 도는 별 → 무지개 고리를 만들고 내려앉는다(75초마다). 위쪽 🌙/☀️ 단추로 야간 모드를 켜고 끄며, 고른 값은 브라우저에 기억된다. |
| `.github/workflows/pages.yml` | 푸시할 때와 매일 06:00(KST)에 빌드·배포 |

## 규칙

- 소개 목록은 `data/projects.json`의 `projects`만 기준입니다(비공개 저장소여도 나옵니다). 새 서비스는 여기에 직접 추가하세요.
- `repo`가 공개 저장소 이름과 같으면 언어·별·GitHub 링크가 붙고, 아니면 생략됩니다.
- `featured: true` 는 맨 위로, `retired: true` 는 “운영 중지”로 표시하고 열기 링크를 숨깁니다.
- 열기 링크는 `url` → 저장소 Homepage → GitHub Pages 주소 순으로 고릅니다.

## 로컬에서 보기

```bash
node scripts/build.mjs            # GitHub 조회 후 생성 (GITHUB_TOKEN 있으면 사용)
node scripts/build.mjs --offline  # 저장된 data/repos.json 으로만 생성
npx serve dist                    # 또는 python -m http.server -d dist
```
