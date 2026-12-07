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
      'http://localhost:5678/webhook/analyze-food-image'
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
    const { imageBase64, customWebhookUrl, forceDemo, imageFile } = options;
    const webhookUrl = customWebhookUrl || this.getWebhookUrl();

    // If a live n8n webhook URL is configured and not forced demo mode
    if (webhookUrl && !forceDemo) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 420000); // 7 min timeout

        // Convert to binary (Blob) for transmission
        let body: Blob;
        let contentType: string;

        if (imageFile) {
          body = imageFile;
          contentType = imageFile.type;
        } else {
          // Convert Data URL to Blob
          const parts = imageBase64.split(';base64,');
          contentType = parts[0].split(':')[1];
          const raw = window.atob(parts[1]);
          const rawLength = raw.length;
          const uInt8Array = new Uint8Array(rawLength);
          for (let i = 0; i < rawLength; ++i) {
            uInt8Array[i] = raw.charCodeAt(i);
          }
          body = new Blob([uInt8Array], { type: contentType });
        }

        const response = await fetch(webhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': contentType || 'application/octet-stream',
            'Content-Disposition': `attachment; filename="food_image_${Date.now()}.jpg"`,
            Accept: 'application/json',
          },
          body: body,
          signal: controller.signal,
        });

        console.log(`[n8n Debug] Sending binary image to: ${webhookUrl}`);
        console.log(`[n8n Debug] Content-Type: ${contentType}`);

        clearTimeout(timeoutId);

        // Helper to check if a response is JSON
        const isJsonResponse = (res: Response) => {
          const ct = res.headers.get('content-type');
          return ct && ct.includes('application/json');
        };

        if (!response.ok) {
          let errorMessage = `n8n webhook error: HTTP ${response.status} ${response.statusText}`;
          try {
            const errorData = await response.json();
            if (errorData && errorData.message) {
              errorMessage = `n8n Error: ${errorData.message}`;
            } else if (typeof errorData === 'string') {
              errorMessage = `n8n Error: ${errorData}`;
            }
          } catch (e) {
            // If not JSON, try text
            try {
              const errorText = await response.text();
              if (errorText && errorText.length < 200) {
                errorMessage = `n8n Error: ${errorText}`;
              }
            } catch (e2) {}
          }
          throw new Error(errorMessage);
        }

        let rawData: any = {};
        if (isJsonResponse(response)) {
          rawData = await response.json();
        } else {
          // If not JSON, it might be raw binary or an error message in text
          const text = await response.text();
          try {
            rawData = JSON.parse(text);
          } catch (e) {
            throw new Error('n8n webhook returned a non-JSON response. Please ensure your n8n workflow returns nutrition data in JSON format.');
          }
        }

        // Unwrap array / body / data / output wrappers so nested payloads are inspected
        const dataForUrlCheck = this.unwrapPayload(rawData);

        // If the response contains a 'url', fetch the actual data from that URL
        if (dataForUrlCheck && typeof dataForUrlCheck.url === 'string' && dataForUrlCheck.url.startsWith('http')) {
          const dataResponse = await fetch(dataForUrlCheck.url, {
            method: 'GET',
            headers: {
              Accept: 'application/json',
            },
            signal: controller.signal,
          });

          if (dataResponse.ok && isJsonResponse(dataResponse)) {
            try {
              const followUpData = await dataResponse.json();
              // Only overwrite if we got actual JSON data
              if (followUpData && (typeof followUpData === 'object' || Array.isArray(followUpData))) {
                rawData = followUpData;
              }
            } catch (e) {
              console.warn('Failed to parse JSON from redirected URL:', dataForUrlCheck.url);
            }
          }
        }

        return this.normalizeAnalysisResponse(rawData, imageBase64, false);
      } catch (err: unknown) {
        const error = err as Error;
        console.error('Error contacting n8n webhook:', error);
        if (error.name === 'AbortError') {
          throw new Error('Analysis request timed out after 7 minutes. Please check your n8n webhook connectivity.');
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

  /**
   * Unwraps the many shapes n8n may return: a JSON string, an array, or a
   * payload nested under `output`, `body` or `data`. Purely structural — it
   * does not guess field names, it only removes wrappers.
   */
  unwrapPayload(rawData: any): any {
    let data = rawData;

    const tryParse = (value: any) => {
      if (typeof value !== 'string') return value;
      const trimmed = value.trim();
      if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return value;
      try {
        return JSON.parse(trimmed);
      } catch {
        return value;
      }
    };

    data = tryParse(data);

    // Walk through known wrapper keys (max a few levels deep).
    for (let depth = 0; depth < 5; depth++) {
      if (Array.isArray(data) && data.length > 0) {
        data = data[0];
        continue;
      }
      if (data && typeof data === 'object') {
        if (data.output !== undefined) {
          data = tryParse(data.output);
          continue;
        }
        if (data.body && typeof data.body === 'object') {
          data = data.body;
          continue;
        }
        if (data.data && typeof data.data === 'object') {
          data = data.data;
          continue;
        }
      }
      break;
    }

    data = tryParse(data);
    return data;
  },

  normalizeAnalysisResponse(rawData: any, imageUrl: string, isDemo: boolean): FoodAnalysisResult {
    // Remember the top-level object so we can still read status flags that
    // n8n places alongside a nested `output` payload.
    const source = rawData && typeof rawData === 'object' && !Array.isArray(rawData) ? rawData : {};

    // Unwrap arrays and `output` / `body` / `data` wrappers.
    let data = this.unwrapPayload(rawData);
    if (!data || typeof data !== 'object') data = {};

    // Read the n8n status contract from the unwrapped payload, falling back to
    // the top-level object. Field names come from the actual workflow output.
    const status: string | undefined = data.status ?? source.status;
    const success: boolean | undefined =
      typeof data.success === 'boolean' ? data.success : source.success;
    const detected_object: string | undefined = data.detected_object ?? source.detected_object;
    const warning: string | undefined = data.warning ?? source.warning;

    const isNoFood = status === 'no_food_detected' || success === false;
    const isUncertain = status === 'uncertain_image';

    // Non-food / uncertain: never fabricate a placeholder meal.
    if (isNoFood || isUncertain) {
      return {
        id: data.id || `analysis_${Date.now()}`,
        food_name: detected_object || data.food_name || '',
        portion_size: '',
        total_calories: 0,
        protein_g: 0,
        carbs_g: 0,
        fat_g: 0,
        items: [],
        image_url: imageUrl,
        analyzed_at: new Date().toISOString(),
        is_demo: isDemo,
        status: isUncertain ? 'uncertain_image' : 'no_food_detected',
        success: false,
        detected_object,
        warning,
      };
    }

    // Handle specific structure from user's n8n output:
    // { success: true, food_items: [...], total: { calories_kcal: 450, ... }, assumptions: "..." }
    const total = data.total || {};
    const food_name = data.food_name || data.dish_name || data.title || data.name || (data.food_items && data.food_items[0]?.name) || 'Estimated Meal';
    const portion_size = data.portion_size || data.portion || (data.food_items && data.food_items[0]?.estimated_serving_g ? `${data.food_items[0].estimated_serving_g}g` : '1 standard serving');
    
    const total_calories = Number(data.total_calories ?? data.calories ?? data.kcal ?? total.calories_kcal ?? total.calories ?? 0);
    const protein_g = Number(data.protein_g ?? data.protein ?? data.protein_grams ?? total.protein_g ?? total.protein ?? 0);
    const carbs_g = Number(data.carbs_g ?? data.carbs ?? data.carbohydrates ?? data.carbs_grams ?? total.carbs_g ?? total.carbs ?? 0);
    const fat_g = Number(data.fat_g ?? data.fat ?? data.fats ?? data.fat_grams ?? total.fat_g ?? total.fat ?? 0);

    let items: FoodItemBreakdown[] = [];
    const rawItems = data.food_items || data.items || data.ingredients || data.components;
    
    if (Array.isArray(rawItems)) {
      items = rawItems.map((it: any, idx: number) => ({
        id: it.id || `item_${idx}_${Date.now()}`,
        name: it.name || it.item_name || it.ingredient || `Component ${idx + 1}`,
        portion_size: it.portion_size || it.portion || (it.estimated_serving_g ? `${it.estimated_serving_g}g` : '1 serving'),
        calories: Number(it.calories || it.kcal || it.calories_kcal || 0),
        protein_g: Number(it.protein_g ?? it.protein ?? it.protein_grams ?? 0),
        carbs_g: Number(it.carbs_g ?? it.carbs ?? it.carbohydrates ?? it.carbs_grams ?? 0),
        fat_g: Number(it.fat_g ?? it.fat ?? it.fats ?? it.fat_grams ?? 0),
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
      id: data.id || `analysis_${Date.now()}`,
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
      status: 'food_detected',
      success: true,
      confidence_score: data.confidence_score || data.confidence || 91,
      health_insights: Array.isArray(data.health_insights)
        ? data.health_insights
        : Array.isArray(data.insights)
        ? data.insights
        : data.assumptions
        ? [data.assumptions]
        : [
            'Balanced macronutrient distribution',
            'Estimated with standard nutritional density models',
          ],
    };
  },
};
