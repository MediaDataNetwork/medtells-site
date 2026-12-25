import sqlite3
from pathlib import Path
root=Path(__file__).parent
db=sqlite3.connect(':memory:')
for migration in sorted((root/'migrations').glob('*.sql')):
    db.executescript(migration.read_text())
for org in ('synthetic-a','synthetic-b'):
    db.execute('INSERT INTO organizations(id,name) VALUES(?,?)',(org,org))
    db.execute('INSERT INTO memberships VALUES(?,?,?)',(org,org+'-user','admin'))
    db.execute("INSERT INTO subscriptions(org_id,status) VALUES(?,'prospect')",(org,))
db.execute("INSERT INTO customer_billing_accounts(org_id,provider_customer_id,environment) VALUES('synthetic-a','cus_test_a','test')")
def rejects(sql):
    try:
        db.execute(sql)
    except sqlite3.IntegrityError:
        return
    raise AssertionError('Expected constraint rejection')
rejects("INSERT INTO customer_billing_accounts(org_id,provider_customer_id,environment) VALUES('synthetic-b','cus_live_b','live')")
rejects("INSERT INTO customer_service_requests(id,org_id,requested_by,service_code) VALUES('r1','synthetic-b','synthetic-a-user','clinic')")
db.execute("INSERT INTO customer_billing_events(event_id,org_id,event_type,provider_created) VALUES('evt_test_1','synthetic-a','synthetic',1)")
rejects("INSERT INTO customer_billing_events(event_id,org_id,event_type,provider_created) VALUES('evt_test_1','synthetic-a','synthetic',1)")
assert db.execute("SELECT status FROM subscriptions WHERE org_id='synthetic-a'").fetchone()==('prospect',)
print('Synthetic billing constraints, event uniqueness and service membership checks passed. No payment or API tested.')
