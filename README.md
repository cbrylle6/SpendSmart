# SpendSmart

Group PennyWise

Castro, Brylle Kent  

Barro, Myke Nathanniel 

Owerta, Lance M.

Molinas, Ruben

Davidon, Michael


**AI-Assisted Student Expense Tracking and Budget Management System**

SpendSmart helps students record daily expenses, organize them into categories, set weekly or monthly budgets, and see where their money goes. A trained text-classification model suggests the category of an expense from its description.

## Main features

1. **Expense tracking**: add, view, edit and delete expenses; search and filter by category and date.
2. **Budget management with alerts**: weekly or monthly limits (overall or per category), usage bars, and warning notifications when a limit is near or exceeded.
3. **Dashboard**: spending summary, budget status, charts and recent transactions, read from the database.
4. **Reports**: daily, weekly and monthly spending, category breakdown and spending history.
5. **Accounts and roles**: register, log in, hashed passwords, protected pages. Students manage their own data. Administrators view users, suspend or reactivate student accounts, and monitor system activity.

Students also see a **Categories** page: the categories are predefined and shared, and the page shows spending per category.

**Emerging technology: AI-assisted expense categorization.** While a student types an expense description, a TF-IDF + Logistic Regression model suggests a category. The student can correct it before saving.

## Technology

| Part | Technology |
|---|---|
| Frontend | React + Vite, custom CSS, Recharts, React Router |
| Backend | Node.js + Express.js, mysql2, JWT, bcryptjs, express-validator |
| Database | MySQL (developed on MySQL LTS 8.4) |
| AI service | Python 3.13, scikit-learn, pandas, Flask |

## Project structure

```
SpendSmart/
├── client/        React app (port 5173)
├── server/        Express API (port 5000)
├── ml-model/      Python: dataset, training script, prediction service (port 5001)
├── database/      spendsmart_db.sql (tables and the 10 default categories)
└── docs/          spendsmart_erd.png (entity relationship diagram)
```

## Requirements

- **Node.js** 18 or newer
- **MySQL** 8.x (MySQL Workbench or phpMyAdmin to import the SQL file)
- **Python** 3.12 or 3.13 (on Windows, install it with the Python install manager and use the `py` command)

## Installation

Run each step from the `SpendSmart` project folder.

### 1. Database

1. Start MySQL.
2. Import `database/spendsmart_db.sql`. In MySQL Workbench use **File, Open SQL Script**, choose the file and run it. In phpMyAdmin use the **Import** tab.
3. This creates the database `spendsmart_db` with six tables (`users`, `categories`, `expenses`, `budgets`, `notifications`, `activity_logs`) and 10 categories.

> Only one MySQL server should use port 3306. If XAMPP's MySQL and a separate MySQL are both installed, run only one of them, otherwise the app may connect to a different database than the one you imported into.

### 2. Server

```
cd server
npm install
```

Create a file named `.env` in the `server` folder (copy `.env.example`) and fill it in:

| Variable | Meaning | Example |
|---|---|---|
| `PORT` | API port | `5000` |
| `DB_HOST` | Database host | `127.0.0.1` |
| `DB_PORT` | Database port | `3306` |
| `DB_USER` | Database user | `root` |
| `DB_PASSWORD` | Database password (empty if none) | |
| `DB_NAME` | Database name | `spendsmart_db` |
| `JWT_SECRET` | Long random secret that signs login tokens | see below |
| `JWT_EXPIRES_IN` | How long a login lasts | `7d` |
| `CLIENT_URL` | Address of the React app (must match exactly) | `http://localhost:5173` |
| `ML_SERVICE_URL` | Address of the AI service | `http://127.0.0.1:5001` |

To generate a secret for `JWT_SECRET`:

```
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Optional: create the test accounts and sample data.

```
npm run seed
```

### 3. AI service

```
cd ml-model
py -3.13 -m venv venv
.\venv\Scripts\python -m pip install -r requirements.txt
.\venv\Scripts\python train_model.py
```

Training reads `dataset.csv`, prints its accuracy, and creates `model.joblib` and `metrics.json`.

### 4. Client

```
cd client
npm install
```

Optional: set `VITE_API_URL` in a `client/.env` file if the API is not at `http://localhost:5000/api`.

## Running the app

Start these four things, each in its own terminal, then open **http://localhost:5173**.

| # | What | Folder | Command | Ready when it shows |
|---|---|---|---|---|
| 1 | MySQL | | start the MySQL service | |
| 2 | API | `server` | `npm run dev` | `SpendSmart API running on http://localhost:5000` |
| 3 | AI service | `ml-model` | `.\venv\Scripts\python predict_service.py` | `Prediction service running on http://127.0.0.1:5001` |
| 4 | React app | `client` | `npm run dev` | `Local: http://localhost:5173/` |

Quick checks: `http://localhost:5000/api/health` should show `{"status":"ok","database":"connected"}`, and `http://127.0.0.1:5001/health` should list the 10 categories.

