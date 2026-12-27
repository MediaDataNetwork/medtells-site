"""Live, unauthenticated HTTPS smoke tests. Do not print bodies, cookies, credentials or arbitrary headers."""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from http.cookies import SimpleCookie, CookieError

ORIGIN = "https://medtells-marketing-protected.scoryell.workers.dev"
HOST = "medtells-marketing-protected.scoryell.workers.dev"
MAX_BODY = 131072

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def json_body(body):
    try:
        return json.loads(body)
    except (ValueError, UnicodeError):
        return None

def has_json_headers(headers):
    return ("application/json" in headers.get("Content-Type", "").lower()
            and "no-store" in headers.get("Cache-Control", "").lower()
            and headers.get("X-Content-Type-Options", "").lower() == "nosniff")

def denial(response, expected, frame=False):
    status, body, headers, _ = response
    return (status == 403 and json_body(body) == expected and has_json_headers(headers)
            and (not frame or headers.get("X-Frame-Options", "").upper() == "DENY"))

def challenge(response, cookie_name):
    status, body, headers, _ = response
    opts = json_body(body)
    if not (status == 200 and has_json_headers(headers) and isinstance(opts, dict)
            and isinstance(opts.get("challenge"), str)
            and re.fullmatch(r"[A-Za-z0-9_-]{32,}", opts["challenge"])
            and opts.get("rpId") == HOST and opts.get("userVerification") == "required"):
        return False
    try:
        cookies = SimpleCookie()
        cookies.load(headers.get("Set-Cookie", ""))
        c = cookies.get(cookie_name)
        return bool(c and c["secure"] and c["httponly"] and c["path"] == "/"
                    and c["samesite"].lower() == "strict" and not c["domain"]
                    and c["max-age"] == "180" and re.fullmatch(r"[A-Za-z0-9_-]{43}", c.value))
    except (ValueError, TypeError, CookieError):
        return False

def page(response, *markers):
    status, body, headers, _ = response
    return (status == 200 and "text/html" in headers.get("Content-Type", "").lower()
            and "no-store" in headers.get("Cache-Control", "").lower()
            and all(marker in body for marker in markers))

def safe_evidence(response):
    status, body, headers, ms = response
    server = headers.get("Server", "").lower()
    proxy_marker = any(headers.get(x) for x in ("Via", "Proxy-Agent", "X-Mitmproxy-Blocked-Reason", "X-Squid-Error"))
    cf_ray = bool(headers.get("CF-Ray"))
    cf_challenge = headers.get("CF-Mitigated", "").lower() == "challenge"
    ctype = headers.get("Content-Type", "").lower()
    media_type = "json" if "application/json" in ctype else "html" if "text/html" in ctype else "plain" if "text/plain" in ctype else "other"
    server_class = "cloudflare" if server == "cloudflare" else "proxy" if any(x in server for x in ("proxy", "squid", "mitm")) else "other" if server else "absent"
    # Only fixed categories, booleans, and elapsed duration are emitted; never header values.
    return {"edge_ray": cf_ray, "edge_challenge": cf_challenge, "proxy_marker": proxy_marker,
            "server": server_class, "media": media_type, "elapsed_ms": ms,
            "worker_denial_shape": denial(response, {}, True),
            "auth_denial_shape": denial(response, {"error": "Not authorized"}),
            "cloudflare_error_page": b"cloudflare" in body.lower() and (b"error 1010" in body.lower() or b"error 1020" in body.lower() or b"access denied" in body.lower())}

def classification(response):
    status, _, _, _ = response
    e = safe_evidence(response)
    if status == 0:
        return "network/TLS failure before an HTTP response"
    if e["edge_challenge"]:
        return "Cloudflare edge challenge; application response not verified"
    if denial(response, {}, True) or denial(response, {"error": "Not authorized"}):
        return "application-shaped denial"
    if status == 403 and e["proxy_marker"] and not e["edge_ray"]:
        return "HTTP 403 with intermediary evidence; application response not verified"
    if status == 403 and e["edge_ray"]:
        return "HTTP 403 with Cloudflare edge evidence; application response not verified"
    if status == 403:
        return "unrecognized HTTP 403; application response not verified"
    if status >= 500:
        return "service/runtime error; inspect Worker and binding health"
    if 300 <= status < 400:
        return "unexpected redirect; destination not followed"
    if status == 200:
        return "HTTP 200 did not match expected contract; investigate potential access-control failure"
    return "HTTP response did not match expected contract"

