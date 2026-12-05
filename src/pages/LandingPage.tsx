import React from 'react';
import {
  Camera,
  Flame,
  Drumstick,
  Droplets,
  LineChart,
  BookOpen,
  ArrowRight,
  Sparkles,
  Check,
  ShieldCheck,
  Layers,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Header } from '../components/common/Header';
import {
  SAMPLE_CHICKEN_SALAD,
  NUTRILENS_LOGO,
} from '../services/storageService';

export const LandingPage: React.FC = () => {
  const { setCurrentRoute } = useApp();

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-neutral-900 flex flex-col">
      {/* Top Navbar */}
      <Header variant="landing" />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column: Copy & Actions */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-neutral-200/80 shadow-2xs text-xs font-semibold text-neutral-800">
                <Sparkles size={13} className="text-emerald-600" />
                <span>Next-Generation Vision AI Nutrition Tracking</span>
              </div>

              <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-neutral-900 leading-[1.08] text-balance">
                Know What's on <br className="hidden sm:inline" />
                Your Plate.
              </h1>

              <p className="text-base sm:text-lg text-neutral-600 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                Scan your meals with AI and understand their estimated calories, protein, carbohydrates, and fats in seconds.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                <button
                  onClick={() => setCurrentRoute('scanner')}
                  className="w-full sm:w-auto px-7 py-3.5 bg-neutral-950 text-white rounded-2xl text-sm font-bold hover:bg-neutral-800 active:scale-95 transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera size={18} />
                  <span>Analyze Your Food</span>
                </button>

                <button
                  onClick={() => {
                    const el = document.getElementById('features');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="w-full sm:w-auto px-6 py-3.5 bg-white border border-neutral-200 text-neutral-800 rounded-2xl text-sm font-semibold hover:bg-neutral-50 transition-all shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Explore Features</span>
                  <ArrowRight size={15} />
                </button>
              </div>

              {/* Social Proof metrics */}
              <div className="pt-6 border-t border-neutral-200/60 flex items-center justify-center lg:justify-start gap-8 text-xs text-neutral-500">
                <div>
                  <span className="block font-black text-lg text-neutral-900 tabular-nums">
                    94.2%
                  </span>
                  <span>Macro Estimation Accuracy</span>
                </div>
                <div className="w-px h-8 bg-neutral-200" />
                <div>
                  <span className="block font-black text-lg text-neutral-900 tabular-nums">
                    &lt; 2.5s
                  </span>
                  <span>Average Analysis Time</span>
                </div>
                <div className="w-px h-8 bg-neutral-200" />
                <div>
                  <span className="block font-black text-lg text-neutral-900 tabular-nums">
                    100%
                  </span>
                  <span>Private & Secure</span>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive App Mockup Preview */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-sm bg-white rounded-3xl p-5 border border-neutral-200 shadow-xl relative transition-transform hover:-translate-y-1 duration-300">
                {/* Mockup App Header */}
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-neutral-100">
                  <div className="flex items-center gap-2">
                    <img
                      src={NUTRILENS_LOGO}
                      alt="NutriLens Logo"
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 object-contain"
                    />
                    <span className="text-xs font-bold text-neutral-900">NutriLens AI</span>
                  </div>
                  <div className="flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded-full text-[10px] font-bold text-amber-900">
                    <Flame size={12} className="text-amber-500 fill-amber-500" />
                    <span>5 Day Streak</span>
                  </div>
                </div>

                {/* Scanned Food Card */}
                <div className="relative rounded-2xl overflow-hidden aspect-4/3 mb-4 bg-neutral-100 border border-neutral-200">
                  <img
                    src={SAMPLE_CHICKEN_SALAD}
                    alt="Grilled Chicken Salad"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2.5 left-2.5 bg-neutral-950/80 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-1 rounded-lg flex items-center gap-1">
                    <Sparkles size={11} className="text-emerald-400" />
                    <span>Scanned Meal</span>
                  </div>
                </div>

                {/* Nutrition Breakdown Overlay in Mockup */}
                <div className="bg-neutral-50 rounded-2xl p-3.5 border border-neutral-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-neutral-900">Herb Chicken Grain Bowl</h4>
                      <p className="text-[10px] text-neutral-500">1 bowl (~340g)</p>
                    </div>
                    <span className="text-sm font-extrabold text-neutral-900 tabular-nums">
                      520 <span className="text-[10px] font-normal text-neutral-500">kcal</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white rounded-xl p-2 border border-neutral-100">
                      <span className="text-[9px] text-neutral-400 uppercase font-semibold block">Protein</span>
                      <span className="text-xs font-bold text-emerald-700">44g</span>
                    </div>
                    <div className="bg-white rounded-xl p-2 border border-neutral-100">
                      <span className="text-[9px] text-neutral-400 uppercase font-semibold block">Carbs</span>
                      <span className="text-xs font-bold text-amber-700">48g</span>
                    </div>
                    <div className="bg-white rounded-xl p-2 border border-neutral-100">
                      <span className="text-[9px] text-neutral-400 uppercase font-semibold block">Fats</span>
                      <span className="text-xs font-bold text-sky-700">16g</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setCurrentRoute('scanner')}
                  className="w-full mt-4 py-2.5 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-1.5"
                >
                  <Camera size={13} />
                  <span>Try It Yourself</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="py-20 bg-white border-y border-neutral-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider block mb-2">
              Simple 3-Step Process
            </span>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-neutral-900">
              How NutriLens Works
            </h2>
            <p className="text-sm text-neutral-500 mt-2">
              Transforming phone camera photos into comprehensive nutritional breakdowns.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-[#F8F9FA] rounded-3xl p-8 border border-neutral-100 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-neutral-950 text-white flex items-center justify-center text-sm font-black mb-6">
                  01
                </div>
                <h3 className="text-lg font-bold text-neutral-900 mb-2">
                  Capture or Upload Photo
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Point your camera at your plate, snap a picture, or select an existing food image from your photo gallery.
                </p>
              </div>
            </div>

            <div className="bg-[#F8F9FA] rounded-3xl p-8 border border-neutral-100 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center text-sm font-black mb-6">
                  02
                </div>
                <h3 className="text-lg font-bold text-neutral-900 mb-2">
                  Let AI Analyze Your Meal
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Our neural vision pipeline identifies ingredients, segments food portions, and cross-references nutritional density models.
                </p>
              </div>
            </div>

            <div className="bg-[#F8F9FA] rounded-3xl p-8 border border-neutral-100 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-neutral-950 text-white flex items-center justify-center text-sm font-black mb-6">
                  03
                </div>
                <h3 className="text-lg font-bold text-neutral-900 mb-2">
                  Review & Log Instantly
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Inspect estimated calories and macros, fine-tune portions if desired, and save with one tap to your daily food diary.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section id="features" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider block mb-2">
              Comprehensive Suite
            </span>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-neutral-900">
              Everything You Need to Master Nutrition
            </h2>
            <p className="text-sm text-neutral-500 mt-2">
              Built for everyday health enthusiasts, athletes, and anyone wanting effortless calorie awareness.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-3xl p-6 border border-neutral-100 shadow-xs hover:border-neutral-200 transition-all">
              <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-900 mb-4">
                <Camera size={22} />
              </div>
              <h3 className="text-base font-bold text-neutral-900 mb-1.5">
                AI Food Scanning
              </h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                One-tap meal recognition detects complex multi-item dishes, side ingredients, and estimated serving weights.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-neutral-100 shadow-xs hover:border-neutral-200 transition-all">
              <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-900 mb-4">
                <Flame size={22} />
              </div>
              <h3 className="text-base font-bold text-neutral-900 mb-1.5">
                Calorie Budget Tracking
              </h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Real-time remaining calorie ring ensures you consistently hit your daily energy targets without guesswork.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-neutral-100 shadow-xs hover:border-neutral-200 transition-all">
              <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-900 mb-4">
                <Drumstick size={22} />
              </div>
              <h3 className="text-base font-bold text-neutral-900 mb-1.5">
                Macronutrient Balance
              </h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Dedicated tracking for protein, carbohydrates, and healthy fats tailored to your muscle gain or fat loss goals.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-neutral-100 shadow-xs hover:border-neutral-200 transition-all">
              <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-900 mb-4">
                <BookOpen size={22} />
              </div>
              <h3 className="text-base font-bold text-neutral-900 mb-1.5">
                Categorized Food Diary
              </h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Clean chronologically sorted meals across breakfast, lunch, dinner, and snacks with full date history.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-neutral-100 shadow-xs hover:border-neutral-200 transition-all">
              <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-900 mb-4">
                <Droplets size={22} />
              </div>
              <h3 className="text-base font-bold text-neutral-900 mb-1.5">
                Water Hydration Tracker
              </h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Quick-add water buttons and visual hydration rings keep your body properly hydrated all day long.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-neutral-100 shadow-xs hover:border-neutral-200 transition-all">
              <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-900 mb-4">
                <LineChart size={22} />
              </div>
              <h3 className="text-base font-bold text-neutral-900 mb-1.5">
                Progress Trends & Analytics
              </h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Monitor weight changes over time with interactive trend lines, BMI metrics, and milestone achievements.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA BANNER */}
      <section className="py-16 bg-neutral-950 text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
            Ready to Take Control of Your Nutrition?
          </h2>
          <p className="text-xs sm:text-sm text-neutral-400 max-w-lg mx-auto">
            Experience fast, accurate food scanning today. No tedious barcode searches or manual weighing required.
          </p>
          <div className="pt-2">
            <button
              onClick={() => setCurrentRoute('scanner')}
              className="px-8 py-3.5 bg-white text-neutral-950 rounded-2xl text-sm font-bold hover:bg-neutral-100 transition-all shadow-lg cursor-pointer"
            >
              Start Scanning Food
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="mt-auto bg-white border-t border-neutral-200/80 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pb-8 border-b border-neutral-100">
            <div className="flex items-center gap-2.5">
              <img
                src={NUTRILENS_LOGO}
                alt="NutriLens Logo"
                referrerPolicy="no-referrer"
                className="w-8 h-8 object-contain"
              />
              <span className="text-base font-extrabold text-neutral-900">
                NutriLens<span className="text-emerald-600">AI</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs text-neutral-500 font-medium">
              <button
                onClick={() => setCurrentRoute('landing')}
                className="hover:text-neutral-900 transition-colors"
              >
                Home
              </button>
              <button
                onClick={() => setCurrentRoute('subscription')}
                className="hover:text-neutral-900 transition-colors"
              >
                Pricing
              </button>
              <button
                onClick={() => setCurrentRoute('privacy')}
                className="hover:text-neutral-900 transition-colors"
              >
                Privacy Policy
              </button>
              <button
                onClick={() => setCurrentRoute('terms')}
                className="hover:text-neutral-900 transition-colors"
              >
                Terms & Conditions
              </button>
              <button
                onClick={() => setCurrentRoute('refund')}
                className="hover:text-neutral-900 transition-colors"
              >
                Refund & Cancellation
              </button>
              <button
                onClick={() => setCurrentRoute('contact')}
                className="hover:text-neutral-900 transition-colors"
              >
                Contact Us
              </button>
              <button
                onClick={() => setCurrentRoute('help')}
                className="hover:text-neutral-900 transition-colors"
              >
                Help & FAQ
              </button>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-600">
            <p>© 2026 NutriLens AI. Snap Your Food. Know Your Nutrition.</p>
            <p>Designed for health awareness. Not intended as medical diagnosis.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
