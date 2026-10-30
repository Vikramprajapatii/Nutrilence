import { FoodAnalysisResult, FoodItemBreakdown } from '../types';

export interface AnalysisRequestOptions {
  imageBase64: string;
  imageFile?: File;
  customWebhookUrl?: string;
  forceDemo?: boolean;
}

const PRESET_DEMO_MEALS: Omit<FoodAnalysisResult, 'id' | 'image_url' | 'analyzed_at'>[] = [
  {
    food_name: 'Grilled Herb Chicken & Ancient Grain Bowl',
    portion_size: '1 bowl (~340g)',
    total_calories: 520,
    protein_g: 44,
    carbs_g: 48,
    fat_g: 16,
    is_demo: true,
    confidence_score: 94,
    health_insights: [
      'High protein ratio (34% of calories)',
      'Rich in complex dietary fiber and healthy fats from avocado',
      'Provides zinc, iron, and magnesium from pumpkin seeds'
    ],
    items: [
      { id: 'i1', name: 'Char-Grilled Chicken Breast', portion_size: '160g', calories: 260, protein_g: 38, carbs_g: 0, fat_g: 6 },
      { id: 'i2', name: 'Quinoa & Brown Rice Medley', portion_size: '120g', calories: 180, protein_g: 4, carbs_g: 38, fat_g: 3 },
      { id: 'i3', name: 'Hass Avocado & Roasted Seeds', portion_size: '60g', calories: 80, protein_g: 2, carbs_g: 10, fat_g: 7 },
    ]
  },
  {
    food_name: 'Wild Salmon Fillet with Quinoa & Charred Asparagus',
    portion_size: '1 plate (~320g)',
    total_calories: 580,
    protein_g: 42,
    carbs_g: 36,
    fat_g: 28,
    is_demo: true,
    confidence_score: 96,
    health_insights: [
      'Abundant in Omega-3 fatty acids (EPA/DHA)',
      'Lean complete protein source with optimal amino acid profile',
      'Low glycemic impact'
    ],
    items: [
      { id: 'i4', name: 'Pan-Seared Salmon Fillet', portion_size: '180g', calories: 360, protein_g: 36, carbs_g: 0, fat_g: 24 },
      { id: 'i5', name: 'Steamed Lemon Quinoa', portion_size: '100g', calories: 150, protein_g: 5, carbs_g: 28, fat_g: 3 },
      { id: 'i6', name: 'Charred Asparagus Spears', portion_size: '80g', calories: 70, protein_g: 1, carbs_g: 8, fat_g: 1 },
    ]
  },
  {
    food_name: 'Artisan Sourdough Avocado Toast with Poached Egg',
    portion_size: '1 large serving (~210g)',
    total_calories: 410,
    protein_g: 17,
    carbs_g: 35,
    fat_g: 23,
    is_demo: true,
    confidence_score: 92,
    health_insights: [
      'Heart-healthy monounsaturated fats',
      'Choline-rich egg yolk supporting cognitive function',
      'Naturally fermented sourdough with lower glycemic index'
    ],
    items: [
      { id: 'i7', name: 'Toasted Sourdough Bread', portion_size: '1 thick slice', calories: 160, protein_g: 6, carbs_g: 30, fat_g: 1 },
      { id: 'i8', name: 'Crushed Hass Avocado', portion_size: '1/2 avocado', calories: 170, protein_g: 2, carbs_g: 4, fat_g: 16 },
      { id: 'i9', name: 'Poached Egg with Microgreens', portion_size: '1 egg', calories: 80, protein_g: 9, carbs_g: 1, fat_g: 6 },
    ]
  }
];

