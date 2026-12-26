"""The real Firestore code, run against a tiny in-memory client (the API tests fake the whole module)."""
import importlib.util
import pathlib
import sys
import types

import pytest

DELETE = object()


class Snapshot:
    def __init__(self, table, key):
        self.table, self.key = table, key
        self.exists = key in table
        self.id = key
        self.reference = Ref(table, key)

    def to_dict(self):
        return dict(self.table[self.key])


class Ref:
    def __init__(self, table, key):
        self.table, self.key = table, key

    def get(self):
        return Snapshot(self.table, self.key)

    def delete(self):
        self.table.pop(self.key, None)

    def update(self, changes):
        for field, value in changes.items():
            if value is DELETE:
                self.table[self.key].pop(field, None)
            else:
                self.table[self.key][field] = value


class Query:
    def __init__(self, table, field=None, value=None, size=None):
        self.table, self.field, self.value, self.size = table, field, value, size

    def document(self, key):
        return Ref(self.table, key)

    def where(self, field, _op, value):
        return Query(self.table, field, value)

    def limit(self, size):
        return Query(self.table, self.field, self.value, size)

    def stream(self):
        keys = [k for k, v in self.table.items() if v.get(self.field) == self.value]
        return iter([Snapshot(self.table, k) for k in keys[: self.size]])


class Batch:
    def __init__(self):
        self.refs = []

    def delete(self, ref):
        self.refs.append(ref)

    def commit(self):
        for ref in self.refs:
            ref.delete()


class Client:
    def __init__(self):
        self.tables = {"scans": {}, "users": {}}

    def collection(self, name):
        return Query(self.tables[name])

    def batch(self):
        return Batch()


@pytest.fixture
def service(monkeypatch):
    db = Client()
    admin = types.ModuleType("firebase_admin")
    admin._apps = {"default": object()}
    admin.auth = admin.credentials = types.SimpleNamespace()
    admin.firestore = types.SimpleNamespace(client=lambda: db, DELETE_FIELD=DELETE)
    monkeypatch.setitem(sys.modules, "firebase_admin", admin)

    path = pathlib.Path(__file__).parent.parent / "services" / "firebase_service.py"
    spec = importlib.util.spec_from_file_location("real_firebase_service", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_delete_scan_checks_the_owner(service):
    scans = service.db.tables["scans"]
    scans["a"] = {"userId": "me"}
    assert service.delete_scan("someone-else", "a") is False
    assert service.delete_scan("me", "missing") is False
    assert "a" in scans
    assert service.delete_scan("me", "a") is True
    assert scans == {}


def test_delete_user_data_removes_scans_and_profile_details(service):
    tables = service.db.tables
    tables["scans"].update({str(i): {"userId": "me"} for i in range(950)})
    tables["scans"]["theirs"] = {"userId": "them"}
    tables["users"]["me"] = {"email": "a@b.c", "name": "A", "photoURL": "x", "plan": "free", "scansUsed": 3}

    assert service.delete_user_data("me") == 950
    assert list(tables["scans"]) == ["theirs"]
    # The usage counter stays, so deleting data doesn't reset a free-scan limit.
    assert tables["users"]["me"] == {"plan": "free", "scansUsed": 3}