def request(client, path, data=None, source=ORIGIN):
    headers = {"User-Agent": "MEDTells-Production-Verifier/1.0", "Accept": "application/json" if data is not None or "/api/" in path else "text/html,*/*"}
    if data is not None:
        headers.update({"Origin": source, "Content-Type": "application/json"})
    req = urllib.request.Request(ORIGIN + path, data=data, headers=headers)
    started = time.monotonic()
    def ms():
        return round((time.monotonic() - started) * 1000)
    try:
        with client.open(req, timeout=8) as r:
            return r.status, r.read(MAX_BODY), r.headers, ms()
    except urllib.error.HTTPError as e:
        try:
            return e.code, e.read(MAX_BODY), e.headers, ms()
        finally:
            e.close()
    except (urllib.error.URLError, TimeoutError, OSError):
        return 0, b"", {}, ms()

def run():
    # Preserve the runner's configured proxy, TLS validation, and network policy.
    client = urllib.request.build_opener(NoRedirect)
    proxy_configured = bool(urllib.request.getproxies().get("https"))
    print(f"HTTPS proxy configured: {'yes' if proxy_configured else 'no'}")
    checks = []
    def check(name, response, predicate):
        passed = bool(predicate(response))
        evidence = safe_evidence(response)
        detail = "verified" if passed else classification(response)
        status = response[0] or "network error"
        line = f"{name}: {'PASS' if passed else 'FAIL'} (HTTP {status}; {detail})"
        if not passed:
            line += " [" + ", ".join(f"{k}={v}" for k,v in evidence.items()) + "]"
        checks.append((passed, line))

    check("Executive sign-in page", request(client, "/"), lambda r: page(r,b"Executive sign-in",b"Sign in with a passkey"))
    for name, path in [("Anonymous campaign API denied","/api/planner"), ("Anonymous delivery API denied","/api/deliveries"), ("Anonymous dashboard asset denied","/planner.js")]:
        check(name,request(client,path),lambda r: denial(r,{},True))
    check("Cross-origin executive challenge denied",request(client,"/auth/login/begin",b"{}",source="https://example.invalid"),lambda r: denial(r,{"error":"Not authorized"}))
    check("Executive passkey challenge",request(client,"/auth/login/begin",b"{}"),lambda r: challenge(r,"__Host-mt_challenge"))
    check("Customer workspace sign-in",request(client,"/customer/"),lambda r: page(r,b"Business workspace",b"Join company and create passkey",b"My services",b"Request selected services"))
    for name,path in [
        ("Anonymous customer session denied","/customer/api/session"),
        ("Anonymous customer campaign API denied","/customer/api/campaigns"),
        ("Anonymous customer Drive library denied","/customer/api/drive-assets"),
        ("Anonymous customer delivery API denied","/customer/api/deliveries"),
        ("Anonymous customer operations denied","/customer/api/operations"),
        ("Anonymous customer audit denied","/customer/api/audit"),
        ("Anonymous customer administration denied","/customer-admin/api/tenants"),
        ("Anonymous commercial catalogue and orders denied","/customer/api/commercial"),
        ("Anonymous commercial administration denied","/customer-admin/api/commercial/00000000-0000-0000-0000-000000000000")
    ]:
        check(name,request(client,path),lambda r: denial(r,{"error":"Not authorized"},True))
    check("Anonymous commercial service request denied",request(client,"/customer/api/commercial/request",b'{"services":["marketing"]}'),lambda r: denial(r,{"error":"Not authorized"},True))
    check("Customer passkey challenge",request(client,"/customer/auth/login/begin",b"{}"),lambda r: challenge(r,"__Host-mc_challenge"))
    lines = [line for _,line in checks]
    for line in lines:
        print(line)
    summary=os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary,"a",encoding="utf8") as out:
            out.write("## Live marketing workspace checks\n\n" + "\n".join("- "+line for line in lines) + "\n\n")
            out.write("No response bodies, cookie values, credentials, or private campaign contents are emitted. A passkey challenge is not a completed sign-in. An intermediary denial is not an application security pass.\n")
    return 0 if all(passed for passed,_ in checks) else 1

if __name__ == "__main__":
    sys.exit(run())

