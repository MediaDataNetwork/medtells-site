#!/usr/bin/env python3
"""Regression gate for the nonclinical release; not proof of HIPAA status."""
import json
from pathlib import Path
root = Path(__file__).resolve().parents[1]
cfg = json.loads((root / 'config/vendor-clinical-approval.json').read_text())
assert cfg['mode'] == 'nonclinical-only'
assert cfg['clinicalActivation'] is False
assert cfg['review'] == 'pending'
for vendor in cfg['vendors']:
    assert vendor['approved'] is False and vendor['portal'] is None, vendor['name']
    assert not any(vendor[k] for k in ('contractVerified','privacyReviewVerified','dataFlowVerified')), vendor['name']
for file in ('index.html','privacy/index.html','terms/index.html','healthcare/index.html','autism/index.html','practice360/index.html','master-admin/index.html','autism-hub/assets/app.js'):
    text = (root / file).read_text()
    assert '/compliance/' in text, file
page = (root / 'compliance/index.html').read_text()
assert "form-action 'none'" in page and "script-src 'none'" in page
assert '<form' not in page and '<iframe' not in page and '<script' not in page
assert 'does not claim' in page
print('PASS: nonclinical registry locked; key notices present; compliance page does not collect data.')
print('LIMIT: does not test backend, other forms, existing local storage, analytics, vendor contracts or production deployment.')
