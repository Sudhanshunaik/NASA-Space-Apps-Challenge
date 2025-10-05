# ClearFest - Complete Project Documentation

## Overview
ClearFest is an air quality monitoring and awareness platform for India, providing real-time AQI data, health information, community engagement through quizzes, and personalized risk assessments.

## Technology Stack
- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS with custom design tokens
- **UI Components**: Shadcn/ui (Radix UI primitives)
- **Routing**: React Router DOM v6
- **State Management**: TanStack Query (React Query)
- **Backend**: Lovable Cloud (Supabase)
- **Database**: PostgreSQL
- **Edge Functions**: Deno-based serverless functions

## Project Structure

```
src/
├── components/
│   ├── ui/                    # Shadcn UI components
│   ├── Navbar.tsx            # Main navigation
│   ├── Hero.tsx              # Landing page hero section
│   ├── Dashboard.tsx         # AQI data dashboard
│   ├── StateMap.tsx          # Interactive India state map
│   ├── ImpactStats.tsx       # Statistical visualizations
│   ├── CommunityLeaderboard.tsx  # User rankings
│   ├── AQICard.tsx           # Individual AQI display cards
│   ├── ExposureCalculator.tsx    # Personal exposure calculator
│   ├── DataSources.tsx       # Data source information
│   └── Footer.tsx            # Footer component
├── pages/
│   ├── Index.tsx             # Home page (/)
│   ├── Explore.tsx           # Data exploration (/explore)
│   ├── Calculator.tsx        # Exposure calculator (/calculator)
│   ├── Rewards.tsx           # Quiz system (/rewards)
│   ├── News.tsx              # News articles (/news)
│   ├── Health.tsx            # Health information (/health)
│   ├── Risk.tsx              # Personal risk assessment (/risk)
│   └── NotFound.tsx          # 404 page
├── integrations/supabase/
│   ├── client.ts             # Supabase client (auto-generated)
│   └── types.ts              # Database types (auto-generated)
├── hooks/
│   ├── use-mobile.tsx        # Mobile detection hook
│   └── use-toast.ts          # Toast notifications hook
├── lib/
│   └── utils.ts              # Utility functions
├── App.tsx                   # Main app component with routing
├── main.tsx                  # Application entry point
└── index.css                 # Global styles + design tokens

supabase/
├── functions/
│   └── validate-quiz-answer/ # Edge function for quiz validation
├── migrations/               # Database migration files
└── config.toml              # Supabase configuration
```

## Pages & Routes

### 1. Home Page (`/`)
**Components**: Hero, DataSources, Navbar, Footer
**Purpose**: Landing page with introduction and data sources

### 2. Explore Page (`/explore`)
**Components**: Dashboard, StateMap, ImpactStats, CommunityLeaderboard
**Purpose**: Real-time AQI monitoring across India
**Features**:
- Interactive dashboard with AQI metrics
- State-by-state data visualization
- Community statistics
- Leaderboard system

### 3. Calculator Page (`/calculator`)
**Components**: ExposureCalculator
**Purpose**: Personal air pollution exposure calculation
**Features**:
- Time spent calculation
- AQI level input
- Activity-based exposure metrics

### 4. Rewards Page (`/rewards`)
**Purpose**: Gamified quiz system
**Features**:
- Multiple-choice questions about air quality
- Point-based reward system
- Progress tracking
- Server-side answer validation
**Security**: Correct answers never exposed to client

### 5. News Page (`/news`)
**Purpose**: Air quality news and updates
**Features**:
- Article filtering by category (alert, positive, research)
- Summaries and full content
- External links to sources
**Data Source**: `news_articles` table

### 6. Health Page (`/health`)
**Purpose**: Health impact information
**Features**:
- Health condition listings
- Affected groups information
- Category-based filtering (respiratory, cardiovascular, vulnerable_groups)
- Severity indicators
**Data Source**: `health_info` table

