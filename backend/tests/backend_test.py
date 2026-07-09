"""Backend API tests for Carbon Clarity."""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL") or open("/app/frontend/.env").read().split("REACT_APP_BACKEND_URL=")[1].split("\n")[0].strip()
API = BASE_URL.rstrip("/") + "/api"

ADMIN_EMAIL = "admin@carbonclarity.io"
ADMIN_PASSWORD = "Admin@12345"


# ------ Fixtures ------
@pytest.fixture(scope="session")
def s():
    return requests.Session()


@pytest.fixture(scope="session")
def admin_token(s):
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["user"]["role"] == "admin"
    return data["access_token"]


def _mk_client(s, suffix=None):
    suffix = suffix or uuid.uuid4().hex[:8]
    payload = {
        "email": f"TEST_client_{suffix}@example.com",
        "password": "Client@12345",
        "full_name": f"Test User {suffix}",
        "company_name": f"TEST_Co_{suffix}",
        "industry_type": "Manufacturing",
        "contact_person": "Tester",
    }
    r = s.post(f"{API}/auth/register", json=payload)
    assert r.status_code == 200, r.text
    return r.json(), payload


@pytest.fixture(scope="session")
def client_a(s):
    return _mk_client(s, "A" + uuid.uuid4().hex[:6])


@pytest.fixture(scope="session")
def client_b(s):
    return _mk_client(s, "B" + uuid.uuid4().hex[:6])


def hdr(tok):
    return {"Authorization": f"Bearer {tok}"}


# ------ Public endpoints ------
def test_quick_estimate_math(s):
    r = s.post(f"{API}/public/quick-estimate", json={"electricity_kwh": 1000, "diesel_liters": 100})
    assert r.status_code == 200
    d = r.json()
    assert abs(d["electricity_kg"] - 711.7) < 0.01
    assert abs(d["diesel_kg"] - 268.0) < 0.01
    assert abs(d["total_kg"] - 979.7) < 0.01
    assert abs(d["total_tonnes"] - 0.9797) < 0.001


def test_public_methodology(s):
    r = s.get(f"{API}/public/methodology")
    assert r.status_code == 200
    d = r.json()
    assert "explainer" in d and "omitted" in d
    assert isinstance(d["factors"], list)
    assert len(d["factors"]) == 17


# ------ Auth ------
def test_admin_login(admin_token):
    assert admin_token


def test_client_register_and_login(s, client_a):
    reg, payload = client_a
    assert "access_token" in reg and reg["user"]["role"] == "client"
    # Duplicate email
    r = s.post(f"{API}/auth/register", json=payload)
    assert r.status_code == 400
    # Login
    r = s.post(f"{API}/auth/login", json={"email": payload["email"], "password": payload["password"]})
    assert r.status_code == 200
    tok = r.json()["access_token"]
    # /me
    r = s.get(f"{API}/auth/me", headers=hdr(tok))
    assert r.status_code == 200
    assert r.json()["email"] == payload["email"].lower()


# ------ Emission factors ------
def test_factors_seed_17(s, client_a):
    tok = client_a[0]["access_token"]
    r = s.get(f"{API}/emission-factors", headers=hdr(tok))
    assert r.status_code == 200
    fs = r.json()
    assert len(fs) == 17
    # Spot checks
    checks = {
        ("scope_1", "High-Speed Diesel (HSD) - Stationary"): (2.68, False),
        ("scope_1", "High-Speed Diesel (HSD) - Mobile/Transport"): (2.6444, False),
        ("scope_1", "Petrol (Motor Gasoline) - Stationary"): (2.31, False),
        ("scope_1", "Refrigerant R-410A"): (2088.0, False),
        ("scope_2", "Grid Electricity (Indian Grid - Weighted Average)"): (0.7117, False),
        ("scope_3", "Freight - Road (HGV, average laden)"): (1.103, True),
        ("scope_3", "Business Travel - Rail"): (0.0355, True),
        ("scope_3", "Business Travel - Air (short-haul)"): (0.1258, True),
        ("scope_3", "Business Travel - Air (long-haul)"): (0.1170, True),
    }
    idx = {(f["scope"], f["sub_type"]): f for f in fs}
    for k, (val, proxy) in checks.items():
        assert k in idx, f"Missing {k}"
        assert abs(idx[k]["co2e_factor"] - val) < 1e-4
        assert idx[k]["is_proxy_data"] == proxy
    # All scope_3 must be proxy true; count proxy=4
    assert sum(1 for f in fs if f["is_proxy_data"]) == 4


