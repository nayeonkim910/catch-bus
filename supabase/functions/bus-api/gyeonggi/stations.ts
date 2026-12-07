import { BusApiError } from "../errors.ts";
import { requestGyeonggiApi } from "./client.ts";
import { gyeonggiEndpoints } from "./endpoints.ts";
import { normalizeStation, normalizeStationList } from "./normalize.ts";
import type { BusStationAroundListBody, BusStationListBody } from "./types.ts";

export async function getStationInfo(stationId: string) {
  const { response } = await requestGyeonggiApi<{ busStationInfo?: unknown }>(
    gyeonggiEndpoints.station.detail,
    { stationId },
  );

  if (String(response.msgHeader.resultCode) === "4") {
    throw new BusApiError(404, "NOT_FOUND", "The bus station was not found.");
  }

  const station = normalizeStation(response.msgBody?.busStationInfo);
  if (station.id !== stationId) {
    throw new BusApiError(
      502,
      "UPSTREAM_ERROR",
      "The returned station ID did not match the request.",
    );
  }

  return { station, updatedAt: response.msgHeader.queryTime };
}

export async function searchStations(keyword: string) {
  const result = await requestGyeonggiApi<BusStationListBody>(
    gyeonggiEndpoints.station.search,
    { keyword },
  );

  return {
    stations: normalizeStationList(
      result.response.msgBody?.busStationList,
    ),
    updatedAt: result.response.msgHeader.queryTime,
  };
}

export async function getNearbyStations(longitude: number, latitude: number) {
  const result = await requestGyeonggiApi<BusStationAroundListBody>(
    gyeonggiEndpoints.station.nearby,
    { x: longitude, y: latitude },
  );
  return {
    stations: normalizeStationList(
      result.response.msgBody?.busStationAroundList,
    ),
    updatedAt: result.response.msgHeader.queryTime,
  };
}
