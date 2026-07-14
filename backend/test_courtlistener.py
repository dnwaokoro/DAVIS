"""Direct test of CourtListener citation-lookup API."""
import os
import httpx
import json

# Load token from .env
token = ""
with open(".env") as f:
    for line in f:
        if line.startswith("COURTLISTENER_API_TOKEN"):
            token = line.split("=", 1)[1].strip().strip('"').strip("'")
            break

print(f"Token present: {bool(token)} (len={len(token)})")
print(f"API base: https://www.courtlistener.com/api/rest/v4/")

# Build clean citation text (what case_verifier sends)
text = """This memorandum addresses the constitutional right to privacy under the Fourth Amendment. See Roe v. Wade, 410 U.S. 113 (1973)

Equal Protection Clause has been invoked in numerous landmark cases. Brown v. Board of Educ., 347 U.S. 483 (1954)

Citizens United v. FEC, 558 U.S. 310 (2010)

First Amendment protections for corporate speech. The Court held that the Government may not suppress political speech based on the speaker's corporate identity. See also Burwell v. Hobby Lobby, 576 U.S. 685 (2015)

The Court has long recognized that certain fundamental rights are protected by the Constitution. Miranda v. Arizona, 384 U.S. 436"""

print(f"\nSending {len(text)} chars of citation text...")

try:
    resp = httpx.post(
        "https://www.courtlistener.com/api/rest/v4/citation-lookup/",
        headers={"Authorization": f"Token {token}"},
        data={"text": text},
        timeout=60.0,
    )
    print(f"\nHTTP status: {resp.status_code}")
    print(f"Response length: {len(resp.text)} chars")
    data = resp.json()
    print(f"Results count: {len(data)}")
    for i, item in enumerate(data):
        status = item.get("status")
        citation = item.get("citation", "")
        cite_type = item.get("type", "")
        clusters = item.get("clusters", [])
        print(f"\n  [{i}] status={status}, type={cite_type}")
        print(f"      citation={citation}")
        if clusters:
            c = clusters[0]
            print(f"      ALL cluster keys: {list(c.keys())}")
            print(f"      Full cluster: {json.dumps(c, indent=6)}")
except Exception as e:
    print(f"ERROR: {type(e).__name__}: {e}")
