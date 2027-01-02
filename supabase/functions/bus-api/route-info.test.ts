import assert from "node:assert/strict";
import { BusApiError } from "./errors.ts";
import { handleBusApiRequest } from "./routes.ts";

Deno.test("route-info: 공공 API가 결과 없음(4)을 보내면 NOT_FOUND(404)로 처리한다", async () => {
  const routeId = "2002222";
  const originalFetch = globalThis.fetch;
  const originalEnvGet = Deno.env.get;

  try {
    Deno.env.get = (key) =>
      key === "GYEONGGI_BUS_API_KEY" ? "test-key" : undefined;
    globalThis.fetch = (input) => {
      const url = new URL(String(input));
      assert.equal(
        url.pathname,
        "/6410000/busrouteservice/v2/getBusRouteInfoItemv2",
      );
      assert.equal(url.searchParams.get("routeId"), routeId);
      return Promise.resolve(Response.json({
        response: {
          msgHeader: {
            resultCode: 4,
            resultMessage: "결과가 존재하지 않습니다.",
            queryTime: "2026-12-04 09:00:00",
          },
        },
      }));
    };
    const request = new Request(
      `https://example.test/?action=route-info&routeId=${routeId}`,
    );
    await assert.rejects(
      () => handleBusApiRequest(request),
      (error: unknown) =>
        error instanceof BusApiError && error.status === 404 &&
        error.code === "NOT_FOUND" &&
        error.message === "The bus route was not found.",
    );
  } finally {
    globalThis.fetch = originalFetch;
    Deno.env.get = originalEnvGet;
  }
});
