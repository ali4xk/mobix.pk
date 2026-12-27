from io import BytesIO
from PIL import Image
import os
import unittest
from unittest.mock import patch

from app import create_app, db
from flask_jwt_extended import create_access_token


def photo():
    output = BytesIO()
    Image.new("RGB", (32, 32), "blue").save(output, "PNG")
    output.seek(0)
    return output


class Marketplace(unittest.TestCase):
    def setUp(self):
        with patch("app.database_url", "sqlite://"), patch.dict(os.environ, JWT_SECRET_KEY="t" * 40):
            self.app = create_app()
        self.app.testing = True
        ctx = self.app.app_context()
        ctx.push()
        self.addCleanup(ctx.pop)
        db.create_all()
        from app.models import User
        for name in ("Seller", "Buyer", "Other"):
            db.session.add(User(name=name, email=name+"@example.org", phone=name, password_hash="unused"))
        db.session.commit()
        self.client = self.app.test_client()

    def auth(self, user=1):
        return {"Authorization": "Bearer " + create_access_token(identity=str(user))}

    def post(self, category="mobile"):
        data = dict(title="Pixel 7", price="50000", city="Lahore", brand="Google",
                    model="Pixel", category=category, condition="Good",
                    images=[(photo(), x) for x in ("a.jpg", "b.jpg")])
        with patch("app.routes.listings.upload_image", return_value="https://example.org/photo"):
            response = self.client.post("/api/listings", data=data, headers=self.auth())
        self.assertEqual(response.status_code, 201)
        return "/api/listings/" + str(response.json["listing_id"])

    def test_catalog(self):
        from app.routes.listings import VALID_CATEGORIES
        for category in VALID_CATEGORIES:
            path = self.post(category)
            listing = self.client.get(path).json
            self.assertEqual(listing["seller_name"], "Seller")
            self.assertNotIn("phone", listing)
            self.assertEqual(len(listing["images"]), 2)
            self.assertEqual(self.client.get("/api/listings?category="+category).json["total"], 1)
        page = self.client.get("/api/listings?search=pixel&city=Lahore&page=2&per_page=5").json
        self.assertEqual(len(page["listings"]), 5)
        self.assertEqual(page["total"], len(VALID_CATEGORIES))

    def test_invalid_filters(self):
        for query in ("page=abc", "per_page=999", "min_price=-3", "min_price=8&max_price=4"):
            self.assertEqual(self.client.get("/api/listings?"+query).status_code, 400)

    def test_ownership_and_updates(self):
        path = self.post()
        for payload in ({"price": -1}, {"price": 1.2}, {"category": "bad"}, {"status": "bad"}, {"title": " "}):
            self.assertEqual(self.client.put(path, json=payload, headers=self.auth()).status_code, 400)
        self.assertEqual(self.client.put(path, json={"price": 1}, headers=self.auth(2)).status_code, 403)
        self.assertEqual(self.client.delete(path, headers=self.auth(2)).status_code, 403)
        self.assertEqual(self.client.put(path, json={"price": "45000", "category": "accessory"}, headers=self.auth()).status_code, 200)
        self.assertEqual(self.client.get(path).json["price"], 45000)
        self.client.put(path, json={"status": "sold"}, headers=self.auth())
        self.assertEqual(self.client.get("/api/listings").json["total"], 0)

    def test_chat_and_removal(self):
        path = self.post()
        def send(sender, receiver):
            return self.client.post("/api/messages", headers=self.auth(sender),
                                    json=dict(receiver_id=receiver, listing_id=1, content="Hello")).status_code
        self.assertEqual(send(2, 3), 403)
        self.assertEqual(send(1, 3), 403)
        self.assertEqual(send(2, 1), 201)
        self.assertEqual(send(1, 2), 201)
        inbox = self.client.get("/api/messages/conversations", headers=self.auth(2)).json["conversations"]
        self.assertEqual(len(inbox), 1)
        self.assertEqual(inbox[0]["other_user_name"], "Seller")
        self.assertFalse(self.client.get("/api/messages/conversations", headers=self.auth(3)).json["conversations"])
        self.assertEqual(self.client.delete(path, headers=self.auth()).status_code, 200)
        self.assertEqual(self.client.get(path).status_code, 404)
        self.assertFalse(self.client.get("/api/listings/my", headers=self.auth()).json["listings"])
        self.assertEqual(send(2, 1), 404)
        self.assertEqual(len(self.client.get("/api/messages/1/1", headers=self.auth(2)).json["messages"]), 2)

    def test_registration_and_login(self):
        account = dict(name=" Ada ", phone="+92 300 1234567", email="Ada@Example.org ",
                       password="long test password")
        response = self.client.post("/api/auth/register", json=account)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json["user"]["phone"], "03001234567")
        self.assertEqual(response.json["user"]["name"], "Ada")
        for changed in (dict(email="ada@example.org"), dict(email="other2@example.org", phone="03001234567")):
            self.assertEqual(self.client.post("/api/auth/register", json=account | changed).status_code, 409)
        login = self.client.post("/api/auth/login", json=account)
        self.assertEqual(login.status_code, 200)
        me = self.client.get("/api/auth/me", headers={"Authorization": "Bearer " + login.json["token"]})
        self.assertEqual(me.json["email"], "ada@example.org")
        self.assertNotIn("password_hash", me.json)
        self.assertEqual(self.client.post("/api/auth/login", json=account | {"password": "wrong"}).status_code, 401)

    def test_invalid_registration(self):
        account = dict(name="Ada", phone="03001234567", email="ada@example.org", password="password123")
        for changed in (dict(name=" "), dict(email="bad"), dict(phone=[]), dict(password="short"), dict(password={})):
            self.assertEqual(self.client.post("/api/auth/register", json=account | changed).status_code, 400)
        self.assertEqual(self.client.post("/api/auth/login", json=[]).status_code, 400)

    def test_sessions(self):
        from datetime import timedelta
        expired = create_access_token(identity="1", expires_delta=timedelta(seconds=-10))
        for headers in ({}, {"Authorization": "Bearer invalid"}, {"Authorization": "Bearer "+expired}, self.auth(999)):
            for path in ("/api/listings/my", "/api/auth/me", "/api/messages/conversations"):
                response = self.client.get(path, headers=headers)
                self.assertEqual(response.status_code, 401)
                self.assertIn("error", response.json)

    def upload(self, files):
        response = self.client.post("/api/listings", headers=self.auth(), data=dict(
            title="Tablet", price="4000", city="Lahore", brand="Example", model="B",
            category="tablet", condition="Good", images=[(f, "photo.jpg") for f in files]))
        self.addCleanup(response.request.close)
        self.addCleanup(response.request.environ["wsgi.input"].close)
        self.addCleanup(response.close)
        return response

    def test_reject_bad_files_before_upload(self):
        with patch("app.routes.listings.upload_image") as upload:
            for files in ([photo()], [photo(), BytesIO(b"bad")], [photo() for _ in range(9)],
                          [photo(), BytesIO(b"a" * (5 * 1024 * 1024 + 1))]):
                self.assertEqual(self.upload(files).status_code, 400)
            upload.assert_not_called()

    def test_cloudinary_request(self):
        from types import SimpleNamespace
        response = SimpleNamespace(status=200, data=b'{"secure_url":"https://example.org/test.jpg"}')
        with patch.dict(os.environ, CLOUDINARY_CLOUD_NAME="test", CLOUDINARY_API_KEY="fake",
                        CLOUDINARY_API_SECRET="test-only"), patch("cloudinary.uploader._http.request", return_value=response) as http:
            self.assertEqual(self.upload([photo(), photo()]).status_code, 201)
            self.assertEqual(http.call_count, 2)
            fields = dict(http.call_args.kwargs["fields"])
            self.assertTrue(fields["public_id"].startswith("mobix/"))
            self.assertEqual(Image.open(BytesIO(fields["file"][1])).format, "JPEG")

    def test_upload_rollback(self):
        with self.assertLogs(self.app.logger, level="ERROR"), patch("app.routes.listings.upload_image", side_effect=["https://example.org/1", OSError()]) as upload, \
                patch("app.routes.listings.remove_image") as cleanup:
            self.assertEqual(self.upload([photo(), photo()]).status_code, 503)
            cleanup.assert_called_once_with(upload.call_args_list[0].args[1])
        self.assertEqual(self.client.get("/api/listings").json["total"], 0)

    def test_health_and_errors(self):
        self.assertEqual(self.client.get("/api/health").json, {"status": "ok"})
        self.assertIn("error", self.client.get("/api/listings/999").json)
        self.app.config["MAX_CONTENT_LENGTH"] = 100
        self.assertEqual(self.upload([photo(), photo()]).status_code, 413)

    def test_price_order_and_saved_filter(self):
        first = self.post()
        second = self.post()
        self.client.put(first, headers=self.auth(), json={"price": 90000})
        def get(params):
            return self.client.get("/api/listings?" + params)
        self.assertEqual(get("sort=low&per_page=1").json["listings"][0]["price"], 50000)
        self.assertEqual(get("sort=high&per_page=1").json["listings"][0]["price"], 90000)
        ids = "ids=" + first.split("/")[-1] + "," + second.split("/")[-1]
        self.assertEqual(get(ids).json["total"], 2)
        self.client.delete(first, headers=self.auth())
        self.assertEqual(get(ids).json["total"], 1)
        self.assertEqual(get("ids=invalid").status_code, 400)
