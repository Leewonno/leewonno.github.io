---
title: Wappalyzer는 네이버가 GA4를 쓴다는데, 정말일까?
date: 2026-12-02
description: Wappalyzer가 보여 준 기술 스택을 직접 검증해 보고, 결과에 나온 HTTP/3와 QUIC이 HTTP/2와 무엇이 다른지 정리한 이야기
tags: [Wappalyzer, Google Analytics, HTTP/3, QUIC, 네트워크, 프론트엔드]
draft: true
---

![Wappalyzer 로고](/blog/wappalyzer-http3/wappalyzer.png)

브라우저에서 `Wappalyzer`라는 확장 프로그램을 사용하면, 현재 접속한 웹사이트가 어떤 기술로 만들어졌는지 확인할 수 있다.

기존에는 `React Developer Tools`와 `Vue.js devtools`를 사용해서 "이 사이트는 리액트로 만들어졌구나", "Vue로 만들어졌구나" 정도만 파악했었다. 그런데 확장 프로그램 하나로 여러 기술 스택을 한 번에 정리해 보여준다니, 꽤 신세계처럼 느껴졌다.

## 웹사이트 기술 스택 확인하기

처음에는 내가 만든 사이트에서 이 확장 프로그램을 실행해봤다. 직접 만든 사이트인 만큼 어떤 기술을 사용했는지 알고 있었고, 확장 프로그램이 제대로 작동하는지 확인하기에 적합했기 때문이다.

![내가 만든 사이트에서 Wappalyzer를 실행한 결과. React, Next.js 16.1.4, Vercel, Supabase, Tailwind CSS 등이 표시된다](/blog/wappalyzer-http3/my-site.png)

확인 결과, 실제로 내가 사용한 기술과 일치했다. 자연스럽게 네이버나 구글처럼 자주 이용하는 사이트에서도 한번 실행해보고 싶어졌다. 대형 서비스들은 어떤 기술을 사용하고 있는지 궁금했기 때문이다.

![네이버 검색 페이지에서 Wappalyzer를 실행한 결과. Google Analytics GA4, HTTP/3, jQuery, Lodash 등이 표시된다](/blog/wappalyzer-http3/naver.png)

익숙한 이름도 보였고, 낯선 이름도 눈에 띄었다. 그런데 이 결과를 보면서 확장 프로그램에 대해 살짝 의문이 들었다.

## 네이버는 정말 GA4를 쓸까?

"네이버에는 자체 분석 서비스인 `네이버 애널리틱스`가 있는데, 굳이 GA4를 사용한다고?"

그래서 개발자 도구를 열어 직접 확인해봤다. 내 포트폴리오 사이트에서도 GA4를 사용하고 있기 때문에, 네이버도 GA4를 사용한다면 같은 코드를 찾을 수 있을 거라 생각했다.

하지만 소스 코드에서 GA4 스크립트를 찾을 수 없었고, 네트워크 탭에서 `www.google-analytics.com`으로 가는 요청도 없었다. 그렇다면 Wappalyzer는 무엇을 보고 GA4라고 판단한 걸까?

### Wappalyzer는 어떻게 기술을 알아낼까?

