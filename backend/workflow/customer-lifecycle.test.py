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

# Synthetic registration and tenant-scoped data constraints.
db.execute("INSERT INTO organizations(id,name) VALUES('registered-test','Sample clinic')")
db.execute("INSERT INTO memberships VALUES('registered-test','verified-test-subject','admin')")
db.execute("INSERT INTO subscriptions(org_id,status,monthly_cents) VALUES('registered-test','prospect',0)")
assert db.execute("SELECT status,monthly_cents FROM subscriptions WHERE org_id='registered-test'").fetchone()==('prospect',0)
assert db.execute("SELECT org_id FROM memberships WHERE subject='verified-test-subject'").fetchall()==[('registered-test',)]
db.execute("INSERT INTO projects(id,org_id,name,template) VALUES('project-a','synthetic-a','Sample','clinic')")
rejects("INSERT INTO tasks(id,org_id,project_id,title,owner_role) VALUES('task-b','synthetic-b','project-a','Sample','admin')")
print('Synthetic registration records and cross-organization project constraints passed.')

# Exercise the same database transition conditions used by the sandbox webhook.
db.execute("UPDATE customer_billing_accounts SET provider_subscription_id='sub_test_a' WHERE org_id='synthetic-a'")
def event(eid,kind,created):
    org='synthetic-a'
    if db.execute('SELECT event_id FROM customer_billing_events WHERE event_id=?',(eid,)).fetchone(): return
    with db:
        db.execute('INSERT INTO customer_billing_events(event_id,org_id,event_type,provider_created) VALUES(?,?,?,?)',(eid,org,kind,created))
        if kind=='customer.subscription.deleted':
            db.execute("UPDATE subscriptions SET status='cancelled' WHERE org_id=?",(org,))
        else:
            db.execute("UPDATE subscriptions SET status='active' WHERE org_id=? AND status!='cancelled' AND NOT EXISTS(SELECT 1 FROM customer_billing_events WHERE org_id=? AND (provider_created>? OR event_type='customer.subscription.deleted'))",(org,org,created))
def status(org):
    return db.execute('SELECT status FROM subscriptions WHERE org_id=?',(org,)).fetchone()[0]
event('evt_paid','invoice.paid',10)
assert status('synthetic-a')=='active'
assert status('synthetic-b')=='prospect'
event('evt_cancel','customer.subscription.deleted',20)
event('evt_paid','invoice.paid',10)
event('evt_late','invoice.paid',30)
assert status('synthetic-a')=='cancelled'
assert status('synthetic-b')=='prospect'
print('Synthetic SQL payment activation, cancellation and late-event rejection passed; HTTP integration not tested.')
