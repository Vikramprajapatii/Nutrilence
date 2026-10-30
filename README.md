# NutriLens AI - AI Food Calorie & Nutrition Tracker

Snap your food. Know your nutrition. **NutriLens AI** is a responsive, modern food and calorie tracking application that estimates calories, protein, carbohydrates, and fats from food photos in seconds.

Inspired by next-generation nutrition apps like Cal AI, NutriLens AI features an original clean design language—predominantly monochrome (crisp white, soft pearl neutral background, deep black accents) with restrained emerald green highlights.

---

## Key Features

1. **AI Food Scanner (`/scanner`)**:
   - Live camera capture with front/back camera toggling.
   - Device image file upload and desktop drag-and-drop.
   - Quick one-click sample food selection (Chicken Grain Bowl, Salmon Quinoa, Avocado Sourdough Toast).
   - Animated multi-stage analysis loading states.
   - Image preview with removal/replacement before analysis.

2. **Food Analysis Results (`/results`)**:
   - Total meal calories with clear metric hierarchy.
   - Macronutrient breakdown (Protein, Carbs, Fats).
   - Sub-component item breakdown with individual portions.
   - In-place editing of food names, portion sizes, and macro values.
   - Duplicate-safe "Add to Diary" action with celebratory visual feedback.
   - Medical disclaimer regarding nutritional estimation.

3. **Home Dashboard (`/dashboard`)**:
   - Header with NutriLens logo, greeting, and streak counter (`🔥 5`).
   - Interactive weekly calendar date selector (Sun–Sat) with instant stat updates.
   - Hero energy balance card with remaining calories and SVG circular progress ring.
   - 3-card macro row: Protein, Carbs, and Fats with custom iconography and progress indicators.
   - Hydration summary with one-click `+250 ml` quick log.
   - Recently uploaded meals list with food thumbnails.
   - Elevated floating `+` FAB action button.

4. **Food Diary (`/diary`)**:
   - Grouped by Breakfast, Lunch, Dinner, and Snacks.
   - Date navigation (previous/next day, today).
   - Meal cards with thumbnail, name, portion, calories, macros, and timestamps.
   - In-place meal editing and deletion with confirmation modal.
   - Daily totals overview.

5. **Water Tracker (`/water`)**:
   - Visual circular hydration ring with completion percentage.
   - Quick-add presets (+250 ml, +350 ml, +500 ml, +750 ml).
   - Custom ml amount logger.
   - Chronological log entries with removal option.

6. **Progress Tracking (`/progress`)**:
   - Weight summary (current, starting, target, total change, BMI indicator).
   - Interactive weight trend area chart with 7D, 30D, and All filters.
   - Weight log history table with manual date and weight entry.

7. **Profile & Settings (`/settings`)**:
   - Personal information & biometric metrics.
   - Daily calories, protein, carbs, fat, and water target editors.
   - Configurable n8n AI webhook endpoint tester.
   - Metric / Imperial preference.
   - Supabase and payment provider integration preparation.

8. **Additional SaaS Routes**:
   - **Landing Page**: Hero with product preview, How It Works, Features, Pricing, and Footer.
   - **Onboarding**: Mifflin-St Jeor metabolic calculation formula.
   - **Authentication**: Sign In & Sign Up with form validation and instant Demo Mode access.
   - **Subscription**: Configurable Free vs Pro Unlimited plans with billing toggle.
   - **Privacy Policy**: Transparent camera, image, and health data policies.
   - **Help & FAQ**: Interactive accordion and support request form.

---

## Environment Variables

Create a `.env` file in the project root:

```bash
# Optional: Production n8n webhook URL for AI food image analysis
VITE_N8N_FOOD_WEBHOOK_URL="https://your-n8n-instance.com/webhook/food-analysis"

# Optional: Supabase configuration for production auth & database
VITE_SUPABASE_URL=""
VITE_SUPABASE_ANON_KEY=""

# Host URL
APP_URL="http://localhost:3000"
```

> **Note**: When `VITE_N8N_FOOD_WEBHOOK_URL` is not set, NutriLens AI runs in **Demo Simulation Mode**, providing high-fidelity, realistic nutrition results and sample plates with clear demonstration notices. You can also configure the webhook URL directly in the in-app **Profile & Settings** page.

---

## Expected n8n Webhook Payload & Schema

The AI Food Scanner sends a JSON POST request:

```json
{
  "image_data": "data:image/jpeg;base64,...",
  "timestamp": "2026-10-30T01:30:00.000Z",
  "source": "nutrilens_web_app"
}
```

The webhook should respond with:

```json
{
  "food_name": "Grilled Chicken & Quinoa",
  "portion_size": "1 plate (~320g)",
  "total_calories": 520,
  "protein_g": 42,
  "carbs_g": 48,
  "fat_g": 16,
  "items": [
    {
      "name": "Grilled Chicken Breast",
      "portion_size": "160g",
      "calories": 260,
      "protein_g": 38,
      "carbs_g": 0,
      "fat_g": 6
    }
  ],
  "confidence_score": 94,
  "health_insights": ["High protein ratio"]
}
```
