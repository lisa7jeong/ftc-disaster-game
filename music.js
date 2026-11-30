// music.js - 배경음악: 유튜브 플레이어를 화면에 보이게 두고, 처음 클릭할 때 재생을 시작한다.
// 유튜브 정책: 플레이어를 숨기거나 소리만 분리하지 않고, 최소 200x200px로 보여 주며,
// 플레이어가 절반 이상 보일 때만 자동으로 재생한다.

const BGM_VIDEO_ID = 'sFVNzPf0vBw'; // 배경음악 영상 ID. 영상이 삭제되거나 임베드가 막히면 여기만 바꾼다.
const BGM_VOLUME = 30;              // 시작 볼륨 (0~100)
const BGM_NOTE = '♪ BGM · Lobotomy Corporation OST Neutral 1-4 (YouTube)';

let bgmPlayer = null;   // 유튜브 플레이어 객체 (API가 준비되면 생긴다)
let bgmReady = false;   // 플레이어가 준비되었는가
let bgmWanted = false;  // 사용자가 이미 한 번 조작했는가 (이후부터 재생할 수 있다)

function bgmCaption(text) {
  document.getElementById('bgm_caption').textContent = text;
}

// 플레이어가 화면에 절반 이상 보이는가 (rect는 getBoundingClientRect 결과)
function bgmVisibleEnough(rect, viewW, viewH) {
  const w = Math.min(rect.right, viewW) - Math.max(rect.left, 0);
  const h = Math.min(rect.bottom, viewH) - Math.max(rect.top, 0);
  if (w <= 0 || h <= 0) return false;
  return (w * h) / (rect.width * rect.height) > 0.5;
}

function tryStartBgm() {
  if (!bgmReady || !bgmWanted) return;
  const frame = document.getElementById('bgm_frame');
  if (!bgmVisibleEnough(frame.getBoundingClientRect(), window.innerWidth, window.innerHeight)) {
    bgmCaption(BGM_NOTE + ' · 플레이어가 화면에 보이지 않아 자동 재생하지 않았어요. 직접 재생해 주세요.');
    return;
  }
  bgmPlayer.setVolume(BGM_VOLUME);
  bgmPlayer.playVideo();
}

// 브라우저는 사용자가 조작하기 전의 소리 재생을 막으므로, 첫 클릭이나 키 입력 때 시작한다
function onFirstInteraction() {
  document.removeEventListener('pointerdown', onFirstInteraction, true);
  document.removeEventListener('keydown', onFirstInteraction, true);
  bgmWanted = true;
  tryStartBgm();
}

function initBgm() {
  // 소리 재생을 허용(allow)하는 iframe을 직접 만들고, API는 이 iframe에 연결한다
  const f = document.createElement('iframe');
  f.id = 'bgm_frame';
  f.title = '배경음악 (YouTube)';
  f.allow = 'autoplay; encrypted-media; picture-in-picture';
  f.src = 'https://www.youtube.com/embed/' + BGM_VIDEO_ID + '?enablejsapi=1&playsinline=1&rel=0&loop=1' +
    '&playlist=' + BGM_VIDEO_ID + '&origin=' + encodeURIComponent(window.location.origin);
  document.getElementById('bgm_slot').appendChild(f);

  document.addEventListener('pointerdown', onFirstInteraction, true);
  document.addEventListener('keydown', onFirstInteraction, true);

  window.onYouTubeIframeAPIReady = function () {
    bgmPlayer = new YT.Player('bgm_frame', {
      events: {
        onReady: () => {
          bgmReady = true;
          bgmPlayer.setVolume(BGM_VOLUME);
          tryStartBgm();
        },
        onError: () => bgmCaption('음악을 재생할 수 없어요. (영상이 삭제되었거나 임베드가 막혔을 수 있어요)')
      }
    });
  };
  const s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = () => bgmCaption('음악 플레이어를 불러오지 못했어요. (인터넷 연결을 확인해 주세요)');
  document.head.appendChild(s);
}

initBgm();
