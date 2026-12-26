import importlib.util
import pathlib
from email.message import Message
import unittest
spec=importlib.util.spec_from_file_location("verify_production",pathlib.Path(__file__).with_name("verify-production.py"))
v=importlib.util.module_from_spec(spec)
spec.loader.exec_module(v)

def response(status,body,headers=None,elapsed=10):
    h=Message()
    for k,val in (headers or {}).items():h[k]=val
    return status,body,h,elapsed

secure={"Content-Type":"application/json","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY"}
class VerificationTests(unittest.TestCase):
    def test_denial(self):
        self.assertTrue(v.denial(response(403,b"{}",secure),{},True))
        self.assertTrue(v.denial(response(403,b'{"error":"Not authorized"}',secure),{"error":"Not authorized"},True))
        self.assertFalse(v.denial(response(403,b'{"error":"Not authorized","data":"private"}',secure),{"error":"Not authorized"},True))
        self.assertFalse(v.denial(response(200,b"{}",secure),{},True))
        self.assertFalse(v.denial(response(403,b"{}",{"Content-Type":"application/json"}),{},True))
    def test_intermediary_not_accepted(self):
        r=response(403,b"blocked",{"X-Mitmproxy-Blocked-Reason":"arbitrary secret", "Set-Cookie":"never emit this"})
        self.assertIn("intermediary",v.classification(r));self.assertFalse(v.denial(r,{},True))
        self.assertNotIn("arbitrary secret",str(v.safe_evidence(r)));self.assertNotIn("never emit",str(v.safe_evidence(r)))
    def test_cloudflare_not_accepted(self):
        r=response(403,b"blocked",{"CF-Ray":"do not emit","Server":"cloudflare","CF-Mitigated":"challenge"})
        self.assertIn("edge challenge",v.classification(r))
        self.assertFalse(v.denial(r,{},True))
    def test_challenge_cookie(self):
        import json
        b=json.dumps({"challenge":"a"*43,"rpId":v.HOST,"userVerification":"required"}).encode()
        h=dict(secure,**{"Set-Cookie":"__Host-mc_challenge="+"b"*43+"; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=180"})
        self.assertTrue(v.challenge(response(200,b,h),"__Host-mc_challenge"))
        self.assertFalse(v.challenge(response(200,b,secure),"__Host-mc_challenge"))
        self.assertFalse(v.challenge(response(200,b,dict(h,**{"Set-Cookie":h["Set-Cookie"].replace("Strict","Lax")})),"__Host-mc_challenge"))
    def test_page_and_unexpected_public_success(self):
        self.assertTrue(v.page(response(200,b"Executive sign-in",{"Content-Type":"text/html","Cache-Control":"no-store"}),b"Executive sign-in"))
        self.assertIn("access-control failure",v.classification(response(200,b"private",secure)))
if __name__ == "__main__":unittest.main()
