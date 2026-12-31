# VehicleRent · Interactive prototype
![VehicleRent prototype](docs/screens/home.png)

Extract and double-click **Open-Prototype.html** in Chrome or Edge. Give the embedded database a moment to start. Choose **All screens** to jump directly to a view or **Sign in** to choose Customer, Staff or Owner. Use fictional data. The browser stores changes in IndexedDB. Clear site data for this origin or use a fresh browser profile to reset.

PGlite runs the rental rules locally. Identity switches, email and checkout are demonstrations. This project has no connection to the hosted application. The standalone file is included in the ZIP and ignored by Git. Pages builds the source directly.

## Edit and run
Use Node 24 and PowerShell in the folder containing package.json.

```powershell
npm.cmd ci
npm.cmd run dev -- --open
```

To regenerate the offline copy after edits, run these commands.

```powershell
npm.cmd run offline
Copy-Item .\offline\index.html .\Open-Prototype.html -Force
```

![Office demo](docs/screens/dashboard.png)

## Check and publish
After npm ci, use `npm.cmd test` and `npm.cmd run build`. To publish publicly, review Publish.ps1 and run it in this directory. It requires Git and GitHub CLI. Complete browser authorization as mehrabaly. The script creates the named public repository if missing or uses an existing empty one, pushes main, and requests a Pages workflow deployment. Check Actions for the outcome. It never force-pushes.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\Publish.ps1
```

See the [user guide](docs/USER_GUIDE.md), [data model](docs/Design.md), [test record](docs/Testing.md) and [requirements](docs/Traceability.csv). Great Vibes and DM Sans are bundled with their licenses under public/licenses.
Repository target · **mehrabaly/VehicleRent-Prototype**