### 7. Risk Page (`/risk`)
**Purpose**: Personal risk assessment
**Features**:
- Dynamic risk calculation based on:
  - Current AQI level
  - Age group (child, adult, elderly)
  - Pre-existing health conditions
- Risk factors display
- Protection measures recommendations
- Risk level explanations

## Database Schema

### Tables

#### 1. `quiz_questions`
```sql
- id: uuid (PK)
- question: text
- options: jsonb (array of answer options)
- correct_answer: text (NOT exposed to client)
- points: integer
- category: text
- created_at: timestamp
```
**Access**: Via `get_quiz_questions()` function only
**RLS**: Direct SELECT revoked for security

#### 2. `news_articles`
```sql
- id: uuid (PK)
- title: text
- content: text
- summary: text
- source: text
- url: text
- image_url: text
- published_at: timestamp
- category: text (alert/positive/research)
- created_at: timestamp
```
**RLS Policy**: Public read access

#### 3. `health_info`
```sql
- id: uuid (PK)
- title: text
- description: text
- category: text
- severity: text
- affected_groups: jsonb
- recommendations: text
- created_at: timestamp
```
**RLS Policy**: Public read access

#### 4. `user_rewards`
```sql
- id: uuid (PK)
- user_id: uuid
- total_points: integer
- questions_answered: integer
- correct_answers: integer
- created_at: timestamp
- updated_at: timestamp
```
**RLS Policies**: 
- Users can view their own rewards
- Users can insert their own rewards
- Users can update their own rewards

### Database Functions

#### 1. `validate_quiz_answer(question_id, user_answer)`
**Type**: Security Definer Function
**Purpose**: Server-side answer validation without exposing correct answers
**Returns**: 
```json
{
  "is_correct": boolean,
  "points": integer,
  "correct_answer": text (only if incorrect)
}
```
**Security**: `SET search_path = public` to prevent SQL injection

#### 2. `get_quiz_questions()`
**Type**: Security Definer Function
**Purpose**: Retrieve quiz questions without correct_answer field
**Returns**: Array of quiz questions (excluding correct_answer)
**Security**: `SET search_path = public`

#### 3. `update_updated_at_column()`
**Type**: Trigger Function
**Purpose**: Auto-update updated_at timestamp on record changes

## Edge Functions

### `validate-quiz-answer`
**Path**: `/supabase/functions/validate-quiz-answer`
**Method**: POST
**Purpose**: HTTP endpoint for quiz answer validation
**Request Body**:
```json
{
  "question_id": "uuid",
  "user_answer": "string"
}
```
**Response**:
```json
{
  "is_correct": boolean,
  "points": number,
  "correct_answer": string | null
}
```
**Security Features**:
- CORS enabled for web app access
- Calls secure database function
- No direct SQL execution
- Input validation

## Security Implementation

### Quiz Security (Preventing Answer Exposure)
1. **Database Level**:
   - `correct_answer` column never exposed via queries
   - Security definer functions with fixed search_path
   - Direct table access revoked for anon/authenticated roles
   
2. **Application Level**:
   - Questions fetched via `get_quiz_questions()` function
   - Answer validation via edge function call
   - No client-side answer checking

3. **Network Level**:
   - Server-side validation only
   - Edge function with CORS protection
   - No correct answers in API responses until after submission

### RLS Policies
- Public tables: `quiz_questions`, `news_articles`, `health_info`
- User-specific: `user_rewards` (own records only)
- All policies follow principle of least privilege

## Design System

### Color Tokens (index.css)
```css
:root {
  --background: HSL values
  --foreground: HSL values
  --primary: HSL values
  --secondary: HSL values
  --accent: HSL values
  --muted: HSL values
  --card: HSL values
  --border: HSL values
  /* ... more semantic tokens */
}
```

### Key Features
- HSL color system for theme consistency
- Dark mode support
- Semantic color naming
- Gradient utilities
- Custom animations
- Responsive breakpoints

## Component Architecture