def test_admin_can_crud_factor(s, admin_token):
    payload = {
        "scope": "scope_1", "category": "Test Cat", "sub_type": f"TEST_Factor_{uuid.uuid4().hex[:6]}",
        "unit": "kg", "co2e_factor": 1.23, "source": "TEST", "version_year": "2026", "is_proxy_data": False,
    }
    r = s.post(f"{API}/emission-factors", json=payload, headers=hdr(admin_token))
    assert r.status_code == 200, r.text
    fid = r.json()["id"]
    # Duplicate should fail
    r = s.post(f"{API}/emission-factors", json=payload, headers=hdr(admin_token))
    assert r.status_code in (400, 500)  # unique index violation
    # Patch
    r = s.patch(f"{API}/emission-factors/{fid}", json={"co2e_factor": 4.56}, headers=hdr(admin_token))
    assert r.status_code == 200
    assert abs(r.json()["co2e_factor"] - 4.56) < 1e-6
    # Delete
    r = s.delete(f"{API}/emission-factors/{fid}", headers=hdr(admin_token))
    assert r.status_code == 200


def test_client_cannot_post_factor(s, client_a):
    tok = client_a[0]["access_token"]
    r = s.post(f"{API}/emission-factors", json={
        "scope": "scope_1", "category": "x", "sub_type": "TEST_x", "unit": "kg", "co2e_factor": 1.0,
        "source": "s", "version_year": "2026",
    }, headers=hdr(tok))
    assert r.status_code == 403


# ------ Preview ------
def test_preview_electricity(s, client_a):
    tok = client_a[0]["access_token"]
    r = s.post(f"{API}/preview", json={
        "scope": "scope_2", "sub_type": "Grid Electricity (Indian Grid - Weighted Average)",
        "quantity": 12500, "unit": "kWh",
    }, headers=hdr(tok))
    assert r.status_code == 200
    assert abs(r.json()["co2e_kg"] - 8.89625) < 1e-4


def test_preview_hsd(s, client_a):
    tok = client_a[0]["access_token"]
    r = s.post(f"{API}/preview", json={
        "scope": "scope_1", "sub_type": "High-Speed Diesel (HSD) - Stationary",
        "quantity": 100, "unit": "Liters",
    }, headers=hdr(tok))
    assert r.status_code == 200
    assert abs(r.json()["co2e_kg"] - 268.0) < 1e-4


# ------ Entries + isolation ------
def _make_entry(s, tok, sub_type="Grid Electricity (Indian Grid - Weighted Average)",
                scope="scope_2", qty=1000, unit="kWh"):
    return s.post(f"{API}/entries", json={
        "scope": scope, "category": "Electricity", "sub_type": sub_type,
        "quantity": qty, "unit": unit, "entry_date": "2026-01-10",
        "reporting_month": 1, "reporting_year": 2026, "notes": "",
    }, headers=hdr(tok))


def test_entry_create_and_calc(s, client_a):
    tok = client_a[0]["access_token"]
    r = _make_entry(s, tok, qty=1000)
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["calculated"] is not None
    assert abs(d["calculated"]["co2e_kg"] - 0.7117) < 1e-4  # 1000 kWh -> 1 MWh * 0.7117
    assert d["calculated"]["factor_id_used"]
    # list
    r = s.get(f"{API}/entries", headers=hdr(tok))
    assert r.status_code == 200
    entries = r.json()
    assert any(e.get("calculated") for e in entries)


def test_tenant_isolation(s, client_a, client_b):
    tok_a = client_a[0]["access_token"]
    tok_b = client_b[0]["access_token"]
    # Add entries to each
    _make_entry(s, tok_a, qty=500)
    _make_entry(s, tok_b, qty=2000)
    a_entries = s.get(f"{API}/entries", headers=hdr(tok_a)).json()
    b_entries = s.get(f"{API}/entries", headers=hdr(tok_b)).json()
    cid_a = client_a[0]["user"]["company_id"]
    cid_b = client_b[0]["user"]["company_id"]
    assert all(e["company_id"] == cid_a for e in a_entries)
    assert all(e["company_id"] == cid_b for e in b_entries)
    assert cid_a != cid_b


def test_dashboard_summary(s, client_a):
    tok = client_a[0]["access_token"]
    r = s.get(f"{API}/dashboard/summary", headers=hdr(tok))
    assert r.status_code == 200
    d = r.json()
    assert "total_co2e_kg" in d
    assert len(d["by_scope"]) == 3
    assert d["entry_count"] >= 1
    assert isinstance(d["monthly"], list)


# ------ Admin access control ------
def test_client_cannot_list_companies(s, client_a):
    tok = client_a[0]["access_token"]
    r = s.get(f"{API}/companies", headers=hdr(tok))
    assert r.status_code == 403


def test_admin_can_list_companies(s, admin_token):
    r = s.get(f"{API}/companies", headers=hdr(admin_token))
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_admin_unlinked_entries(s, admin_token):
    r = s.get(f"{API}/admin/unlinked-entries", headers=hdr(admin_token))
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_client_forbidden_unlinked(s, client_a):
    tok = client_a[0]["access_token"]
    r = s.get(f"{API}/admin/unlinked-entries", headers=hdr(tok))
    assert r.status_code == 403


def test_admin_cannot_create_entry(s, admin_token):
    r = _make_entry(s, admin_token)
    assert r.status_code == 403