The app still works without the AI service. The suggestion box then says suggestions are not available, and the student chooses the category manually.

## Test accounts (created by `npm run seed`)

| Role | Email | Password |
|---|---|---|
| Student | `student@spendsmart.test` | `Student123!` |
| Administrator | `admin@spendsmart.test` | `Admin123!` |

New accounts registered in the app are always students. Change these passwords or delete these accounts before using the app for anything other than testing.

## How the AI categorization works

**Training** (`ml-model/train_model.py`):

1. `dataset.csv` holds 532 example expense descriptions, each with its correct category.
2. **TF-IDF** turns each description into numbers: which words and which 2 to 4 letter groups it contains, weighted by how distinctive they are. The letter groups help with spelling variations such as "Jolibee".
3. **Logistic Regression** learns which of those numbers point to which of the 10 categories.
4. The script measures accuracy and saves the model to `model.joblib`.

**Predicting** (`ml-model/predict_service.py`):

1. The student types a description in the Add Expense form.
2. React sends it to the Express API, which asks the Python service.
3. The model converts the text to numbers the same way and returns a probability for every category. The best three are returned.
4. The form selects the best category if the model is at least 40% confident. Otherwise it shows its best guess and leaves the choice to the student. The student can always change it.
5. The saved expense records what the AI predicted, its confidence, and whether the student corrected it (`ai_predicted_category_id`, `ai_confidence`, `ai_was_corrected`).

This is a trained model. It does not match keywords: nothing in the code maps a word to a category.

**Accuracy** (from `train_model.py`):

| Test | Result | Note |
|---|---|---|
| 5-fold cross-validation | about 67% | The more cautious number, on unfamiliar descriptions |
| Held-out set (`evaluation.csv`, 79 examples) | about 97% | Written by hand with everyday wording, so it is easier than real life |

The dataset is small and hand-written, so unusual descriptions may get a low-confidence or wrong suggestion. To improve the model, add rows to `dataset.csv` and run `train_model.py` again.

## API overview

All routes except register, login and health need a login token (`Authorization: Bearer <token>`).

| Area | Routes |
|---|---|
| Health | `GET /api/health` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/password` |
| Expenses | `GET, POST /api/expenses`, `GET, PUT, DELETE /api/expenses/:id` |
| Categories | `GET /api/categories`, `GET /api/categories/summary` |
| Budgets | `GET, POST /api/budgets`, `GET, PUT, DELETE /api/budgets/:id` |
| Dashboard | `GET /api/dashboard` |
| Reports | `GET /api/reports?from=&to=&group=day\|week\|month` |
| Notifications | `GET /api/notifications`, `POST /api/notifications/read-all` |
| AI | `POST /api/predict/category` |
| Admin (administrators only) | `GET /api/admin/overview`, `GET /api/admin/users`, `PUT /api/admin/users/:id/status`, `GET /api/admin/activity` |

## Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| Login page says "Cannot reach the server" | The API is not running. Start it (`npm run dev` in `server`) and check `/api/health`. |
| Same message, but the API is running | Open the app at exactly `http://localhost:5173`. Another address is blocked by CORS. |
| Health check shows a database error | MySQL is not running, or the `.env` password or database name is wrong. |
| An account you created is missing | Two MySQL servers share port 3306 and the app is connected to the other one. Run only one. |
| `Port 5000 is already in use` | An old server is still running. Stop all Node processes and start again. |
| Suggestion box says AI is not available | The AI service is not running, or the server was not restarted after adding `ML_SERVICE_URL`. |
| `Python was not found` | Install Python with the Python install manager and use `py -3.13` instead of `python`. |
| `model.joblib not found` | Run `train_model.py` once before starting the AI service. |
| PowerShell blocks `npm` ("running scripts is disabled") | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, or use Command Prompt. |

## Limitations

- Categories are predefined. Students cannot add, edit or delete categories, because the AI model is trained on exactly those 10.
- There is no income or balance tracking, only expenses and budgets.
- There is no "forgot password" feature.
- Budget alerts are created when an expense or budget is added or edited, not on a timer.
- Weeks run Monday to Sunday.
- Administrators see account details, counts and activity events, but not the contents of students' expenses.

## Manual test checklist

Tick each item after trying it.

- [ ] Register, log in, log out; protected pages redirect to login
- [ ] Add, edit, delete, search and filter expenses
- [ ] AI suggests a category while typing; correcting it is saved (`ai_was_corrected = 1`)
- [ ] Budget created; warning and over-budget notifications appear once each
- [ ] Dashboard totals match the Expenses page; Reports totals match the Dashboard
- [ ] Categories page totals match the Expenses page
- [ ] Settings: change name and password
- [ ] Admin: user list, suspend and reactivate a student, activity feed updates
- [ ] A student cannot open the admin page
=======
# SpendSmart
>>>>>>> 133e0e868ddcecfa1918157562f65be21300814f
