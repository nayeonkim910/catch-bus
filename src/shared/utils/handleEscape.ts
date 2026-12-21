export function handleEscape(event: KeyboardEvent, onEscape: () => void) {
  if (
    event.key !== 'Escape' ||
    event.defaultPrevented ||
    event.isComposing ||
    // 조합 종료 직후에는 isComposing이 false여도 IME가 처리한 키는 229일 수 있다.
    event.keyCode === 229
  ) {
    return;
  }
  event.preventDefault();
  if (!event.repeat) onEscape();
}
