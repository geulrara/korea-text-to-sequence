# Korea Text to Sequence

Figma에서 텍스트 또는 레이어를 선택한 뒤 한글, 원문자, 숫자 등의 시퀀스를 텍스트와 레이어명에 적용하는 플러그인입니다.

## Figma 공식 UI 구조 적용

이 버전은 Figma Developer Docs의 **Creating a User Interface** 및 **CSS Variables and Theming** 가이드에 맞춰 구성했습니다.

- `manifest.json`에 `"ui": "ui.html"` 지정
- `figma.showUI(__html__, { themeColors: true })` 사용
- UI → plugin: `parent.postMessage({ pluginMessage: ... }, '*')`
- plugin → UI: `figma.ui.postMessage(...)`
- `--figma-color-*` semantic token으로 라이트/다크 테마 자동 대응
- 텍스트 변경 전에 `figma.loadFontAsync()`로 사용 폰트 로드
- 선택 변경 시 UI의 선택 개수 및 적용 가능 상태 자동 갱신

공식 문서:
- https://developers.figma.com/docs/plugins/creating-ui/
- https://developers.figma.com/docs/plugins/css-variables/

## 지원 시퀀스

- 가나다: `가, 나, 다, 라, 마, 바, 사, 아, 자, 차, 카, 타, 파, 하`
- 한글 자음: `ㄱ, ㄴ, ㄷ, ㄹ, ㅁ, ㅂ, ㅅ, ㅇ, ㅈ, ㅊ, ㅋ, ㅌ, ㅍ, ㅎ`
- 기본 모음: `ㅏ, ㅑ, ㅓ, ㅕ, ㅗ, ㅛ, ㅜ, ㅠ, ㅡ, ㅣ`
- 전체 모음: 현대 한글 모음 21자
- 원문자 한글: `㉠, ㉡, ㉢, ... , ㉭`
- 원문자 영문: `ⓐ, ⓑ, ⓒ, ... , ⓩ`
- 원문자 숫자: `①, ②, ③, ... , ⑳`
  - 원문자 숫자와 영문은 폰트별 대체 글리프 크기 차이를 줄이기 위해 가능하면 `Noto Sans Symbols Regular`로 해당 문자 범위만 정규화합니다. 사용할 수 없는 환경에서는 기존 폰트를 유지합니다.
- 전체 한글 음절: Unicode `가(U+AC00)`부터 `힣(U+D7A3)`까지
- 숫자: `1, 2, 3...`
- 숫자 2자리: `01, 02, 03...`
- 숫자 3자리: `001, 002, 003...`
- 사용자 지정: 쉼표 또는 줄바꿈으로 직접 목록 입력

## 사용 방법

1. Figma에서 `텍스트` 또는 `레이어` 탭을 선택합니다.
2. 텍스트 탭에서는 텍스트 레이어를, 레이어 탭에서는 이름을 바꿀 레이어를 선택합니다.
3. `Plugins > Development > Import plugin from manifest...`를 선택합니다.
4. 이 폴더의 `manifest.json`을 선택합니다.
5. `Korea Text to Sequence`를 실행합니다.
6. 시퀀스 종류를 고릅니다. 숫자는 기본, 2자리, 3자리 형식을 지원합니다.
7. **적용 방식**을 선택합니다.
   - `텍스트 수정하기`: 원본 텍스트를 시퀀스로 변경하고 레이어 이름도 맞춥니다.
   - `텍스트 앞으로 추가하기`: 원본 텍스트를 유지하면서 앞에 별도 시퀀스 텍스트 레이어를 만듭니다.
   - `텍스트 뒤로 추가하기`: 원본 텍스트를 유지하면서 뒤에 별도 시퀀스 텍스트 레이어를 만듭니다.
   - `레이어명 수정하기`: 텍스트는 유지하고 레이어명을 시퀀스 값으로 바꿉니다.
   - `레이어명 앞으로 추가하기`: 접두사와 시퀀스 값을 기존 레이어명 앞에 붙입니다.
   - `레이어명 뒤로 추가하기`: 접미사와 시퀀스 값을 기존 레이어명 뒤에 붙입니다.
8. 필요하면 시작값, 증가값, 접두사, 접미사를 설정합니다. 자동으로 ` · ` 기호가 추가되지는 않습니다.
9. 적용 버튼을 클릭합니다.

`Cmd/Ctrl + Enter`로도 적용할 수 있습니다.

## 원본 유지 + Auto Layout 모드

`앞에 시퀀스 추가 · 원본 유지 + Auto Layout`을 선택하면 각 선택 텍스트마다 다음 구조를 자동 생성합니다.

```text
Auto Layout (Horizontal / Hug contents / gap 4px)
├─ 시퀀스 텍스트  ①
└─ 기존 텍스트    원본 문장
```

- 기존 텍스트의 `characters`와 기존 레이어 이름은 변경하지 않습니다.
- 시퀀스용 텍스트 레이어만 새로 생성합니다.
- 시퀀스 레이어는 항상 원본 텍스트 **앞쪽**에 배치합니다.
- 두 레이어를 가로 Auto Layout 프레임으로 묶습니다.
- Auto Layout의 `itemSpacing`은 **4px**입니다.
- 텍스트끼리 자연스럽게 정렬되도록 baseline 기준으로 맞춥니다.
- 시퀀스 시작값/증가값/반복 규칙은 기존 시퀀스 로직을 그대로 사용합니다.
- 원문자 숫자·영문은 가능한 경우 `Noto Sans Symbols Regular` 보정을 그대로 사용합니다.
- Figma 인스턴스 내부의 자식 레이어는 재부모화 제약 때문에 이 모드로 묶을 수 없습니다. 이 경우 인스턴스를 분리한 뒤 사용해야 합니다.

