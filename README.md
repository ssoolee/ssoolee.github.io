# ssoolee.github.io

GitHub 공개 저장소를 프로젝트 목록 페이지로 보여주는 정적 사이트입니다.
→ https://ssoolee.github.io

## 구조

| 파일 | 역할 |
|---|---|
| `data/projects.json` | **직접 고치는 곳.** 사이트 문구, 분류, 프로젝트별 한글 소제목·설명·기능·스택 |
| `data/repos.json` | GitHub에서 자동으로 받은 별·언어·갱신일 (빌드할 때마다 덮어씀) |
| `scripts/build.mjs` | 두 파일을 합쳐 `dist/index.html` 생성 (의존성 없음, Node 18+) |
| `assets/` | 스타일과 스크립트 |
| `.github/workflows/pages.yml` | 푸시할 때와 매일 06:00(KST)에 빌드·배포 |

## 규칙

- 공개 저장소만 나옵니다. 비공개·포크 저장소와 `site.exclude`에 적은 저장소는 빠집니다.
- `projects.json`에 없는 새 공개 저장소는 GitHub 설명을 그대로 써서 목록 끝에 자동으로 붙습니다.
- `featured: true` 는 맨 위로, `retired: true` 는 “운영 중지”로 표시하고 열기 링크를 숨깁니다.
- 열기 링크는 `url` → 저장소 Homepage → GitHub Pages 주소 순으로 고릅니다.
- `noOpen: true` 는 저장소에 주소가 생겨도 열기 링크를 만들지 않고 GitHub 링크만 둡니다.

## 로컬에서 보기

```bash
node scripts/build.mjs            # GitHub 조회 후 생성 (GITHUB_TOKEN 있으면 사용)
node scripts/build.mjs --offline  # 저장된 data/repos.json 으로만 생성
npx serve dist                    # 또는 python -m http.server -d dist
```
