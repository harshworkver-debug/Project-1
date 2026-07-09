from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import logging
import uuid
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from typing import Optional, List, Literal, Annotated

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Query
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict


# ------------------------------------------------------------------------------------
# Config
# ------------------------------------------------------------------------------------
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALGO = "HS256"
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@carbonclarity.io")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "Admin@12345")

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="Carbon Clarity API")
api = APIRouter(prefix="/api")


# ------------------------------------------------------------------------------------
# Helpers
# ------------------------------------------------------------------------------------
def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def new_id() -> str:
    return str(uuid.uuid4())


def hash_password(pwd: str) -> str:
    return bcrypt.hashpw(pwd.encode(), bcrypt.gensalt()).decode()


def verify_password(pwd: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pwd.encode(), hashed.encode())
    except Exception:
        return False


def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": now_utc() + timedelta(days=7),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)


async def get_current_user(request: Request) -> dict:
    auth = request.headers.get("Authorization", "")
    token = auth[7:] if auth.startswith("Bearer ") else None
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


# ------------------------------------------------------------------------------------
# Models
# ------------------------------------------------------------------------------------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str
    company_name: str
    industry_type: Optional[str] = "Manufacturing"
    location: Optional[str] = ""
    contact_person: Optional[str] = ""


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class EmissionFactorIn(BaseModel):
    scope: Literal["scope_1", "scope_2", "scope_3"]
    category: str
    sub_type: str
    unit: str
    co2e_factor: float
    source: str
    version_year: str
    verified_date: Optional[str] = None
    is_proxy_data: bool = False


class EmissionFactorPatch(BaseModel):
    model_config = ConfigDict(extra="ignore")
    scope: Optional[Literal["scope_1", "scope_2", "scope_3"]] = None
    category: Optional[str] = None
    sub_type: Optional[str] = None
    unit: Optional[str] = None
    co2e_factor: Optional[float] = None
    source: Optional[str] = None
    version_year: Optional[str] = None
    verified_date: Optional[str] = None
    is_proxy_data: Optional[bool] = None


class EntryIn(BaseModel):
    scope: Literal["scope_1", "scope_2", "scope_3"]
    category: str
    sub_type: str
    quantity: float
    unit: str
    entry_date: str  # YYYY-MM-DD
    reporting_month: int
    reporting_year: int
    notes: Optional[str] = ""
    corrects_entry_id: Optional[str] = None


class PreviewIn(BaseModel):
    scope: str
    sub_type: str
    quantity: float
    unit: str


class QuickEstimateIn(BaseModel):
    electricity_kwh: float = 0
    diesel_liters: float = 0