## 적용 순서

적용 순서는 **레이어 위치 · 위→아래**, **레이어 위치 · 아래→위**, **레이어 선택한 순서** 중에서 선택할 수 있습니다. 위치 기준은 같은 줄에서 왼쪽→오른쪽 순서로 적용합니다.

레이어명 앞뒤 추가도 별도 구분 기호 없이 입력한 접두사·접미사와 시퀀스 값을 그대로 연결합니다.

## 폰트 처리

Figma Plugin API 규칙에 따라 텍스트를 수정하기 전에 기존 텍스트에서 사용 중인 폰트를 먼저 로드합니다. 누락된 폰트가 있는 텍스트는 변경하지 않고 오류 메시지를 표시합니다.

## 빌드

이 폴더에서 `npm run build`를 실행하면 UI 스타일과 도움말이 `ui.html`에 포함됩니다. 플러그인의 실행 로직은 `code.js`에서 관리합니다. `npm run watch`는 TypeScript 예제를 검사합니다.

## 로컬 가이드

`npm run dev`를 실행한 뒤 [사용 가이드](http://127.0.0.1:5501/guide/) 또는 [버전 히스토리](http://127.0.0.1:5501/history/)를 엽니다. Windows PowerShell에서는 `npm.cmd run dev`를 사용할 수 있습니다.

## 공통 파일 구조

- `manifest.json`, `code.ts`, `code.js`, `ui.html` — Figma 진입점, TypeScript 예제 및 실제 실행 파일
- `index.html`, `guide/index.html`, `history/index.html` — 가이드 진입점, 사용 안내와 버전 히스토리
- `css/common.css` — 공통 색상, 글꼴, 간격, 컨트롤과 모션 토큰
- `css/guide.css`, `css/ui.css` — 공통 가이드 레이아웃과 플러그인 전용 레이아웃
- `build.cjs`, `dev-server.cjs` — 빌드 및 자동 새로고침을 지원하는 로컬 서버

각 플러그인은 개별 폴더에서 실행하고 배포할 수 있도록 같은 `common.css`와 `guide.css`를 포함합니다. 공통 스타일 변경 시 세 폴더에 함께 반영하세요. 가이드 모션은 시스템의 동작 줄이기 설정을 따릅니다.

## 플러그인 UI

Figma에서 실행되는 플러그인 화면은 `ui.html`을 기준으로 관리합니다. 버튼과 한 줄 입력칸은 공통 34px 높이를 사용합니다. 여러 줄 입력란은 내용을 편집할 공간을 유지합니다. [Figma 플러그인 UI 개발 문서](https://developers.figma.com/docs/plugins/creating-ui/)

## 버전 히스토리 작성 기준

- 현재 버전은 `package.json`의 `version`을 기준으로 `history/index.html`에 표시합니다. 버전이 바뀌면 현재 버전 표시를 갱신하고 기존 버전의 기록은 남깁니다.
- 사용자가 체감할 수 있는 기능 추가, 변경, 수정, 삭제를 기록합니다. 변경된 점을 쉬운 말로 설명하고, 사용 방법이 있다면 실제 화면에 표시되는 버튼이나 메뉴 이름으로 안내합니다.

## GitHub Pages

main 브랜치에 푸시하면 GitHub Actions가 사용 가이드와 버전 히스토리를 배포합니다. [사용 가이드](https://geulrara.github.io/korea-text-to-sequence/guide/) · [버전 히스토리](https://geulrara.github.io/korea-text-to-sequence/history/)

## manifest ID

현재 `manifest.json`에는 로컬 개발용 placeholder ID(`000000000000000000`)가 들어 있습니다. Community 배포 시 Figma가 발급한 실제 plugin ID로 교체해야 합니다.

## 시퀀스 반복 규칙

유한 시퀀스는 선택한 텍스트 수에 맞춰 자동으로 반복됩니다. 더 이상 시퀀스 범위 초과 오류가 발생하지 않습니다.

- 선택한 텍스트 수가 시퀀스 수보다 적으면 필요한 개수만 적용합니다.
- 선택한 텍스트 수가 시퀀스 수보다 많으면 마지막 항목 다음에 첫 항목부터 반복합니다.
- `시작`과 `증가` 때문에 시퀀스 끝을 넘어가도 자동으로 처음부터 순환합니다.
- 사용자 지정 목록도 동일하게 반복됩니다. 단, 항목은 최소 1개 이상 입력해야 합니다.
- 숫자 시퀀스는 무한히 증가하므로 반복하지 않습니다.
- 숫자 2자리와 3자리 시퀀스는 지정한 자리수로 표시하며, 자리수를 넘는 값은 자연스럽게 더 긴 숫자로 표시합니다.

예: 원문자 한글 14개에 텍스트 20개를 선택하면 `㉠ ... ㉭, ㉠ ... ㉥` 순서로 적용됩니다.

기본 설정은 `시작 1 / 증가 1`을 권장합니다.


---

Copyright © 2026 소중한네시간. All rights reserved.
