import assert from "node:assert/strict";
import { handleBusApiRequest } from "./routes.ts";

Deno.test("route-info: 공공 API가 결과 없음(4)을 보내면 200과 route: null을 반환한다", async () => {
  const originalFetch = globalThis.fetch;
  const originalEnvGet = Deno.env.get;

  try {
    Deno.env.get = (key) =>
      key === "GYEONGGI_BUS_API_KEY" ? "test-key" : undefined;
    globalThis.fetch = () =>
      Promise.resolve(Response.json({
        response: {
          msgHeader: {
            resultCode: 4,
            resultMessage: "결과가 존재하지 않습니다.",
            queryTime: "2026-12-04 09:00:00",
          },
        },
      }));
    const request = new Request(
      "https://example.test/?action=route-info&routeId=2002222",
    );
    const response = await handleBusApiRequest(request);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).data.route, null);
  } finally {
    globalThis.fetch = originalFetch;
    Deno.env.get = originalEnvGet;
  }
});
