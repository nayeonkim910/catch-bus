import type {
  BusArrival,
  BusStation,
  RouteInfo,
  RouteLinePoint,
  RouteStation,
  RouteSummary,
  VehicleLocation,
} from '@shared/types/bus';

type ApiResponse<T> = {
  data: T;
  meta: { updatedAt: string };
};

type ErrorResponse = {
  error?: {
    code?: string;
    message?: string;
  };
};

export class BusApiRequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function isNotFound(error: unknown) {
  return error instanceof BusApiRequestError && error.status === 404;
}

// 화면에는 앱이 쓴 한글 메시지만 노출한다(서버 원문 passthrough 금지). 구체 사유는 서버 로그가 담당.
export function getRequestErrorMessage(payload: ErrorResponse | null): string {
  switch (payload?.error?.code) {
    case 'UPSTREAM_ERROR':
      return '버스정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
    case 'CONFIGURATION_ERROR':
    case 'INTERNAL_ERROR':
      return '일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';
    // BAD_REQUEST / METHOD_NOT_ALLOWED / NOT_FOUND
    default:
      return '버스정보 요청에 실패했습니다.';
  }
}

const REQUEST_TIMEOUT_MS = 8_000;
export const REQUEST_TIMEOUT_MESSAGE =
  '버스정보 요청이 시간 내에 완료되지 않았습니다. 잠시 후 다시 시도해 주세요.';

// 타임아웃(AbortSignal.timeout)으로 끊긴 경우만 사용자용 Error로 바꾸고, 그 외는 null을 돌려준다.
// null이면 호출부는 원본 에러를 그대로 던진다. 즉 타임아웃만 메시지를 갈아끼우고,
// 취소(AbortError)·네트워크 실패 등은 정체를 왜곡하지 않고 그대로 흘려보낸다.
export function toTimeoutError(error: unknown): Error | null {
  if (error instanceof DOMException && error.name === 'TimeoutError') {
    return new Error(REQUEST_TIMEOUT_MESSAGE);
  }
  return null;
}

// env는 빌드 타임에 고정되므로 첫 요청에 한 번만 읽어 캐시한다. 매 요청마다 재계산하지 않는다.
// (최상위에서 즉시 호출하지 않는 이유: env 없는 환경에서 이 모듈을 import만 해도 throw나는 걸 피하기 위함)
let cachedApiConfig: { baseUrl: string; publishableKey: string } | null = null;

function getApiConfig() {
  if (cachedApiConfig) return cachedApiConfig;

  const baseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
  const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!baseUrl || !publishableKey) {
    throw new Error('Supabase API 환경변수가 설정되지 않았습니다.');
  }

  cachedApiConfig = { baseUrl, publishableKey };
  return cachedApiConfig;
}

async function requestBusApi<T>(
  action: string,
  params: Record<string, string>,
  signal?: AbortSignal,
): Promise<T> {
  const { baseUrl, publishableKey } = getApiConfig();
  const endpoint = new URL('/functions/v1/bus-api', baseUrl);
  endpoint.searchParams.set('action', action);

  for (const [key, value] of Object.entries(params)) {
    endpoint.searchParams.set(key, value);
  }

  const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const requestSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      headers: { apikey: publishableKey },
      signal: requestSignal,
    });
  } catch (error) {
    // 타임아웃이면 사용자용 메시지로 바꾸고, 그 외(취소·네트워크 실패 등)는 원본을 그대로 던진다.
    const timeoutError = toTimeoutError(error);
    if (timeoutError) throw timeoutError;
    throw error;
  }

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const errorPayload = payload as ErrorResponse | null;
    throw new BusApiRequestError(getRequestErrorMessage(errorPayload), response.status);
  }

  // 200인데 본문이 JSON이 아니면(프록시의 HTML 에러 페이지 등) payload가 null이다.
  // 여기서 막지 않으면 null이 T로 캐스팅되어 소비처에서 TypeError로 터진다.
  if (payload === null) {
    throw new Error('버스정보 응답을 해석하지 못했습니다.');
  }

  return payload as T;
}

export function searchStations(query: string, signal?: AbortSignal) {
  return requestBusApi<ApiResponse<{ stations: BusStation[] }>>(
    'search-stations',
    { query },
    signal,
  );
}

export function getStationArrivals(stationId: string, signal?: AbortSignal) {
  return requestBusApi<ApiResponse<{ arrivals: BusArrival[] }>>(
    'station-arrivals',
    { stationId },
    signal,
  );
}

export function getStationInfo(stationId: string, signal?: AbortSignal) {
  return requestBusApi<ApiResponse<{ station: BusStation }>>('station-info', { stationId }, signal);
}

export function getNearbyStations(latitude: number, longitude: number, signal?: AbortSignal) {
  return requestBusApi<ApiResponse<{ stations: BusStation[] }>>(
    'nearby-stations',
    { latitude: String(latitude), longitude: String(longitude) },
    signal,
  );
}

export function searchBusRoutes(query: string, signal?: AbortSignal) {
  return requestBusApi<ApiResponse<{ routes: RouteSummary[] }>>('search-routes', { query }, signal);
}

export function getRouteInfo(routeId: string, signal?: AbortSignal) {
  return requestBusApi<ApiResponse<{ route: RouteInfo | null }>>(
    'route-info',
    {
      routeId,
    },
    signal,
  );
}

export function getRouteStations(routeId: string, signal?: AbortSignal) {
  return requestBusApi<ApiResponse<{ stations: RouteStation[] }>>(
    'route-stations',
    { routeId },
    signal,
  );
}

export function getRouteLine(routeId: string, signal?: AbortSignal) {
  return requestBusApi<ApiResponse<{ points: RouteLinePoint[] }>>(
    'route-line',
    { routeId },
    signal,
  );
}

export function getBusLocations(routeId: string, signal?: AbortSignal) {
  return requestBusApi<ApiResponse<{ locations: VehicleLocation[] }>>(
    'bus-locations',
    { routeId },
    signal,
  );
}
