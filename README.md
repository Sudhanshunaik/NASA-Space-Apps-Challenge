# ClearFest 🌬️

ClearFest is a comprehensive air quality monitoring and awareness platform designed specifically for India. It provides real-time AQI (Air Quality Index) data, actionable health information, community engagement through gamified quizzes, and personalized risk assessments to help individuals make informed decisions about their exposure to air pollution.

## 🚀 Key Features

- **Real-Time AQI Monitoring**: Interactive dashboard with state-by-state data visualization, color-coded severity levels, and trend indicators.
- **Personal Exposure Calculator**: Calculate your daily exposure based on activity type, duration, and local AQI.
- **Dynamic Risk Assessment**: Multi-factor calculation considering AQI levels, age groups (child, adult, elderly), and pre-existing health conditions.
- **Gamified Learning**: A reward-based quiz system with server-side validation to educate users about air quality without exposing answers to the client.
- **Air Quality News**: Aggregated news filtered by alerts, positive developments, and research.
- **Health Information Database**: Categorized health impacts by severity and demographics, providing actionable protective recommendations.

## 🛠️ Technology Stack

- **Frontend**: React 18, TypeScript, Vite
- **UI/Styling**: Tailwind CSS (custom design tokens), Shadcn/ui (Radix Primitives)
- **State Management**: TanStack Query (React Query)
- **Routing**: React Router DOM v6
- **Backend & Database**: Lovable Cloud (Supabase), PostgreSQL
- **Serverless**: Deno-based Edge Functions

## ⚙️ Getting Started

### Prerequisites

- Node.js & npm installed

### Local Development

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Sudhanshunaik/NASA-Space-Apps-Challenge.git
   cd NASA-Space-Apps-Challenge
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment variables:**
   Create a `.env` file in the root directory and add your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key
   VITE_SUPABASE_PROJECT_ID=your_project_id
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```

5. Open your browser and visit `http://localhost:8080` (or the port specified in your terminal).

## 🔒 Security Architecture

- **Row Level Security (RLS)**: Implemented on all Supabase tables to ensure users can only access appropriate data (e.g., users can only view/edit their own rewards).
- **Secure Quiz Validation**: Quiz correct answers are never exposed to the client. Validation occurs entirely via secure Supabase Edge Functions.

## 📚 Project Documentation

For a more detailed breakdown of the database schema, edge functions, UI components, and API integration points, please refer to the [Project Documentation](PROJECT_DOCUMENTATION.md) file included in this repository.