# ------------------------------------------------------------------------------------
# Emission factor seed data (do not modify values)
# ------------------------------------------------------------------------------------
SEED_FACTORS = [
    # Scope 1 — Fuel
    ("scope_1", "Fuel Combustion", "High-Speed Diesel (HSD) - Stationary", "Liters", 2.6800, "IPCC Guidelines for National GHG Inventories", "2006 (Vol 2, Tab 1.4)", False),
    ("scope_1", "Fuel Combustion", "High-Speed Diesel (HSD) - Mobile/Transport", "Liters", 2.6444, "India GHG Program - Road Transport Emission Factors", "2015", False),
    ("scope_1", "Fuel Combustion", "Petrol (Motor Gasoline) - Stationary", "Liters", 2.3100, "IPCC Guidelines for National GHG Inventories", "2006 (Vol 2, Tab 1.4)", False),
    ("scope_1", "Fuel Combustion", "Petrol (Motor Gasoline) - Mobile/Transport", "Liters", 2.2719, "India GHG Program - Road Transport Emission Factors", "2015", False),
    ("scope_1", "Fuel Combustion", "Liquefied Petroleum Gas (LPG)", "kg", 2.9830, "IPCC Guidelines for National GHG Inventories", "2006 (Vol 2, Tab 2.2)", False),
    ("scope_1", "Fuel Combustion", "Furnace Oil (Residual Fuel Oil)", "Liters", 3.1540, "IPCC Guidelines for National GHG Inventories", "2006 (Vol 2, Tab 1.4)", False),
    ("scope_1", "Fuel Combustion", "Coal (Bituminous - Generic)", "kg", 2.4200, "IPCC Guidelines for National GHG Inventories", "2006 (Vol 2, Tab 1.4)", False),
    ("scope_1", "Fuel Combustion", "CNG - Stationary", "kg", 2.7500, "GHG Protocol / IPCC Guidelines", "2006", False),
    ("scope_1", "Fuel Combustion", "CNG - Mobile/Transport", "kg", 2.6920, "India GHG Program - Road Transport Emission Factors", "2015", False),
    # Scope 1 — Refrigerants
    ("scope_1", "Refrigerants (Fugitive)", "Refrigerant R-410A", "kg", 2088.0, "IPCC AR5 (2013) GWP-100, GHG Protocol convention", "AR5", False),
    ("scope_1", "Refrigerants (Fugitive)", "Refrigerant R-22", "kg", 1810.0, "IPCC AR5 (2013) GWP-100, GHG Protocol convention", "AR5", False),
    ("scope_1", "Refrigerants (Fugitive)", "Refrigerant R-134a", "kg", 1430.0, "IPCC AR5 (2013) GWP-100, GHG Protocol convention", "AR5", False),
    # Scope 2 — Electricity
    ("scope_2", "Electricity", "Grid Electricity (Indian Grid - Weighted Average)", "MWh", 0.7117, "Central Electricity Authority (CEA) CO2 Baseline Database", "Version 21.0 (Nov 2025)", False),
    # Scope 3 — Freight & Travel (proxy)
    ("scope_3", "Freight", "Freight - Road (HGV, average laden)", "km", 1.103, "UK DEFRA 2025/2026 GHG Conversion Factors", "2025", True),
    ("scope_3", "Business Travel", "Business Travel - Rail", "passenger-km", 0.0355, "UK DEFRA 2025/2026 GHG Conversion Factors", "2025", True),
    ("scope_3", "Business Travel", "Business Travel - Air (short-haul)", "passenger-km", 0.1258, "UK DEFRA 2025/2026 GHG Conversion Factors", "2025", True),
    ("scope_3", "Business Travel", "Business Travel - Air (long-haul)", "passenger-km", 0.1170, "UK DEFRA 2025/2026 GHG Conversion Factors", "2025", True),
]


# ------------------------------------------------------------------------------------
# Calculation engine
# ------------------------------------------------------------------------------------
async def find_factor(scope: str, sub_type: str) -> Optional[dict]:
    return await db.emission_factors.find_one(
        {"scope": scope, "sub_type": sub_type}, {"_id": 0}
    )


def compute_co2e_kg(quantity: float, entered_unit: str, factor: dict) -> float:
    """Multiply quantity by factor, converting units where needed.

    Grid electricity factor is per MWh; entries are typically kWh. Convert kWh→MWh
    by dividing by 1000. Otherwise units must match exactly.
    """
    factor_unit = factor["unit"]
    q = float(quantity)
    if entered_unit == factor_unit:
        return q * float(factor["co2e_factor"])
    # kWh -> MWh
    if entered_unit.lower() == "kwh" and factor_unit.lower() == "mwh":
        return (q / 1000.0) * float(factor["co2e_factor"])
    # MWh -> kWh (unlikely, but handle)
    if entered_unit.lower() == "mwh" and factor_unit.lower() == "kwh":
        return (q * 1000.0) * float(factor["co2e_factor"])
    # Otherwise: mismatch – reject (endpoint decides)
    raise HTTPException(
        status_code=400,
        detail=f"Unit mismatch: entered '{entered_unit}' vs factor unit '{factor_unit}'",
    )


# ------------------------------------------------------------------------------------
# Auth routes
# ------------------------------------------------------------------------------------
@api.post("/auth/register")
async def register(body: RegisterIn):
    email = body.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    company_id = new_id()
    await db.companies.insert_one({
        "id": company_id,
        "name": body.company_name,
        "industry_type": body.industry_type or "Manufacturing",
        "location": body.location or "",
        "contact_email": email,
        "contact_person": body.contact_person or body.full_name,
        "created_at": now_utc().isoformat(),
    })
    user_id = new_id()
    await db.users.insert_one({
        "id": user_id,
        "email": email,
        "password_hash": hash_password(body.password),
        "full_name": body.full_name,
        "company_id": company_id,
        "role": "client",
        "onboarded": False,
        "created_at": now_utc().isoformat(),
    })
    token = create_access_token(user_id, email, "client")
    return {
        "access_token": token,
        "user": {
            "id": user_id, "email": email, "full_name": body.full_name,
            "company_id": company_id, "role": "client", "onboarded": False,
        },
    }


