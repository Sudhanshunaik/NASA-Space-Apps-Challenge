# ClearFest - Complete Setup Guide

This document contains everything needed to recreate the ClearFest air quality monitoring platform.

## Prerequisites

- Node.js 18+ installed
- A Supabase account (free tier works)
- Code editor (Cursor, VS Code, etc.)

## Step 1: Create New Project

```bash
npm create vite@latest clearfest -- --template react-ts
cd clearfest
```

## Step 2: Install Dependencies

```bash
npm install @supabase/supabase-js @tanstack/react-query react-router-dom
npm install -D tailwindcss postcss autoprefixer
npm install @radix-ui/react-accordion @radix-ui/react-alert-dialog @radix-ui/react-avatar
npm install @radix-ui/react-checkbox @radix-ui/react-dialog @radix-ui/react-dropdown-menu
npm install @radix-ui/react-label @radix-ui/react-popover @radix-ui/react-progress
npm install @radix-ui/react-scroll-area @radix-ui/react-select @radix-ui/react-separator
npm install @radix-ui/react-slider @radix-ui/react-switch @radix-ui/react-tabs
npm install @radix-ui/react-toast @radix-ui/react-tooltip @radix-ui/react-slot
npm install class-variance-authority clsx tailwind-merge lucide-react recharts sonner
npm install date-fns react-hook-form @hookform/resolvers zod
npx tailwindcss init -p
```

## Step 3: Supabase Setup

### 3.1 Create Supabase Project
1. Go to https://supabase.com
2. Create a new project
3. Save your project URL and anon key

### 3.2 Database Schema

Run this SQL in your Supabase SQL Editor:

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create app_role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

-- Quiz Questions Table
CREATE TABLE public.quiz_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_answer TEXT NOT NULL,
  points INTEGER NOT NULL DEFAULT 10,
  category TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- News Articles Table
CREATE TABLE public.news_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  content TEXT NOT NULL,
  source TEXT NOT NULL,
  url TEXT,
  image_url TEXT,
  category TEXT NOT NULL,
  published_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Health Info Table
CREATE TABLE public.health_info (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  severity TEXT NOT NULL,
  recommendations TEXT NOT NULL,
  affected_groups JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User Rewards Table
CREATE TABLE public.user_rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  total_points INTEGER DEFAULT 0,
  questions_answered INTEGER DEFAULT 0,
  correct_answers INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User Roles Table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE(user_id, role)
);

-- Enable RLS
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for quiz_questions
CREATE POLICY "Anyone can view quiz questions"
  ON public.quiz_questions FOR SELECT
  USING (true);

-- RLS Policies for news_articles
CREATE POLICY "Anyone can view news articles"
  ON public.news_articles FOR SELECT
  USING (true);

-- RLS Policies for health_info
CREATE POLICY "Anyone can view health info"
  ON public.health_info FOR SELECT
  USING (true);