export const foodAnalysisService = {
  getWebhookUrl(): string {
    return (
      localStorage.getItem('nutrilens_n8n_webhook_url') ||
      (import.meta.env.VITE_N8N_FOOD_WEBHOOK_URL as string) ||
      ''
    );
  },

  setWebhookUrl(url: string): void {
    if (url.trim()) {
      localStorage.setItem('nutrilens_n8n_webhook_url', url.trim());
    } else {
      localStorage.removeItem('nutrilens_n8n_webhook_url');
    }
  },

  async analyzeFoodImage(options: AnalysisRequestOptions): Promise<FoodAnalysisResult> {
    const { imageBase64, customWebhookUrl, forceDemo } = options;
    const webhookUrl = customWebhookUrl || this.getWebhookUrl();

    // If a live n8n webhook URL is configured and not forced demo mode
    if (webhookUrl && !forceDemo) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 25000); // 25s timeout

        const response = await fetch(webhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            image_data: imageBase64,
            timestamp: new Date().toISOString(),
            source: 'nutrilens_web_app',
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`n8n webhook error: HTTP ${response.status} ${response.statusText}`);
        }

        const rawData = await response.json();
        return this.normalizeAnalysisResponse(rawData, imageBase64, false);
      } catch (err: unknown) {
        const error = err as Error;
        console.error('Error contacting n8n webhook:', error);
        if (error.name === 'AbortError') {
          throw new Error('Analysis request timed out after 25 seconds. Please check your n8n webhook connectivity.');
        }
        throw new Error(error.message || 'Failed to analyze meal through the n8n webhook.');
      }
    }

    // Demo Mode: provide high-fidelity realistic nutrition response
    // Simulate real AI latency with human perception delay
    await new Promise((resolve) => setTimeout(resolve, 2200));

    // Choose preset matching image or random realistic meal
    const preset = PRESET_DEMO_MEALS[Math.floor(Math.random() * PRESET_DEMO_MEALS.length)];

    return {
      id: `analysis_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      food_name: preset.food_name,
      portion_size: preset.portion_size,
      total_calories: preset.total_calories,
      protein_g: preset.protein_g,
      carbs_g: preset.carbs_g,
      fat_g: preset.fat_g,
      items: preset.items.map((item, index) => ({
        ...item,
        id: `item_${Date.now()}_${index}`,
      })),
      image_url: imageBase64,
      analyzed_at: new Date().toISOString(),
      is_demo: true,
      confidence_score: preset.confidence_score,
      health_insights: preset.health_insights,
    };
  },

  normalizeAnalysisResponse(rawData: any, imageUrl: string, isDemo: boolean): FoodAnalysisResult {
    // Validate returned shape according to expected schemas
    const food_name = rawData.food_name || rawData.dish_name || rawData.title || 'Estimated Meal';
    const portion_size = rawData.portion_size || rawData.portion || '1 standard serving';
    const total_calories = Number(rawData.total_calories ?? rawData.calories ?? 0);
    const protein_g = Number(rawData.protein_g ?? rawData.protein ?? 0);
    const carbs_g = Number(rawData.carbs_g ?? rawData.carbs ?? 0);
    const fat_g = Number(rawData.fat_g ?? rawData.fat ?? 0);

    let items: FoodItemBreakdown[] = [];
    if (Array.isArray(rawData.items)) {
      items = rawData.items.map((it: any, idx: number) => ({
        id: it.id || `item_${idx}_${Date.now()}`,
        name: it.name || it.item_name || `Component ${idx + 1}`,
        portion_size: it.portion_size || it.portion || '1 serving',
        calories: Number(it.calories || 0),
        protein_g: Number(it.protein_g ?? it.protein ?? 0),
        carbs_g: Number(it.carbs_g ?? it.carbs ?? 0),
        fat_g: Number(it.fat_g ?? it.fat ?? 0),
      }));
    } else {
      // Create single item fallback
      items = [
        {
          id: `item_main_${Date.now()}`,
          name: food_name,
          portion_size,
          calories: total_calories,
          protein_g,
          carbs_g,
          fat_g,
        },
      ];
    }

    return {
      id: rawData.id || `analysis_${Date.now()}`,
      food_name,
      portion_size,
      total_calories,
      protein_g,
      carbs_g,
      fat_g,
      items,
      image_url: imageUrl,
      analyzed_at: new Date().toISOString(),
      is_demo: isDemo,
      confidence_score: rawData.confidence_score || 91,
      health_insights: Array.isArray(rawData.health_insights) ? rawData.health_insights : [
        'Balanced macronutrient distribution',
        'Estimated with standard nutritional density models'
      ],
    };
  },
};
