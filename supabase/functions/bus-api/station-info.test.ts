import assert from "node:assert/strict";
import { BusApiError } from "./errors.ts";
import { handleBusApiRequest } from "./routes.ts";

Deno.test("station-info: 정류장 ID로 기본정보를 조회하고 조회 결과 없음은 404로 처리한다", async (t) => {
  const stationId = "233001450";
  const updatedAt = "2026-12-02 09:00:00.000";
  const request = () =>
    new Request(
      `https://example.test/bus-api?action=station-info&stationId=${stationId}`,
    );
  const originalFetch = globalThis.fetch;
  const originalEnvGet = Deno.env.get;

  try {
    Deno.env.get = (key) =>
      key === "GYEONGGI_BUS_API_KEY" ? "test-key" : undefined;

    await t.step(
      "요청한 정류장의 이름과 공백을 제거한 정류소 번호, 지도 좌표를 반환한다",
      async () => {
        globalThis.fetch = (input) => {
          const url = new URL(String(input));
          assert.equal(
            url.pathname,
            "/6410000/busstationservice/v2/busStationInfov2",
          );
          assert.equal(url.searchParams.get("stationId"), stationId);
          return Promise.resolve(Response.json({
            response: {
              msgHeader: {
                resultCode: 0,
                resultMessage: "",
                queryTime: updatedAt,
              },
              msgBody: {
                busStationInfo: {
                  stationId: Number(stationId),
                  stationName: "가상정류장",
                  regionName: "수원",
                  mobileNo: " 20244",
                  centerYn: "N",
                  x: 127.01,
                  y: 37.26,
                },
              },
            },
          }));
        };

        const response = await handleBusApiRequest(request());
        assert.equal(response.status, 200);
        const { station } = (await response.json()).data;
        assert.equal(station.id, stationId);
        assert.equal(station.name, "가상정류장");
        assert.equal(station.mobileNo, "20244");
        assert.equal(station.latitude, 37.26);
        assert.equal(station.longitude, 127.01);
      },
    );

    await t.step(
      "조회 결과 없음(4)을 NOT_FOUND(404)로 처리한다",
      async () => {
        globalThis.fetch = () =>
          Promise.resolve(Response.json({
            response: {
              msgHeader: {
                resultCode: 4,
                resultMessage: "",
                queryTime: updatedAt,
              },
            },
          }));

        await assert.rejects(
          () => handleBusApiRequest(request()),
          (error: unknown) =>
            error instanceof BusApiError && error.status === 404 &&
            error.code === "NOT_FOUND",
        );
      },
    );
  } finally {
    globalThis.fetch = originalFetch;
    Deno.env.get = originalEnvGet;
  }
});
