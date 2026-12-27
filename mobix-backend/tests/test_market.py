from io import BytesIO
import os
import unittest
from unittest.mock import patch

from app import create_app, db
from flask_jwt_extended import create_access_token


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
                    images=[(BytesIO(b"mock"), x) for x in ("a.jpg", "b.jpg")])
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
        self.assertEqual(self.client.delete(path, headers=self.auth()).status_code, 200)
        self.assertEqual(self.client.get(path).status_code, 404)
        self.assertFalse(self.client.get("/api/listings/my", headers=self.auth()).json["listings"])
        self.assertEqual(send(2, 1), 404)
        self.assertEqual(len(self.client.get("/api/messages/1/1", headers=self.auth(2)).json["messages"]), 2)
