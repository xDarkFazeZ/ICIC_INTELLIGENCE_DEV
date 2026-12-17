const loopbackAuthority = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i;

export function hasLoopbackHost(headers: Pick<Headers, "get">) {
  const host = headers.get("host") ?? "";
  const forwarded = headers.get("x-forwarded-host");
  return (
    loopbackAuthority.test(host) &&
    (forwarded === null || loopbackAuthority.test(forwarded))
  );
}
