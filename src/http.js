export async function requestOnce(url, options) {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs);
  try {
    const head = await fetch(url, {
      method: "HEAD",
      redirect: "manual",
      signal: controller.signal,
      headers: { "user-agent": options.userAgent, accept: "*/*" },
    });
    if (head.status === 405 || head.status === 501) {
      return await send(url, "GET", options, controller, started);
    }
    return toHop(url, head, started);
  } catch (error) {
    if (isAbort(error)) {
      return { url, status: 0, location: "", error: "timeout", durationMs: Date.now() - started };
    }
    try {
      return await send(url, "GET", options, controller, started);
    } catch (fallbackError) {
      const message = isAbort(fallbackError)
        ? "timeout"
        : fallbackError instanceof Error
          ? fallbackError.message
          : String(fallbackError);
      return { url, status: 0, location: "", error: message, durationMs: Date.now() - started };
    }
  } finally {
    clearTimeout(timer);
  }
}

async function send(url, method, options, controller, started) {
  const response = await fetch(url, {
    method,
    redirect: "manual",
    signal: controller.signal,
    headers: { "user-agent": options.userAgent, accept: "text/html,*/*" },
  });
  return toHop(url, response, started);
}

function toHop(url, response, started) {
  return {
    url,
    status: response.status,
    location: response.headers.get("location") ?? "",
    error: "",
    durationMs: Date.now() - started,
  };
}

function isAbort(error) {
  return error instanceof Error && error.name === "AbortError";
}
