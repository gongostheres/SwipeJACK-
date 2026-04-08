import { expect, test } from "@playwright/test";

test("returns 422 for bet above balance", async ({ page }) => {
  await page.goto("/game");

  const response = await page.evaluate(async () => {
    const res = await fetch("/api/round/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bet: 2001 }),
    });

    return {
      status: res.status,
      body: await res.json(),
    };
  });

  expect(response.status).toBe(422);
  expect(response.body.error).toContain("баланс");
});

test("returns 409 for action after round resolve", async ({ page }) => {
  await page.goto("/game");

  const result = await page.evaluate(async () => {
    await fetch("/api/session/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: true }),
    });

    const start = await fetch("/api/round/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bet: 10 }),
    });
    const started = await start.json();

    if (start.status !== 200) {
      return {
        status: start.status,
        body: started,
      };
    }

    if (started.round.state !== "ROUND_RESOLVED") {
      await fetch("/api/round/stand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roundId: started.round.roundId }),
      });
    }

    const repeated = await fetch("/api/round/stand", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roundId: started.round.roundId }),
    });

    return {
      status: repeated.status,
      body: await repeated.json(),
    };
  });

  expect(result.status).toBe(409);
  expect(result.body.error).toContain("заверш");
});

test("returns 400 for invalid payload", async ({ page }) => {
  await page.goto("/game");

  const response = await page.evaluate(async () => {
    const res = await fetch("/api/round/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    return {
      status: res.status,
      body: await res.json(),
    };
  });

  expect(response.status).toBe(400);
  expect(response.body.error).toContain("payload");
});