### Reusable UI Components (Shadcn)
- Button, Card, Badge, Alert
- Select, Input, Textarea
- Dialog, Sheet, Popover
- Tabs, Accordion, Collapsible
- Toast notifications
- Progress indicators
- And 40+ more components

### Custom Components
- **Navbar**: Sticky navigation with active route highlighting
- **Hero**: Landing page with gradient backgrounds
- **Dashboard**: Real-time AQI data visualization
- **StateMap**: Interactive SVG map of India states
- **AQICard**: Color-coded air quality display
- **ExposureCalculator**: Form-based calculator with results

## Key Features Implementation

### 1. Real-time AQI Monitoring
- Mock data structure for Indian states
- Color-coded severity levels (Good → Hazardous)
- Trend indicators (improving/worsening)
- Historical data support

### 2. Quiz System
- Category-based questions
- Point accumulation
- Progress tracking
- Results summary
- Server-side validation

### 3. Risk Assessment
- Multi-factor calculation:
  - AQI level weight
  - Age multiplier
  - Health condition modifier
- Dynamic risk levels (Low → Severe)
- Contextual recommendations

### 4. News Aggregation
- Category filtering
- Image support
- External linking
- Publication dates
- Summary previews

### 5. Health Information
- Categorized by impact type
- Severity indicators
- Affected demographics
- Actionable recommendations

## API Integration Points

### Frontend to Backend
```typescript
// Supabase client usage
import { supabase } from "@/integrations/supabase/client";

// Query data
const { data, error } = await supabase
  .from('table_name')
  .select('columns');

// Call edge function
const { data, error } = await supabase.functions.invoke(
  'function-name',
  { body: { param: value } }
);
```

## Environment Variables
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key
VITE_SUPABASE_PROJECT_ID=your_project_id
```

## Build & Deploy

### Development
```bash
npm install
npm run dev
```

### Production Build
```bash
npm run build
npm run preview
```

### Deployment
- Hosted on Lovable Cloud
- Auto-deployment on code changes
- Edge functions deployed automatically
- Database migrations applied on approval

## Best Practices Implemented

1. **Security First**:
   - RLS policies on all tables
   - Server-side validation
   - No sensitive data exposure
   - Secure function design

2. **Performance**:
   - React Query for caching
   - Lazy loading
   - Optimized re-renders
   - Efficient database queries

3. **Accessibility**:
   - Semantic HTML
   - ARIA labels
   - Keyboard navigation
   - Screen reader support

4. **SEO**:
   - Semantic page structure
   - Meta tags support
   - Clean URLs
   - Proper heading hierarchy

5. **Code Quality**:
   - TypeScript for type safety
   - Component modularity
   - Consistent naming
   - Error handling

## Future Enhancement Ideas

1. User authentication system
2. Real-time data feeds
3. Push notifications for alerts
4. Social sharing features
5. Data export functionality
6. Mobile app version
7. Multilingual support
8. Advanced analytics dashboard

## Dependencies Overview

### Core
- react, react-dom
- react-router-dom (routing)
- @tanstack/react-query (data fetching)

### UI & Styling
- tailwindcss
- @radix-ui/* (component primitives)
- lucide-react (icons)
- recharts (charts)

### Backend
- @supabase/supabase-js

### Forms & Validation
- react-hook-form
- zod
- @hookform/resolvers

### Utilities
- date-fns
- clsx, tailwind-merge
- class-variance-authority

## Maintenance Notes

1. **Auto-generated Files** (Do Not Edit):
   - `src/integrations/supabase/client.ts`
   - `src/integrations/supabase/types.ts`
   - `.env`

2. **Database Changes**:
   - Always use migration tool
   - Test RLS policies thoroughly
   - Backup before major changes

3. **Component Updates**:
   - Maintain design system consistency
   - Test responsive behavior
   - Verify accessibility

4. **Security Updates**:
   - Regular dependency updates
   - RLS policy reviews
   - Edge function audits

---

**Last Updated**: 2025-10-04
**Version**: 1.0.0
**Project**: ClearFest Air Quality Platform
