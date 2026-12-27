# Mobix.pk

[Mobix](https://www.mobix.com.pk/) is a Pakistani marketplace for used electronics. Phones and accessories appear first across 12 categories. Buyers can search by product, filter by city, price and condition, and message sellers. Sellers can post, edit, mark sold and remove ads.

This branch uses React, Vite and CSS in `mobix-frontend`, with Flask, SQLAlchemy and JWT authentication in `mobix-backend`. PostgreSQL stores marketplace data and Cloudinary stores listing photos.

## Local setup on Windows

Use Python 3.12 and Node.js 22.12 or newer. Run the following in PowerShell from the repository root.

```powershell
cd mobix-backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item -Path .env.example -Destination .env -Confirm
.\.venv\Scripts\python.exe -c "import secrets; print(secrets.token_urlsafe(48))"
```

On first setup, put the generated value in the local `JWT_SECRET_KEY` setting. Keep existing environment files if already configured. The example uses a development SQLite database. For PostgreSQL, point `DATABASE_URL` to a dedicated development database. Use separate Cloudinary test credentials to publish photos. Never commit credentials or put them in Vite variables.

```powershell
.\.venv\Scripts\python.exe run.py
```

The API starts on port 5000. Open [the health endpoint](http://localhost:5000/api/health) to check database connectivity. Startup creates missing tables. It does not migrate existing tables.

In a second terminal at the repository root, start the frontend.

```powershell
cd mobix-frontend
npm ci
npm run dev
```

Visit [the local app](http://localhost:5173). Development defaults to the local API. Set `VITE_API_URL` in a local frontend environment file to change it. Include the final `/api` segment.

## Checks before deployment

- From the backend folder run `python -m unittest discover -s tests` with the virtual environment active. These tests use an isolated SQLite database and simulated Cloudinary responses.
- From the frontend folder run `npm run lint -- src` and `npm run build`.
- Test two accounts on staging. Follow a protected link through registration, reload, post an ad, edit its price, find it from another account and exchange messages. Mark it sold and confirm it leaves search. Remove it and confirm the conversation remains available.
- Verify photo order and orientation with real Cloudinary uploads. Use 2–8 still JPEG, PNG or WebP photos per listing, up to 5 MB and 20 megapixels each. The server converts them to JPEG and limits the longest side to 2048 pixels. Edits keep the original photos.
- Test direct navigation and refresh on listing, dashboard and message URLs. Check signed-out redirects, sign-in, logout across tabs and rejected sessions.

## Hosting

Deploy the API before the frontend. The backend entry point is `run:app`. Use the hosting provider's production WSGI server. Configure PostgreSQL, a unique JWT secret and Cloudinary credentials on the server. Set `FRONTEND_ORIGINS` to a comma-separated list of exact frontend origins. The production defaults allow the apex and www Mobix domains. Add the staging origin explicitly on the staging API.

Build the frontend from `mobix-frontend` with `npm run build` and serve `dist`. Set `VITE_API_URL` before building a preview to keep it on staging. Production builds default to the existing Render API. Vercel rewrites support browser refreshes on client routes.

## Current limits

Condition grades come from sellers. Mobix does not verify identity, ownership or IMEI status, process payments or provide escrow. Removal hides the ad but retains its data, photos and conversation history. Messaging refreshes every ten seconds while the tab is visible.

## License

Developed by Muhammad Ali. All rights reserved. See LICENSE.