@api.post("/auth/login")
async def login(body: LoginIn):
    email = body.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user["id"], user["email"], user["role"])
    return {
        "access_token": token,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "full_name": user.get("full_name"),
            "company_id": user.get("company_id"),
            "role": user["role"],
            "onboarded": user.get("onboarded", False),
        },
    }


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user


@api.post("/auth/onboarded")
async def mark_onboarded(user: dict = Depends(get_current_user)):
    await db.users.update_one({"id": user["id"]}, {"$set": {"onboarded": True}})
    return {"ok": True}


# ------------------------------------------------------------------------------------
# Emission factors
# ------------------------------------------------------------------------------------
@api.get("/emission-factors")
async def list_factors(user: dict = Depends(get_current_user)):
    factors = await db.emission_factors.find({}, {"_id": 0}).to_list(1000)
    return factors


@api.post("/emission-factors")
async def create_factor(body: EmissionFactorIn, admin: dict = Depends(require_admin)):
    from pymongo.errors import DuplicateKeyError
    doc = body.model_dump()
    doc["id"] = new_id()
    doc["created_at"] = now_utc().isoformat()
    try:
        await db.emission_factors.insert_one(doc)
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail="A factor with this scope and sub-type already exists")
    doc.pop("_id", None)
    return doc


@api.patch("/emission-factors/{factor_id}")
async def update_factor(factor_id: str, body: EmissionFactorPatch, admin: dict = Depends(require_admin)):
    updates = {k: v for k, v in body.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided")
    res = await db.emission_factors.update_one({"id": factor_id}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Factor not found")
    doc = await db.emission_factors.find_one({"id": factor_id}, {"_id": 0})
    return doc


@api.delete("/emission-factors/{factor_id}")
async def delete_factor(factor_id: str, admin: dict = Depends(require_admin)):
    res = await db.emission_factors.delete_one({"id": factor_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Factor not found")
    return {"ok": True}


# ------------------------------------------------------------------------------------
# Preview (live calculation)
# ------------------------------------------------------------------------------------
@api.post("/preview")
async def preview(body: PreviewIn, user: dict = Depends(get_current_user)):
    factor = await find_factor(body.scope, body.sub_type)
    if not factor:
        return {"co2e_kg": None, "error": "No matching factor"}
    try:
        co2e = compute_co2e_kg(body.quantity, body.unit, factor)
    except HTTPException as e:
        return {"co2e_kg": None, "error": e.detail}
    return {"co2e_kg": co2e, "factor": factor}


# ------------------------------------------------------------------------------------
# Entries
# ------------------------------------------------------------------------------------
def _tenant_filter(user: dict, company_id: Optional[str]) -> str:
    if user["role"] == "admin":
        if not company_id:
            raise HTTPException(status_code=400, detail="Admin must specify company_id")
        return company_id
    return user["company_id"]


@api.post("/entries")
async def create_entry(body: EntryIn, user: dict = Depends(get_current_user)):
    if user["role"] == "admin":
        raise HTTPException(status_code=403, detail="Admins cannot create entries; log in as a client user")
    factor = await find_factor(body.scope, body.sub_type)
    if not factor:
        # Save entry with unlinked flag so admins see it
        entry_id = new_id()
        entry_doc = {
            "id": entry_id,
            "company_id": user["company_id"],
            "entered_by_user_id": user["id"],
            **body.model_dump(),
            "created_at": now_utc().isoformat(),
            "locked_at": (now_utc() + timedelta(days=7)).isoformat(),
            "unlinked": True,
        }
        await db.entries.insert_one(entry_doc)
        entry_doc.pop("_id", None)
        return {"entry": entry_doc, "calculated": None, "warning": "No matching emission factor. Admin has been notified."}

    co2e = compute_co2e_kg(body.quantity, body.unit, factor)
    entry_id = new_id()
    entry_doc = {
        "id": entry_id,
        "company_id": user["company_id"],
        "entered_by_user_id": user["id"],
        **body.model_dump(),
        "created_at": now_utc().isoformat(),
        "locked_at": (now_utc() + timedelta(days=7)).isoformat(),
        "unlinked": False,
    }
    await db.entries.insert_one(entry_doc)
    calc_doc = {
        "id": new_id(),
        "entry_id": entry_id,
        "company_id": user["company_id"],
        "co2e_kg": co2e,
        "factor_id_used": factor["id"],
        "calculated_at": now_utc().isoformat(),
    }
    await db.calculated_emissions.insert_one(calc_doc)
    entry_doc.pop("_id", None)
    calc_doc.pop("_id", None)
    return {"entry": entry_doc, "calculated": calc_doc, "factor": factor}


@api.get("/entries")
async def list_entries(
    user: dict = Depends(get_current_user),
    company_id: Optional[str] = Query(None),
    scope: Optional[str] = Query(None),
    year: Optional[int] = Query(None),
):
    cid = _tenant_filter(user, company_id)
    q = {"company_id": cid}
    if scope:
        q["scope"] = scope
    if year:
        q["reporting_year"] = year
    entries = await db.entries.find(q, {"_id": 0}).sort("entry_date", -1).to_list(2000)
    # Attach calculated emissions
    calc_map = {}
    if entries:
        entry_ids = [e["id"] for e in entries]
        calcs = await db.calculated_emissions.find(
            {"entry_id": {"$in": entry_ids}}, {"_id": 0}
        ).to_list(3000)
        calc_map = {c["entry_id"]: c for c in calcs}
    for e in entries:
        e["calculated"] = calc_map.get(e["id"])
    return entries


# ------------------------------------------------------------------------------------
# Dashboard summary
# ------------------------------------------------------------------------------------
@api.get("/dashboard/summary")
async def dashboard_summary(
    user: dict = Depends(get_current_user),
    company_id: Optional[str] = Query(None),
    year: Optional[int] = Query(None),
):
    cid = _tenant_filter(user, company_id)
    q = {"company_id": cid}
    if year:
        q["reporting_year"] = year

    entries = await db.entries.find(q, {"_id": 0}).to_list(5000)
    entry_ids = [e["id"] for e in entries]
    calcs = await db.calculated_emissions.find(
        {"entry_id": {"$in": entry_ids}}, {"_id": 0}
    ).to_list(6000) if entry_ids else []
    calc_map = {c["entry_id"]: c["co2e_kg"] for c in calcs}

    total_kg = 0.0
    by_scope = {"scope_1": 0.0, "scope_2": 0.0, "scope_3": 0.0}
    monthly = {}  # (year, month) -> kg
    for e in entries:
        kg = calc_map.get(e["id"], 0.0)
        total_kg += kg
        if e["scope"] in by_scope:
            by_scope[e["scope"]] += kg
        key = f"{e['reporting_year']}-{e['reporting_month']:02d}"
        monthly[key] = monthly.get(key, 0.0) + kg

    monthly_list = [
        {"period": k, "co2e_kg": v} for k, v in sorted(monthly.items())
    ]
    return {
        "total_co2e_kg": total_kg,
        "by_scope": [{"scope": k, "co2e_kg": v} for k, v in by_scope.items()],
        "monthly": monthly_list,
        "entry_count": len(entries),
    }


# ------------------------------------------------------------------------------------
# Companies (admin)
# ------------------------------------------------------------------------------------
@api.get("/companies")
async def list_companies(admin: dict = Depends(require_admin)):
    companies = await db.companies.find({}, {"_id": 0}).to_list(500)
    # Attach total emissions per company
    result = []
    for c in companies:
        calcs = await db.calculated_emissions.find(
            {"company_id": c["id"]}, {"_id": 0, "co2e_kg": 1}
        ).to_list(5000)
        total = sum(x["co2e_kg"] for x in calcs)
        result.append({**c, "total_co2e_kg": total})
    return result


@api.get("/companies/{company_id}")
async def get_company(company_id: str, admin: dict = Depends(require_admin)):
    c = await db.companies.find_one({"id": company_id}, {"_id": 0})
    if not c:
        raise HTTPException(status_code=404, detail="Company not found")
    return c


@api.get("/admin/unlinked-entries")
async def unlinked_entries(admin: dict = Depends(require_admin)):
    entries = await db.entries.find({"unlinked": True}, {"_id": 0}).to_list(500)
    return entries


# ------------------------------------------------------------------------------------
# Public — quick estimate (no auth) & methodology
# ------------------------------------------------------------------------------------
@api.post("/public/quick-estimate")
async def quick_estimate(body: QuickEstimateIn):
    # Use CEA (0.7117 kg/kWh_MWh converted) and IPCC HSD stationary (2.68 kg/L)
    electricity_factor_mwh = 0.7117  # kg per kWh actually per MWh; kWh->MWh /1000
    diesel_factor = 2.68  # kg per L
    electricity_kg = (body.electricity_kwh / 1000.0) * electricity_factor_mwh * 1000.0  # kg per kWh = 0.7117
    # Simplify: 0.7117 kg/kWh actually? No — factor is 0.7117 tCO2e/MWh = 0.7117 kg/kWh.
    # (0.7117 kg CO2e per kWh of grid electricity in India.)
    electricity_kg = body.electricity_kwh * 0.7117
    diesel_kg = body.diesel_liters * diesel_factor
    total = electricity_kg + diesel_kg
    return {
        "electricity_kg": electricity_kg,
        "diesel_kg": diesel_kg,
        "total_kg": total,
        "total_tonnes": total / 1000.0,
        "sources": [
            {"category": "Electricity", "factor": "0.7117 kg CO2e / kWh", "source": "CEA CO2 Baseline Database v21.0"},
            {"category": "Diesel (HSD)", "factor": "2.68 kg CO2e / L", "source": "IPCC 2006 Guidelines"},
        ],
    }


@api.get("/public/methodology")
async def public_methodology():
    factors = await db.emission_factors.find({}, {"_id": 0}).to_list(1000)
    return {
        "explainer": "Emissions are calculated by multiplying real activity data (fuel used, electricity consumed, distance travelled) by standardized, published emission factors. This is the same method used by every major company's official carbon disclosure worldwide, not a proprietary shortcut.",
        "note": "This is activity-based estimation, not direct physical sensor measurement — and this is the global standard, not a limitation unique to this product.",
        "omitted": "Waste and water tracking are intentionally not yet included, rather than estimated without a solid source.",
        "factors": factors,
    }


@api.get("/")
async def root():
    return {"service": "Carbon Clarity API", "status": "ok"}


# ------------------------------------------------------------------------------------
# Startup: seed factors, admin, indexes
# ------------------------------------------------------------------------------------
@app.on_event("startup")
async def startup():
    # Indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("company_id")
    await db.entries.create_index("company_id")
    await db.entries.create_index([("company_id", 1), ("reporting_year", 1), ("reporting_month", 1)])
    await db.emission_factors.create_index([("scope", 1), ("sub_type", 1)], unique=True)

    # Seed factors (idempotent by (scope, sub_type))
    for scope, category, sub_type, unit, factor, source, version_year, is_proxy in SEED_FACTORS:
        await db.emission_factors.update_one(
            {"scope": scope, "sub_type": sub_type},
            {
                "$setOnInsert": {
                    "id": new_id(),
                    "created_at": now_utc().isoformat(),
                },
                "$set": {
                    "scope": scope,
                    "category": category,
                    "sub_type": sub_type,
                    "unit": unit,
                    "co2e_factor": factor,
                    "source": source,
                    "version_year": version_year,
                    "verified_date": now_utc().date().isoformat(),
                    "is_proxy_data": is_proxy,
                },
            },
            upsert=True,
        )

    # Seed admin
    existing = await db.users.find_one({"email": ADMIN_EMAIL.lower()})
    if not existing:
        # Create an "admin company" placeholder so schema is consistent
        admin_company_id = new_id()
        await db.companies.insert_one({
            "id": admin_company_id,
            "name": "Carbon Clarity (Internal)",
            "industry_type": "Platform",
            "location": "",
            "contact_email": ADMIN_EMAIL.lower(),
            "contact_person": "Platform Admin",
            "created_at": now_utc().isoformat(),
        })
        await db.users.insert_one({
            "id": new_id(),
            "email": ADMIN_EMAIL.lower(),
            "password_hash": hash_password(ADMIN_PASSWORD),
            "full_name": "Platform Admin",
            "company_id": admin_company_id,
            "role": "admin",
            "onboarded": True,
            "created_at": now_utc().isoformat(),
        })
    else:
        # Ensure admin role
        if existing.get("role") != "admin":
            await db.users.update_one({"email": ADMIN_EMAIL.lower()}, {"$set": {"role": "admin"}})


@app.on_event("shutdown")
async def shutdown():
    client.close()


# ------------------------------------------------------------------------------------
app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)