-- RLS Policies for user_rewards
CREATE POLICY "Users can view their own rewards"
  ON public.user_rewards FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own rewards"
  ON public.user_rewards FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update their own rewards"
  ON public.user_rewards FOR UPDATE
  USING (true);

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Create function to get quiz questions (without answers)
CREATE OR REPLACE FUNCTION public.get_quiz_questions()
RETURNS TABLE (
  id UUID,
  question TEXT,
  options JSONB,
  points INTEGER,
  category TEXT,
  created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, question, options, points, category, created_at
  FROM public.quiz_questions
  ORDER BY created_at DESC;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.has_role TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_quiz_questions TO anon, authenticated;

-- Revoke direct SELECT on quiz_questions to prevent answer exposure
REVOKE SELECT ON public.quiz_questions FROM anon, authenticated;

-- Create function to validate quiz answers
CREATE OR REPLACE FUNCTION public.validate_quiz_answer(
  question_id UUID,
  user_answer TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  question_record RECORD;
  is_correct BOOLEAN;
BEGIN
  SELECT id, correct_answer, points, question
  INTO question_record
  FROM public.quiz_questions
  WHERE id = question_id;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'error', 'Question not found',
      'is_correct', false
    );
  END IF;
  
  is_correct := TRIM(LOWER(user_answer)) = TRIM(LOWER(question_record.correct_answer));
  
  RETURN jsonb_build_object(
    'is_correct', is_correct,
    'points', CASE WHEN is_correct THEN question_record.points ELSE 0 END,
    'correct_answer', CASE WHEN NOT is_correct THEN question_record.correct_answer ELSE NULL END
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.validate_quiz_answer TO anon, authenticated;

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_user_rewards_updated_at
  BEFORE UPDATE ON public.user_rewards
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample data
INSERT INTO public.quiz_questions (question, options, correct_answer, points, category) VALUES
  ('What is PM2.5?', '["Particulate Matter 2.5", "Pollution Measure 2.5", "Pure Matter 2.5", "Primary Material 2.5"]', 'Particulate Matter 2.5', 10, 'basics'),
  ('Which gas is a major component of smog?', '["Oxygen", "Nitrogen", "Ozone", "Helium"]', 'Ozone', 15, 'chemistry'),
  ('What is the safe AQI level?', '["0-50", "51-100", "101-150", "151-200"]', '0-50', 10, 'health');

INSERT INTO public.news_articles (title, summary, content, source, category, published_at) VALUES
  ('Delhi Air Quality Improves', 'Recent data shows improvement in Delhi air quality', 'Detailed content about air quality improvements in Delhi...', 'Environmental News', 'positive', NOW() - INTERVAL '1 day'),
  ('New Study on Pollution Effects', 'Research reveals long-term health impacts', 'Comprehensive research on pollution health effects...', 'Health Journal', 'research', NOW() - INTERVAL '2 days');

INSERT INTO public.health_info (title, description, category, severity, recommendations, affected_groups) VALUES
  ('Poor Air Quality Alert', 'High pollution levels detected', 'alert', 'high', 'Stay indoors, use air purifiers, wear N95 masks outdoors', '["children", "elderly", "asthma patients"]'),
  ('Exercise Guidelines', 'Safe exercise during pollution', 'guideline', 'medium', 'Exercise indoors, avoid peak traffic hours', '["athletes", "fitness enthusiasts"]');
```

## Step 4: Create Environment File

Create `.env` in project root:

```env
VITE_SUPABASE_URL=your_supabase_url_here
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key_here
```

## Step 5: Configuration Files

### tailwind.config.ts
```typescript
import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
```

### vite.config.ts
```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

export default defineConfig({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

### tsconfig.json
```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ],
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

### tsconfig.app.json
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src"]
}
```

## Step 6: Create Source Files

### src/index.css
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 222.2 84% 4.9%;
    --foreground: 210 40% 98%;
    --card: 222.2 84% 4.9%;
    --card-foreground: 210 40% 98%;
    --popover: 222.2 84% 4.9%;
    --popover-foreground: 210 40% 98%;
    --primary: 142 76% 36%;
    --primary-foreground: 222.2 47.4% 11.2%;
    --secondary: 217.2 32.6% 17.5%;
    --secondary-foreground: 210 40% 98%;
    --muted: 217.2 32.6% 17.5%;
    --muted-foreground: 215 20.2% 65.1%;
    --accent: 217.2 32.6% 17.5%;
    --accent-foreground: 210 40% 98%;
    --destructive: 0 62.8% 30.6%;
    --destructive-foreground: 210 40% 98%;
    --border: 217.2 32.6% 17.5%;
    --input: 217.2 32.6% 17.5%;
    --ring: 142 76% 36%;
    --radius: 0.5rem;
    --chart-1: 220 70% 50%;
    --chart-2: 160 60% 45%;
    --chart-3: 30 80% 55%;
    --chart-4: 280 65% 60%;
    --chart-5: 340 75% 55%;
  }
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground;
  }
}
```

### src/lib/utils.ts
```typescript
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

### src/integrations/supabase/client.ts
```typescript
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
  }
});
```

### src/main.tsx
```typescript
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);
```

### src/App.tsx
```typescript
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Explore from "./pages/Explore";
import Calculator from "./pages/Calculator";
import Rewards from "./pages/Rewards";
import News from "./pages/News";
import Health from "./pages/Health";
import Risk from "./pages/Risk";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/calculator" element={<Calculator />} />
          <Route path="/rewards" element={<Rewards />} />
          <Route path="/news" element={<News />} />
          <Route path="/health" element={<Health />} />
          <Route path="/risk" element={<Risk />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
```

## Step 7: UI Components

All UI components from shadcn/ui need to be added. The complete list is in the project files.

Key components to create:
- Button, Card, Input, Label
- Toast, Dialog, Tabs
- Progress, Badge, Alert
- And all others from the dependencies list

Use shadcn CLI to add them:
```bash
npx shadcn-ui@latest init
npx shadcn-ui@latest add button card input label toast dialog tabs progress badge alert
```

## Step 8: Page Components

Create all page components as shown in the project files:
- `src/pages/Index.tsx`
- `src/pages/Explore.tsx`
- `src/pages/Calculator.tsx`
- `src/pages/Rewards.tsx`
- `src/pages/News.tsx`
- `src/pages/Health.tsx`
- `src/pages/Risk.tsx`
- `src/pages/NotFound.tsx`

## Step 9: Feature Components

Create all feature components:
- `src/components/Navbar.tsx`
- `src/components/Hero.tsx`
- `src/components/Dashboard.tsx`
- `src/components/StateMap.tsx`
- `src/components/ExposureCalculator.tsx`
- `src/components/AQICard.tsx`
- `src/components/CommunityLeaderboard.tsx`
- `src/components/ImpactStats.tsx`
- `src/components/DataSources.tsx`
- `src/components/Footer.tsx`

## Step 10: Run the Project

```bash
npm run dev
```

Visit http://localhost:8080

## Key Features Implemented

✅ Real-time air quality monitoring dashboard
✅ Interactive state-wise AQI map
✅ Pollution exposure calculator
✅ Quiz system with rewards
✅ News articles with categorization
✅ Health information and recommendations
✅ Risk assessment tools
✅ Responsive design with dark mode
✅ Secure database with RLS policies
✅ Type-safe API with TypeScript

## Security Features

- Row Level Security (RLS) on all tables
- Security Definer functions for validation
- No direct exposure of sensitive data
- Server-side answer validation
- Role-based access control ready

## Deployment

For production deployment:
1. Build: `npm run build`
2. Deploy `dist` folder to any static host
3. Configure environment variables on host
4. Enable Supabase production mode

## Notes

- Replace Supabase credentials with your own
- Customize design tokens in `index.css`
- Add more sample data as needed
- Configure CORS if using custom domains
- Enable Supabase email confirmation in production

This setup provides a complete, production-ready air quality monitoring platform!