Wappalyzer는 사이트의 서버나 빌드 정보를 직접 알 수 있는 게 아니다. 페이지에 남아 있는 **흔적을 미리 정해 둔 패턴과 비교해서 추정**한다. 기술마다 어떤 흔적을 볼지 정의 파일에 적혀 있는데, Wappalyzer 저장소는 2023년에 비공개로 바뀌었고 지금은 커뮤니티가 이어서 관리하는 [webappanalyzer](https://github.com/enthec/webappanalyzer)에서 볼 수 있다.

Google Analytics의 정의를 열어 보니, 아래 중 하나만 맞아도 GA로 판단하고 있었다.

| 확인하는 곳 | 패턴 |
| --- | --- |
| 스크립트 주소 | `googletagmanager.com/gtag/js`, `google-analytics.com/analytics.js` 등 |
| 인라인 스크립트 | `gtag(... 'G-...')` 형태의 코드 → GA4 |
| 전역 변수 | `GoogleAnalyticsObject`, `gaGlobal` |
| 쿠키 | `_ga`, `_ga_*` → GA4 |

네이버 검색 페이지의 HTML에서 `gtag`, `googletagmanager`, `google-analytics`를 검색해 봤지만 하나도 나오지 않았다. 스크립트 쪽 흔적이 없다면 남은 건 **쿠키**다.

쿠키는 도메인 단위로 공유된다. `.naver.com` 도메인에 저장된 쿠키는 `search.naver.com`에서도 보인다. 즉, 내가 이전에 방문한 `naver.com` 하위의 어떤 서비스가 GA4를 쓰면서 `_ga_*` 쿠키를 `.naver.com`에 남겼다면, 검색 페이지가 GA4를 쓰지 않아도 Wappalyzer는 GA4라고 표시하게 된다.

> **TODO (직접 확인 후 이 블록을 결과로 바꾸기)**
> 1. 네이버 검색 페이지에서 개발자 도구 → Application → Cookies 에 `_ga`, `_ga_XXXX` 쿠키가 있는지, 있다면 Domain 이 `.naver.com` 인지 확인
> 2. 시크릿 창에서 네이버 검색 페이지만 열고 Wappalyzer 실행 → Google Analytics 가 사라지는지 확인
> 3. 결과에 따라 "쿠키 때문이었다" 또는 "쿠키도 아니었다, 그럼 남은 가능성은…" 으로 문단 작성 (스크린샷 있으면 좋음)

이번 일로 Wappalyzer의 결과는 **"이 기술을 쓴다"가 아니라 "이 기술의 흔적이 보인다"**로 읽어야 한다는 걸 알게 됐다. 도구가 알려 주는 결과는 출발점으로 삼고, 근거는 직접 확인하는 게 맞다.

## HTTP/3와 QUIC

결과에 나온 기술 스택들을 둘러보던 중 `HTTP/3`가 눈에 들어왔다. 학부 시절 네트워크 강의에서 한 번쯤 들어본 이름이지만, HTTP/2와 무엇이 다르냐고 물으면 선뜻 답이 나오지 않았다.

찾아보니 HTTP/2까지는 **TCP** 위에서 통신했지만, HTTP/3부터는 **UDP 기반의 QUIC** 프로토콜을 사용한다고 한다.

### HTTP/3는 왜 등장했을까?

HTTP/3가 풀고 싶었던 문제는 크게 두 가지다.

첫 번째는 **HOLB(Head-of-Line Blocking)** 다. HOLB란 앞의 데이터가 막히면 뒤의 데이터까지 함께 기다리게 되는 현상이다.

- **HTTP/1.1**에서는 하나의 연결에서 앞의 요청에 대한 응답을 받아야 다음 응답을 받을 수 있었다. 애플리케이션 계층에서 HOLB가 있었던 셈이다.
- **HTTP/2**는 하나의 연결 안에서 여러 요청을 스트림으로 나눠 동시에 주고받는 **멀티플렉싱**으로 이 문제를 해결했다.
- 하지만 HTTP/2의 스트림들은 결국 **하나의 TCP 연결** 위에 있다. TCP는 데이터의 순서를 보장해야 하기 때문에, 패킷 하나가 손실되면 그 패킷이 재전송될 때까지 다른 스트림의 데이터까지 모두 기다려야 한다. 애플리케이션 계층의 HOLB는 풀었지만, **TCP 계층의 HOLB**는 그대로 남은 것이다.

![HTTP/1.1과 HTTP/2에서는 패킷 하나가 손실되면 모든 데이터가 재전송을 기다리지만, HTTP/3에서는 손실된 패킷이 속한 스트림만 기다리는 모습](/blog/wappalyzer-http3/holb.png)
_- HTTP/2는 스트림을 섞어 보내도 TCP 때문에 모두 기다리고, HTTP/3는 손실된 스트림 B만 기다린다. (출처: TODO)_

두 번째는 **연결을 맺는 데 걸리는 시간**이다. TCP는 안정적인 연결을 위해 `3-way handshake`를 거치고, HTTPS 환경에서는 여기에 `TLS handshake`까지 추가된다. 요청 하나를 보내기도 전에 서버와 여러 번 왕복해야 하는 것이다.

### 왜 TCP를 고치지 않고 UDP 위에 새로 만들었을까?

TCP의 문제라면 TCP를 고치면 될 것 같은데, 현실적으로는 어렵다고 한다. TCP는 운영체제 커널에 구현되어 있고, 전 세계의 라우터와 방화벽 같은 중간 장비들도 TCP가 지금의 모습이라고 가정하고 동작한다. TCP를 바꾸려면 이 모든 것을 함께 바꿔야 한다.

반면 UDP는 거의 아무것도 하지 않는 단순한 프로토콜이라, 그 위에 원하는 기능을 직접 얹을 수 있다. 그래서 구글은 UDP 위에 **QUIC**이라는 새로운 프로토콜을 만들었다.

처음에는 **Quick UDP Internet Connections**의 약자였지만, IETF에서 표준화되면서 약어가 아닌 그냥 QUIC이라는 이름이 되었다. QUIC은 2021년 RFC 9000으로, QUIC 위에서 동작하는 HTTP/3는 2022년 RFC 9114로 표준이 되었다.

### UDP 기반인데 어떻게 신뢰성을 보장할까?

학부 시절에 UDP는 신뢰성을 보장하는 과정이 없어 빠르지만 불안정하고, TCP는 그런 과정이 있어 느리지만 안정적이라고 배웠다. 그렇다면 UDP 위의 QUIC은 어떻게 안정적인 통신을 보장할까?

QUIC은 UDP를 그대로 쓰는 것이 아니라, UDP 위에서 **재전송, 흐름 제어, 혼잡 제어** 같은 TCP의 기능을 직접 구현한다. 차이는 이 기능들이 커널이 아닌 **사용자 공간(user space)** 에 구현된다는 점이다. 덕분에 운영체제 업데이트를 기다리지 않고 브라우저나 서버 애플리케이션만 업데이트해도 프로토콜을 개선할 수 있다.

또 QUIC은 TLS 1.3을 프로토콜 안에 포함하고 있어서, 암호화되지 않은 QUIC 연결은 존재하지 않는다.

정리하면 HTTP/3가 빠른 이유는 "UDP라서"가 아니다. TCP의 구조적인 한계를 피하려고 UDP를 발판으로 삼았고, 그 위에서 연결 과정과 스트림 관리를 새로 설계했기 때문이다.

### HTTP/3가 HTTP/2보다 나은 점

1. **연결 시 지연 감소** : TCP와 TLS 1.3을 함께 쓰면 TCP 핸드셰이크와 TLS 핸드셰이크를 각각 거쳐야 해서, 요청을 보내기 전까지 최소 2 RTT가 걸린다. QUIC은 연결 수립과 TLS 1.3 핸드셰이크를 하나로 합쳐 1 RTT 만에 연결하고, 이전에 접속했던 서버라면 0-RTT로 첫 요청부터 데이터를 보낼 수 있다.
2. **HOLB 문제 해결** : QUIC은 스트림을 전송 계층에서 각각 독립적으로 관리한다. 패킷 하나가 손실되면 그 패킷이 속한 스트림만 재전송을 기다리고, 나머지 스트림은 계속 전달된다.
3. **사용자 IP가 바뀌어도 연결 유지** : TCP는 출발지 IP·포트와 목적지 IP·포트, 이 네 가지로 연결을 구분한다. 그래서 Wi-Fi에서 LTE로 바뀌는 것처럼 IP가 달라지면 연결을 처음부터 다시 맺어야 한다. QUIC은 IP 대신 **Connection ID**로 연결을 구분하기 때문에 네트워크가 바뀌어도 기존 연결을 그대로 이어 간다.

## 내 사이트는 HTTP/3를 쓰고 있을까?

GA4 때처럼 HTTP/3도 Wappalyzer가 어떻게 판단하는지 정의 파일을 확인해 봤다. 응답 헤더의 `Alt-Svc` 값에 `h3`가 들어 있으면 HTTP/3로 판단하고 있었다.

`Alt-Svc`는 서버가 "이 프로토콜로도 접속할 수 있다"고 브라우저에 알려 주는 헤더다. 브라우저는 처음에는 HTTP/2로 접속하고, 응답에서 `alt-svc: h3=":443"`을 본 뒤 다음 요청부터 HTTP/3로 갈아탄다. 그래서 Wappalyzer의 HTTP/3 표시는 정확히 말하면 **"서버가 HTTP/3를 지원한다고 알렸다"** 는 뜻이다.

터미널에서 몇몇 사이트의 응답 헤더를 확인해 봤다.

```bash
curl -sI https://search.naver.com | grep -i alt-svc
```

| 사이트 | 호스팅 | `alt-svc` |
| --- | --- | --- |
| 네이버 검색 | 자체 | `h3=":443"; ma=3600` |
| 구글 | 자체 | `h3=":443"; ma=2592000, ...` |
| Firebase Hosting 데모 사이트 | Firebase | `h3=":443"; ma=86400, ...` |
| nextjs.org | Vercel | `h3=":443"; ma=300` |
| vercel.com | Vercel | 없음 |
| 지금 이 블로그 | GitHub Pages | 없음 |

내가 배포한 사이트 중 Wappalyzer에 HTTP/3가 표시된 사이트는 모두 Firebase Hosting으로 배포한 사이트였고, 표시되지 않은 사이트는 Vercel로 배포한 사이트였다. 그래서 처음에는 "Vercel은 HTTP/3를 지원하지 않는구나" 하고 넘어갈 뻔했다. 그런데 같은 Vercel에서 호스팅하는 nextjs.org는 `h3`를 알리고 있었고, vercel.com은 알리지 않았다. 호스팅 서비스만으로 단정할 수는 없는 것이다.

> **TODO (직접 확인 후 이 블록을 결과로 바꾸기)**
> 1. 내 Firebase / Vercel 사이트에 위 `curl` 명령을 실행해 `alt-svc` 결과를 표에 추가
> 2. 개발자 도구 Network 탭 → 열 제목 우클릭 → Protocol 켜기 → 새로고침 두 번 해서 `h3` / `h2` 확인 (스크린샷)
> 3. Vercel 사이트에 `alt-svc` 가 없다면 왜 그런지 (요금제, 리전, 설정 등) 찾아본 내용 정리

참고로 지금 이 블로그는 GitHub Pages에 배포되어 있어서 아직 HTTP/2로 통신하고 있다.

## 마치며

확장 프로그램 하나를 설치해 본 것에서 시작했지만, 결과를 그대로 믿지 않고 하나씩 확인해 보니 생각보다 많은 걸 알게 됐다.

- Wappalyzer는 페이지에 남은 흔적을 패턴으로 비교해 기술을 **추정**하는 도구라서, 쿠키 하나로도 결과가 달라질 수 있다.
- HTTP/3 표시도 실제 연결 방식이 아니라 서버가 보낸 `Alt-Svc` 헤더를 보고 판단한다.
- HTTP/3는 TCP 계층에 남아 있던 HOLB와 연결 지연을 해결하려고, UDP 위에 QUIC이라는 새로운 전송 프로토콜을 만들어 사용한다.

학부 때 이름만 외웠던 개념을, 내가 매일 쓰는 사이트들을 들여다보며 다시 이해하게 된 경험이었다.

## 참고한 글들

- [RFC 9000: QUIC: A UDP-Based Multiplexed and Secure Transport](https://www.rfc-editor.org/rfc/rfc9000)
- [RFC 9114: HTTP/3](https://www.rfc-editor.org/rfc/rfc9114)
- [webappanalyzer: Wappalyzer 기술 정의 파일](https://github.com/enthec/webappanalyzer)
- [나무위키 : HTTP/3](https://namu.wiki/w/HTTP/3)
- [Inpa Dev : HTTP 3.0 소개 & 통신 기술 알아보기](https://inpa.tistory.com/entry/WEB-%F0%9F%8C%90-HTTP-30-%ED%86%B5%EC%8B%A0-%EA%B8%B0%EC%88%A0-%EC%9D%B4%EC%A0%9C%EB%8A%94-%ED%99%95%EC%8B%A4%ED%9E%88-%EC%9D%B4%ED%95%B4%ED%95%98%EC%9E%90)
- [whereami2048.log : QUIC 프로토콜이란? feat: HTTP / 3](https://velog.io/@whereami2048/%EA%B3%84%EC%B8%B5-%EB%B3%84-%EB%8C%80%ED%91%9C-%ED%94%84%EB%A1%9C%ED%86%A0%EC%BD%9C%EA%B3%BC-%EA%B5%AC%EC%84%B1-%EA%B8%B0%EA%B8%B0)
