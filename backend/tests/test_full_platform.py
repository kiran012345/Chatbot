"""Comprehensive Automated Test Suite covering Tasks 1-14, Security, RAG & E2E Journeys.

Runs completely isolated against a temporary SQLite database and temp data directories
without disturbing development data or requiring a live GEMINI_API_KEY.
"""

import csv
import io
import os
from pathlib import Path
import secrets
import shutil
import tempfile
import unittest
from unittest.mock import patch

import numpy as np
import pymupdf

# Set isolated environment BEFORE importing FastAPI app & SQLAlchemy engine
_TEST_TMPDIR = tempfile.mkdtemp(prefix="coop_ai_test_")
_TEST_DB_PATH = os.path.join(_TEST_TMPDIR, "test_coop.db").replace("\\", "/")
_TEST_SECRET = secrets.token_hex(32)

os.environ["SECRET_KEY"] = _TEST_SECRET
os.environ["SESSION_SECRET_KEY"] = _TEST_SECRET
os.environ["ENVIRONMENT"] = "development"
os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB_PATH}"
os.environ["GEMINI_API_KEY"] = ""
os.environ["WEATHER_API_KEY"] = ""

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.services.embedding_service import embedding_service  # noqa: E402
from app.services.language_service import language_service  # noqa: E402
from app.services.vector_store import vector_store  # noqa: E402
from app.utils.config import get_settings  # noqa: E402


def _fake_embed_texts(texts: list[str]) -> np.ndarray:
    """Deterministic L2-normalized 64-dim word-hash projection for offline FAISS tests."""
    vecs = np.zeros((len(texts), 64), dtype=np.float32)
    for row_idx, t in enumerate(texts):
        for word in t.lower().split():
            cleaned = "".join(ch for ch in word if ch.isalnum())
            if cleaned:
                vecs[row_idx, hash(cleaned) % 64] += 1.0
        norm = np.linalg.norm(vecs[row_idx])
        if norm > 0:
            vecs[row_idx] /= norm
        else:
            vecs[row_idx, 0] = 1.0
    return vecs


def _fake_embed_query(query: str) -> np.ndarray:
    return _fake_embed_texts([query])


def _make_sample_pdf(text: str) -> bytes:
    doc = pymupdf.open()
    page = doc.new_page()
    page.insert_text((72, 72), text, fontsize=11)
    raw = doc.tobytes()
    doc.close()
    return raw


