# PerspectivePulse

**PerspectivePulse** is a full-stack web application that reviews academic course syllabi for demographic, socioeconomic, religious, and historical representation. Educators and curriculum designers can upload a `.pdf` or `.txt` syllabus (or test with a one-click sample) to extract unique authors, view representation breakdowns across nine dimensions, spot diversity blind spots, and submit or moderate metadata corrections.

---


## Key Features

- **Syllabus Text Extraction & Cleaning**: Parses `.pdf` (via `PdfPig`) and `.txt` syllabi, scrubs noise/boilerplate, normalizes author names, and filters out translators so analytics reflect primary authors.
- **Database-First Caching with AI Fallback**: Checks SQL Server (`PerspectivePulseDb`) first for existing author records. Only uncached authors trigger a Gemini API lookup (`gemini-3.8-flash` with automatic fallback to `gemini-3.5-flash-lite`), dramatically cutting latency and API costs on subsequent reviews.
<img width="950" height="334" alt="image" src="https://github.com/user-attachments/assets/2b4306fe-c0da-4f03-a0a6-971786085918" /><br>
- **Nine-Dimension Representation Dashboard**:
<img width="837" height="770" alt="image" src="https://github.com/user-attachments/assets/da2b7c02-7ad0-46cf-9f43-49d3920cdd28" /><br>
  - Gender Representation
  - Race & Ethnicity
  - Geographic Region / Nationality
  - Historical Era (Birth Century)
  - Religious Affiliation
  - Origin Socioeconomic Class & Adult Socioeconomic Class
  - Disability / Ability Status & LGBTQ+ Identity
- **Automated Diversity & Overlap Insights**:
<img width="1117" height="440" alt="image" src="https://github.com/user-attachments/assets/4e20c8ee-2986-4564-b374-d2010df878f9" /><br>
  - **Missing Representation Alerts**: Flags any charted dimension with 0% variance (e.g., 100% able-bodied or 100% non-LGBTQ+ authors).
  - **Demographic Overlap Clusters**: Highlights when multiple authors share the same race/ethnicity and gender while differing only in secondary traits (such as region, religion, or socioeconomic class).
  - **Repeated Author Detection**: Surfaces duplicate author appearances within a syllabus.
- **Interactive Author Directory**: Searchable and filterable table distinguishing **AI Estimates** from **Human-Reviewed** records.
<img width="833" height="510" alt="image" src="https://github.com/user-attachments/assets/f0e0d879-e97a-4b11-949b-2a6d95d01b89" /><br>

- **Human-in-the-Loop Moderation Workflow**:
  - **Suggest an Edit Modal**: Side-by-side comparison locking current database values on the left while allowing users to submit proposed corrections and citations on the right.<br>
  <img width="606" height="726" alt="image" src="https://github.com/user-attachments/assets/7afce2c9-6c2e-4a88-b734-1d477546b60e" /><br>

  - **Author Review Queue**: Admin moderation view to inspect pending suggestions (resolving foreign-key IDs to human-readable lookup names) and approve or reject updates into the `Authors` table.<br>
  <img width="775" height="368" alt="image" src="https://github.com/user-attachments/assets/d221f548-8f71-4493-a467-6d39f6063d7f" /><br>


---

## Tech Stack

### Backend
- **Framework**: ASP.NET Core Web API (.NET 9.0, C#)
- **Data Access**: Dapper (micro-ORM with parameterized SQL and explicit transactions)
- **Database**: SQL Server LocalDB (`PerspectivePulseDb`)
- **PDF Parsing**: PdfPig
- **AI Integration**: Google Gemini API (`gemini-3.8-flash` + `gemini-3.5-flash-lite` fallback)
- **API Documentation**: Microsoft.AspNetCore.OpenApi + Swashbuckle Swagger UI

### Frontend
- **Framework**: React 19 + TypeScript + Vite
- **Styling & Icons**: Bootstrap 5 + Custom Modular CSS + `lucide-react`

---

## Architecture & Design Decisions

### 1. Layered Architecture & Dependency Injection
`AuditController` acts strictly as a thin HTTP orchestrator, receiving requests and delegating business logic via constructor-injected interfaces (`ITextExtractorService`, `IAuditService`, `IAuthorRepository`). Data transfer objects (DTOs) such as `SuggestedEditRequest` remain decoupled from service dependencies, while all SQL queries and transactions are encapsulated inside `AuthorRepository` using Dapper.

### 2. Normalized Relational Schema (`PerspectivePulseDb`)
Lookup tables (`ReligiousAffiliations`, `SocioeconomicClasses`, and `StatusOptions`) enforce referential integrity across `Authors` and `SuggestedEdits`:
- **`Authors`**: Stores normalized author names, demographic attributes, `DataSource` (`AI_Gemini` vs. `Community_Verified`), `IsVerified` review status, and review timestamps (`CreatedAt`, `ModifiedDate`).
- **`SuggestedEdits`**: Captures nullable proposed field overrides alongside citation notes and a `StatusId` foreign key (`1 = Pending`, `2 = Approved`, `3 = Rejected`). Approving an edit executes a transactional `COALESCE` merge into `Authors` so only modified fields overwrite existing data.

---

## Getting Started

### Prerequisites
- [.NET 9.0 SDK](https://microsoft.com)
- SQL Server LocalDB (included with Visual Studio)
- [Node.js](https://nodejs.org) (v18+)
- A Google Gemini API key

### 1. Database Setup
1. Open SQL Server Management Studio (SSMS) or Visual Studio SQL Server Object Explorer and connect to `(localdb)\MSSQLLocalDB`.
2. Create the `PerspectivePulseDb` database and run your schema scripts to create and seed `ReligiousAffiliations`, `SocioeconomicClasses`, `StatusOptions`, `Authors`, and `SuggestedEdits`.

### 2. Backend Setup (ASP.NET Core API)
1. Navigate to the backend project folder.
2. Configure your connection string and Gemini API key in `appsettings.Development.json` or User Secrets:
   ```json
   {
     "ConnectionStrings": {
       "DefaultConnection": "Server=(localdb)\\MSSQLLocalDB;Database=PerspectivePulseDb;Trusted_Connection=True;"
     },
     "Gemini": {
       "ApiKey": "YOUR_GEMINI_API_KEY"
     }
   }
   ```
3. Run the API (listens on `http://localhost:5184` with CORS enabled for `http://localhost:5173`):
   ```bash
   dotnet run
   ```
   Swagger UI is available at `http://localhost:5184/swagger`.

### 3. Frontend Setup (React + Vite)
1. Navigate to the `perspective-pulse-ui` directory:
   ```bash
   cd perspective-pulse-ui
   npm install
   npm run dev
   ```
2. Open `http://localhost:5173` in your browser and click **"Try with Sample Philosophy Syllabus"** to run an instant review.

---

## Future Enhancements (v2 Roadmap)
- **Add Malware before call to PDFPig**
- **Comparable Reading Recommendations**: Extract `(Author, WorkTitle, Format)` pairs and course/grade level (`High School`, `Undergraduate`, `Graduate`) to suggest comparable works matching the same themes, literary era, and reading level from underrepresented demographics flagged by the review.
- **Exportable Review Reports**: Generate downloadable PDF/CSV summaries for curriculum committee reviews.
- **Role-Based Authentication**: Protect the Author Review Queue tab with JWT/OAuth moderator roles.
