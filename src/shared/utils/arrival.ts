export function formatArrivalTime(seconds: number | null) {
  if (seconds === null) return '정보 없음';
  if (seconds < 60) return '곧 도착';
  return `${Math.ceil(seconds / 60)}분 후`;
}

const timeFormatter = new Intl.DateTimeFormat('ko-KR', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function formatUpdatedTime(timestamp: number) {
  if (timestamp) return timeFormatter.format(timestamp);
}