class FullPlatformIntegrationTests(unittest.TestCase):
    """Tests health, auth/RBAC, RAG, schemes, legal, agriculture, grievances, notifications, analytics, and cooperatives."""

    @classmethod
    def setUpClass(cls) -> None:
        settings = get_settings()
        cls._orig_data_override = Path(_TEST_TMPDIR) / "data"
        cls._orig_data_override.mkdir(parents=True, exist_ok=True)
        # Redirect file storage dirs to temp directory cleanly
        vector_store._index = None
        vector_store._metadata = []
        cls._patches = [
            patch.object(type(settings), "data_dir", property(lambda _self: cls._orig_data_override)),
            patch.object(embedding_service, "embed_texts", side_effect=_fake_embed_texts),
            patch.object(embedding_service, "embed_query", side_effect=_fake_embed_query),
        ]
        for p in cls._patches:
            p.start()

        cls.client_cm = TestClient(app)
        cls.client = cls.client_cm.__enter__()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.client_cm.__exit__(None, None, None)
        for p in cls._patches:
            p.stop()
        shutil.rmtree(_TEST_TMPDIR, ignore_errors=True)

    def test_01_health_and_supported_languages(self):
        r = self.client.get("/health")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.json()["database"]["connected"])

        r_lang = self.client.get("/api/chat/languages")
        self.assertEqual(r_lang.status_code, 200)
        codes = {l["code"] for l in r_lang.json()["languages"]}
        self.assertTrue({"en", "te", "hi", "ta", "kn", "ml"}.issubset(codes))

    def test_02_multilingual_detection_six_languages(self):
        samples = {
            "en": "How do I register a cooperative society under the law?",
            "te": "సహకార సంఘం నమోదు ఎలా చేయాలి?",
            "hi": "सहकारी समिति का पंजीकरण कैसे करें?",
            "ta": "கூட்டுறவு சங்கத்தை எப்படி பதிவு செய்வது?",
            "kn": "ಸಹಕಾರ ಸಂಘವನ್ನು ಹೇಗೆ ನೋಂದಾಯಿಸುವುದು?",
            "ml": "സഹകരണ സംഘം എങ്ങനെ രജിസ്റ്റർ ചെയ്യാം?",
        }
        for expected_code, text in samples.items():
            res = language_service.resolve_languages(text, "auto", None)
            self.assertEqual(res.response_language, expected_code)

        bad_lang = self.client.post("/api/chat", json={"message": "Hello", "language": "xx_invalid"})
        self.assertEqual(bad_lang.status_code, 400)

    def test_03_unconfigured_gemini_graceful_fallback(self):
        r = self.client.get("/api/chat/health")
        self.assertEqual(r.status_code, 200)
        self.assertFalse(r.json()["configured"])

        r_ag = self.client.post("/api/agriculture/chat", json={"message": "Explain crop rotation", "language": "en"})
        self.assertEqual(r_ag.status_code, 503)

    def test_04_user_e2e_journey(self):
        email = f"farmer_e2e_{secrets.token_hex(4)}@example.in"
        pw = "FarmerPass#2026"

        # 1. Register -> 201 & ordinary citizen role
        reg = self.client.post("/api/auth/register", json={
            "full_name": "Ramesh Kumar",
            "email": email,
            "mobile_number": "+91 9876543210",
            "password": pw,
            "confirm_password": pw,
            "state": "Telangana",
            "district": "Warangal",
            "preferred_language": "en",
            "user_type": "Farmer",
        })
        self.assertEqual(reg.status_code, 201, reg.text)
        user_data = reg.json()
        self.assertEqual(user_data["user"]["role"], "citizen")
        token = user_data["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Privilege escalation rejected via profile update
        esc = self.client.patch("/api/users/me", json={"role": "admin"}, headers=headers)
        self.assertEqual(esc.status_code, 403)

        # 2. Ask AI Question (mocked Gemini; empty KB behaves honestly)
        with patch("app.services.gemini_service.gemini_service.generate_reply", return_value="Mocked grounded AI guidance."):
            c1 = self.client.post("/api/chat", json={"message": "What is a cooperative society?", "language": "en"}, headers=headers)
            self.assertEqual(c1.status_code, 200)

            # 3. Upload real PDF document & verify RAG retrieval + citation
            pdf_bytes = _make_sample_pdf(
                "Cooperative Society Registration Rules: Minimum ten promoter members are required for primary society formation and bye-laws filing."
            )
            up = self.client.post(
                "/api/documents/upload",
                files=[("files", ("coop_rules.pdf", pdf_bytes, "application/pdf"))],
                data={"category": "Cooperative Laws"},
                headers=headers,
            )
            self.assertEqual(up.status_code, 200, up.text)
            self.assertEqual(up.json()["uploaded_count"], 1)

            c2 = self.client.post(
                "/api/chat",
                json={"message": "What are cooperative society promoter registration rules?", "language": "en"},
                headers=headers,
            )
            self.assertEqual(c2.status_code, 200)
            chat_res = c2.json()
            self.assertTrue(chat_res["rag_used"])
            self.assertGreaterEqual(len(chat_res["sources"]), 1)
            self.assertEqual(chat_res["sources"][0]["document_name"], "coop_rules.pdf")

        # 4. Schemes & Eligibility & Legal
        sch = self.client.get("/api/schemes")
        self.assertEqual(sch.status_code, 200)
        first_sid = sch.json()["schemes"][0]["scheme_id"]
        self.assertEqual(self.client.get(f"/api/schemes/{first_sid}").status_code, 200)
        el = self.client.post("/api/schemes/eligibility", json={
            "scheme_id": first_sid,
            "state": "Telangana",
            "applicant_type": "Cooperative Member / Farmer",
            "agricultural_activity": "Crop Cultivation",
            "language": "en",
        })
        self.assertEqual(el.status_code, 200)
        self.assertEqual(self.client.get("/api/legal/categories").status_code, 200)

        # 5. Agricultural modules + honest unavailable weather
        self.assertEqual(self.client.get("/api/agriculture/diseases?crop_name=Rice").status_code, 200)
        self.assertEqual(self.client.get("/api/agriculture/pests?crop_name=Cotton").status_code, 200)
        soil = self.client.post("/api/agriculture/soil-health/analyze", json={"ph": 6.8, "nitrogen_status": "Low"})
        self.assertEqual(soil.status_code, 200)
        w = self.client.get("/api/agriculture/weather?state=Telangana&district=Warangal")
        self.assertEqual(w.status_code, 200)
        self.assertFalse(w.json()["available"])
        self.assertIsNone(w.json()["current_weather"])

        # 6. Cooperative Directory
        self.assertEqual(self.client.get("/api/cooperatives/").status_code, 200)
        self.assertEqual(self.client.get("/api/cooperatives/categories").status_code, 200)

        # 7. Submit Grievance, Attach PDF, Track & Receive Notification
        grv = self.client.post("/api/grievances/", json={
            "subject": "Subsidy Credit Delay in Society",
            "category": "Government Scheme Issues",
            "description": "Delayed agricultural subsidy credit update for Kharif cycle.",
            "state": "Telangana",
            "district": "Warangal",
            "preferred_language": "en",
        }, headers=headers)
        self.assertEqual(grv.status_code, 201, grv.text)
        g_id = grv.json()["id"]
        tracking_id = grv.json()["tracking_id"]

        # Reject invalid attachment file type
        bad_att = self.client.post(
            f"/api/grievances/{g_id}/attachments",
            files=[("files", ("bad.exe", b"MZ123", "application/octet-stream"))],
            headers=headers,
        )
        self.assertEqual(bad_att.status_code, 400)

        # Track grievance
        tr = self.client.get(f"/api/grievances/track/{tracking_id}", headers=headers)
        self.assertEqual(tr.status_code, 200)
        self.assertEqual(tr.json()["current_status"], "Submitted")

        # Verify Notification arrived
        notifs = self.client.get("/api/notifications/", headers=headers)
        self.assertEqual(notifs.status_code, 200)
        self.assertGreaterEqual(len(notifs.json()["items"]), 1)

        # Ordinary user blocked from admin endpoints (403)
        for ep in ["/api/admin/grievances/", "/api/analytics/overview", "/api/admin/users", "/api/admin/cooperatives/"]:
            self.assertEqual(self.client.get(ep, headers=headers).status_code, 403)

        # 8. Logout & verify token immediately invalidated
        lo = self.client.post("/api/auth/logout", headers=headers)
        self.assertEqual(lo.status_code, 200)
        self.assertEqual(self.client.get("/api/auth/me", headers=headers).status_code, 401)

    def test_05_admin_e2e_journey(self):
        from scripts.create_admin import provision_administrator
        adm_email = f"super_{secrets.token_hex(4)}@coop.gov.in"
        adm_pw = "SuperAdmin#2026"
        provision_administrator(
            email=adm_email,
            password=adm_pw,
            full_name="Portal Super Admin",
            state="All India",
            district="Delhi",
            role="super_admin",
            allow_additional=True,
        )

        login = self.client.post("/api/auth/login", json={"email": adm_email, "password": adm_pw})
        self.assertEqual(login.status_code, 200)
        adm_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

        # Create a grievance to manage
        cit_email = f"cit2_{secrets.token_hex(4)}@example.in"
        reg_c = self.client.post("/api/auth/register", json={
            "full_name": "Member Two",
            "email": cit_email,
            "password": adm_pw,
            "confirm_password": adm_pw,
            "state": "Karnataka",
            "district": "Mysuru",
        })
        cit_headers = {"Authorization": f"Bearer {reg_c.json()['access_token']}"}
        grv = self.client.post("/api/grievances/", json={
            "subject": "Loan Passbook Correction",
            "category": "Loan and Credit Issues",
            "description": "Passbook ledger discrepancy notice submitted by cooperative member.",
            "state": "Karnataka",
            "district": "Mysuru",
            "preferred_language": "en",
        }, headers=cit_headers)
        gid = grv.json()["id"]

        # Admin views & transitions grievance status cleanly
        self.assertEqual(self.client.get("/api/admin/grievances/", headers=adm_headers).status_code, 200)
        for next_st in ["Under Review", "Assigned", "In Progress", "Resolved"]:
            upd = self.client.patch(
                f"/api/admin/grievances/{gid}/status",
                json={"new_status": next_st, "remarks": f"Transitioned to {next_st}"},
                headers=adm_headers,
            )
            self.assertEqual(upd.status_code, 200)

        # Citizen sees Resolved notification
        n_res = self.client.get("/api/notifications/", headers=cit_headers)
        self.assertEqual(n_res.status_code, 200)
        self.assertGreaterEqual(n_res.json()["total"], 2)

        # Admin Analytics & CSV/PDF Report Exports
        ov = self.client.get("/api/analytics/overview", headers=adm_headers)
        self.assertEqual(ov.status_code, 200)
        self.assertGreaterEqual(ov.json()["resolved_grievances"], 1)

        csv_r = self.client.get("/api/reports/export/csv?report_type=grievances", headers=adm_headers)
        self.assertEqual(csv_r.status_code, 200)
        rows = list(csv.reader(io.StringIO(csv_r.content.decode("utf-8-sig"))))
        self.assertGreaterEqual(len(rows), 4)

        pdf_r = self.client.get("/api/reports/export/pdf?report_type=grievances", headers=adm_headers)
        self.assertEqual(pdf_r.status_code, 200)
        self.assertTrue(pdf_r.content.startswith(b"%PDF-"))

        # Admin manages Cooperative Directory
        soc = self.client.post("/api/admin/cooperatives/", json={
            "society_name": "Verified Admin Test PACS",
            "society_type": "Primary Agricultural Credit Societies (PACS)",
            "state": "Karnataka",
            "district": "Mysuru",
            "description": "Integration test cooperative record.",
            "services": [{"service_name": "Agricultural credit", "service_description": "Crop loans"}],
        }, headers=adm_headers)
        self.assertEqual(soc.status_code, 201)
        sid = soc.json()["id"]
        ver = self.client.patch(
            f"/api/admin/cooperatives/{sid}/verification",
            json={"verification_status": "Verified", "official_source": "Official Test Verification"},
            headers=adm_headers,
        )
        self.assertEqual(ver.status_code, 200)
        self.assertEqual(ver.json()["verification_status"], "Verified")

        # Admin Logout
        self.assertEqual(self.client.post("/api/auth/logout", headers=adm_headers).status_code, 200)
        self.assertEqual(self.client.get("/api/admin/users", headers=adm_headers).status_code, 401)

    def test_06_password_reset_and_rejected_rate_integrity(self):
        email = f"reset_u_{secrets.token_hex(4)}@example.in"
        pw1 = "InitialPass#2026"
        pw2 = "UpdatedPass#2026"
        reg = self.client.post("/api/auth/register", json={
            "full_name": "Reset Tester",
            "email": email,
            "password": pw1,
            "confirm_password": pw1,
            "state": "Telangana",
            "district": "Warangal",
        })
        self.assertEqual(reg.status_code, 201)

        # Unknown and known email return identical message
        fp_unknown = self.client.post("/api/auth/forgot-password", json={"email": "nobody@none.in"})
        fp_known = self.client.post("/api/auth/forgot-password", json={"email": email})
        self.assertEqual(fp_unknown.status_code, 200)
        self.assertEqual(fp_known.status_code, 200)
        self.assertEqual(fp_unknown.json()["message"], fp_known.json()["message"])
        dev_tok = fp_known.json()["dev_reset_token"]
        self.assertIsNotNone(dev_tok)

        # Single-use token resets password cleanly, then rejects reuse
        rp = self.client.post("/api/auth/reset-password", json={
            "token": dev_tok, "new_password": pw2, "confirm_password": pw2
        })
        self.assertEqual(rp.status_code, 200)
        rp_reuse = self.client.post("/api/auth/reset-password", json={
            "token": dev_tok, "new_password": pw2, "confirm_password": pw2
        })
        self.assertEqual(rp_reuse.status_code, 400)

        # Login with new password succeeds; old fails
        self.assertEqual(
            self.client.post("/api/auth/login", json={"email": email, "password": pw1}).status_code,
            401,
        )
        self.assertEqual(
            self.client.post("/api/auth/login", json={"email": email, "password": pw2}).status_code,
            200,
        )


if __name__ == "__main__":
    unittest.main()
