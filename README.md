# PropGem Project (Frontend & Backend)

## Project Overview
This project consists of two main components: a React frontend and a FastAPI Python backend.
-   **Frontend:** Built with React and Vite, utilizing Tailwind CSS for styling. It's designed to display NBA betting analytics by consuming data from the FastAPI backend.
-   **Backend:** A Python FastAPI application responsible for handling complex MongoDB queries for NBA betting analytics, such as Hit Rates and Defense vs. Position.

## Frontend Setup, Building, and Running

To get started with the PropGem frontend, follow these steps:

1.  **Navigate to the Frontend Directory:**
    ```bash
    cd propgem-frontend
    ```

2.  **Install Dependencies:**
    ```bash
    npm install
    ```

3.  **Configure API Base URL (Optional but Recommended):**
    If your FastAPI backend is running on a different port or host than the default `http://localhost:8000`, create a `.env` file in the frontend root directory (`propgem-frontend/.env`) and add your backend's URL:
    ```
    VITE_API_BASE_URL=http://your-fastapi-backend-url:port
    ```
    For local development, the default `http://localhost:8000` set in `App.jsx` will likely suffice if the backend is also run locally.

4.  **Start Development Server:**
    To run the application in development mode with hot-module replacement:
    ```bash
    npm run dev
    ```
    This will typically start the server at `http://localhost:5173`.

5.  **Build for Production:**
    To create an optimized production build:
    ```bash
    npm run build
    ```
    The build artifacts will be located in the `dist/` directory.

6.  **Preview Production Build:**
    To locally preview the production build:
    ```bash
    npm run preview
    ```

7.  **Run Linting:**
    To check for code quality and style issues using ESLint:
    ```bash
    npm run lint
    ```

## Frontend Development Conventions
*   **Framework:** React for building user interfaces.
*   **Build Tool:** Vite for fast development and optimized production builds.
*   **Styling:** Tailwind CSS for utility-first CSS styling (inferred from `tailwind.config.js`, `postcss.config.js`).
*   **Code Quality:** ESLint is configured to maintain code quality and consistency (inferred from `eslint.config.js`).
*   **Entry Point:** The application starts rendering from `src/main.jsx`, which mounts the `App` component.
*   **Main Component:** `src/App.jsx` serves as the primary application component.

## Backend Setup, Building, and Running

**Note:** The backend `main.py` is located in the root directory of this project.

1.  **Navigate to the Backend Directory:**
    ```bash
    cd .
    ```
    (You should already be in the root directory for this step)

2.  **Install Python Dependencies:**
    You will need to install the necessary Python packages. It is recommended to use a virtual environment.
    First, create a `requirements.txt` file in the backend root directory (`./requirements.txt`) with the following content:
    ```
    fastapi
    uvicorn[standard]
    pymongo
    python-dotenv
    ```
    Then install them:
    ```bash
    python -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt
    ```

3.  **Configure MongoDB Connection:**
    Create a `.env` file in the backend root directory (`./.env`) to store your MongoDB connection details:
    ```
    MONGO_URI="mongodb://localhost:27017/"
    DB_NAME="nba_data"
    ```
    **Important:** Update `MONGO_URI` and `DB_NAME` to match your actual MongoDB setup.

4.  **Run the FastAPI Backend:**
    Ensure your virtual environment is active, then run the FastAPI application:
    ```bash
    uvicorn main:app --reload
    ```
    This will start the backend server, typically on `http://127.0.0.1:8000`.

## Backend Development Conventions
*   **Framework:** FastAPI for building the REST API.
*   **Database:** MongoDB for data storage (requires `pymongo`).
*   **Environment Variables:** Uses `python-dotenv` for managing environment variables (e.g., `MONGO_URI`, `DB_NAME`).
*   **Asynchronous Operations:** FastAPI supports asynchronous endpoint handling.
*   **CORS:** Configured to allow communication from the frontend (localhost:3000, localhost:5173).

## Deployment Suggestions (Google Cloud Platform)
*   **FastAPI Backend:** Deploy to Google Cloud Run (serverless containers). You'll need to create a `Dockerfile` for `main.py`.
*   **React Frontend:** Host the static React application using Firebase Hosting or a separate Google Cloud Run service.

## Next Steps to Full Functionality:
1.  **Configure MongoDB:** Update the database connection details and ensure your MongoDB instance is running and contains the necessary `nba_data` database with `stats`, `players`, `games`, and `teams` collections as expected by `main.py`.
2.  **Containerize FastAPI:** Create a `Dockerfile` for your `main.py` application if deploying to Cloud Run.
3.  **Deploy Backend:** Deploy the containerized FastAPI application to Google Cloud Run.
4.  **Update Frontend URL:** Once the FastAPI API is deployed, update the `VITE_API_BASE_URL` constant in the frontend's `.env` file with the live URL provided by Cloud Run.
5.  **Deploy Frontend:** Host the React application.
