import React, { useRef, useState, useEffect } from 'react';
import {
  Camera,
  Upload,
  RefreshCw,
  X,
  AlertCircle,
  Sparkles,
  ArrowLeft,
  SwitchCamera,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const LOADING_STEPS = [
  'Preparing your image...',
  'Identifying your food...',
  'Estimating nutrition...',
  'Preparing your results...',
];

export const ScannerPage: React.FC = () => {
  const {
    setCurrentRoute,
    userProfile,
    scanLimit,
    scansUsed,
    scannerImage,
    scannerImageFile,
    setScannerImage,
    clearScannerImage,
    scanPhase,
    scanError,
    scanNonFood,
    startScanAnalysis,
    dismissScanError,
    dismissScanNonFood,
  } = useApp();

  // Server-resolved daily credits. scanLimit is null only for Demo Mode (unmetered).
  const creditsRemaining = scanLimit === null ? null : Math.max(scanLimit - scansUsed, 0);
  const isPro = scanLimit !== null && scanLimit > 4;

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);

  // Analysis is owned by the global store so it survives navigation. Only the
  // cosmetic step rotation stays local (recomputed when the page remounts).
  const isAnalyzing = scanPhase === 'analyzing';

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Stop camera stream on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Loading step rotation during analysis
  useEffect(() => {
    let interval: any;
    if (isAnalyzing) {
      interval = setInterval(() => {
        setLoadingStepIdx((prev) => (prev + 1) % LOADING_STEPS.length);
      }, 700);
    } else {
      setLoadingStepIdx(0);
    }
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  // The <video> element only exists while isCameraActive is true, so the stream
  // created in startCamera() cannot be attached immediately. Wire it up once the
  // render triggered by setIsCameraActive(true) has mounted the video element.
  useEffect(() => {
    if (isCameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [isCameraActive]);

  const startCamera = async (mode: 'user' | 'environment' = facingMode) => {
    setCameraError(null);
    setErrorMessage(null);
    stopCamera();

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera access is not supported by your browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: mode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsCameraActive(true);
    } catch (err: any) {
      console.warn('Camera error:', err);
      let msg = 'Could not access camera. Please check browser permissions.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        msg = 'Camera permission denied. Please allow camera access in your browser settings or upload a photo instead.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        msg = 'No camera found on this device. Please upload an image file.';
      }
      setCameraError(msg);
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const switchCamera = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    startCamera(nextMode);
  };

  const captureCameraFrame = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    setScannerImage(dataUrl, null);
    stopCamera();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file);
  };

  const openFilePicker = () => {
    if (!fileInputRef.current) return;
    // Reset so picking the same file again still triggers onChange.
    fileInputRef.current.value = '';
    fileInputRef.current.click();
  };

  const processFile = (file: File) => {
    setErrorMessage(null);

    // Validate type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];
    if (!validTypes.includes(file.type) && !file.type.startsWith('image/')) {
      setErrorMessage('Unsupported file format. Please upload a JPG, PNG, or WEBP food photo.');
      return;
    }

    // Validate size (max 12 MB)
    if (file.size > 12 * 1024 * 1024) {
      setErrorMessage('File size exceeds 12 MB limit. Please select a smaller photo.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setScannerImage(reader.result as string, file);
      stopCamera();
    };
    reader.onerror = () => {
      setErrorMessage('Could not read the selected image file. Please try another.');
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleClearImage = () => {
    clearScannerImage();
    setErrorMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Validation only. The request itself lives in the global store so it keeps
  // running (and is never restarted) when the user leaves the scanner page.
  const handleStartAnalysis = () => {
    if (!scannerImage) {
      setErrorMessage('Please select or capture a food photo first.');
      return;
    }

    // Enforce the daily scan credit limit (null = unlimited for Demo Mode).
    if (creditsRemaining === 0) {
      setErrorMessage(
        isPro
          ? "You've reached your daily scan limit. It resets at 12:00 AM IST."
          : "You've reached today's free scan limit. Upgrade to Pro for 500 scans per day."
      );
      return;
    }

    setErrorMessage(null);
    startScanAnalysis();
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 sm:py-6 pb-24">
      {/* Top Bar Navigation */}
      <div className="flex items-center justify-between mb-5">
        <button
          onClick={() => setCurrentRoute('dashboard')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-neutral-900 transition-colors cursor-pointer"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        <div className="flex items-center gap-2">
          {userProfile.is_demo_mode && (
            <span className="text-[11px] text-neutral-600 bg-neutral-100 px-2.5 py-0.5 rounded-full font-medium">
              Demo Simulation Mode
            </span>
          )}
        </div>
      </div>

      <div className="text-center mb-6">
        <h1 className="text-2xl font-black tracking-tight text-neutral-900">
          AI Food Scanner
        </h1>
        <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
          Snap a picture of your plate or upload an image to estimate calories and macros in seconds.
        </p>
      </div>

      {/* Daily scan credits (server-authoritative) */}
      {creditsRemaining !== null && scanLimit !== null && (
        <div
          className={`mb-4 rounded-2xl border px-4 py-3 ${
            creditsRemaining === 0
              ? 'border-amber-200 bg-amber-50'
              : 'border-neutral-200 bg-white'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-800">
              <Sparkles size={14} className={isPro ? 'text-amber-500' : 'text-emerald-600'} />
              {isPro ? 'Pro' : 'Free'} · {creditsRemaining}/{scanLimit} credits remaining
            </span>
            {creditsRemaining === 0 && !isPro && (
              <button
                onClick={() => setCurrentRoute('subscription')}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-950 text-white text-[11px] font-bold hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <Sparkles size={12} className="text-amber-400" />
                Upgrade to Pro
              </button>
            )}
          </div>
          {creditsRemaining === 0 && (
            <p className="text-[11px] text-amber-800 mt-1.5 font-medium">
              {isPro
                ? "You've reached your daily scan limit. It resets at 12:00 AM IST."
                : "You've reached today's free scan limit. Upgrade to Pro for 500 scans per day."}
            </p>
          )}
        </div>
      )}

      {/* Error alert (local validation errors OR a global analysis failure) */}
      {(errorMessage || scanError) && (
        <div className="mb-4 p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5 text-rose-800 text-xs">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">{errorMessage || scanError}</p>
          </div>
          <button
            onClick={() => {
              setErrorMessage(null);
              dismissScanError();
            }}
            className="text-rose-500 hover:text-rose-700"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Non-food / uncertain image notice — no nutrition is ever shown and no
          scan credit is consumed for these results. */}
      {scanNonFood && (
        <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-2xl">
          <div className="flex items-start gap-3">
            <AlertCircle size={18} className="shrink-0 mt-0.5 text-amber-600" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-amber-900">
                {scanNonFood.status === 'uncertain_image'
                  ? "We couldn't clearly identify the food in this image"
                  : 'No food detected in this image'}
              </p>

              {scanNonFood.detected_object && (
                <p className="text-xs text-amber-800 mt-1.5">
                  Detected Object:{' '}
                  <span className="font-semibold">{scanNonFood.detected_object}</span>
                </p>
              )}

              <p className="text-xs text-amber-800 mt-1.5">
                {scanNonFood.warning || 'Please insert a valid food image.'}
              </p>

              <p className="text-xs text-amber-700 mt-2">
                Please upload a clear photo of a real food item to get calorie and macro estimates.
              </p>

              <button
                onClick={openFilePicker}
                className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-950 text-white text-[11px] font-bold hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <Upload size={13} />
                Upload a valid food image
              </button>
            </div>
            <button
              onClick={dismissScanNonFood}
              className="text-amber-500 hover:text-amber-700 shrink-0 cursor-pointer"
              title="Dismiss"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Main Scanner Container */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs relative">
        {/* State 1: Live Camera Stream */}
        {isCameraActive && (
          <div className="relative rounded-2xl overflow-hidden bg-black aspect-4/3 flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="w-full h-full object-cover"
            />
            {/* Viewfinder crosshairs */}
            <div className="absolute inset-8 border-2 border-white/50 rounded-2xl pointer-events-none flex items-center justify-center">
              <div className="w-12 h-12 border-t-2 border-l-2 border-white absolute top-2 left-2 rounded-tl-lg" />
              <div className="w-12 h-12 border-t-2 border-r-2 border-white absolute top-2 right-2 rounded-tr-lg" />
              <div className="w-12 h-12 border-b-2 border-l-2 border-white absolute bottom-2 left-2 rounded-bl-lg" />
              <div className="w-12 h-12 border-b-2 border-r-2 border-white absolute bottom-2 right-2 rounded-br-lg" />
            </div>

            {/* Camera Controls */}
            <div className="absolute bottom-4 inset-x-0 flex items-center justify-around px-6">
              <button
                onClick={stopCamera}
                className="w-11 h-11 rounded-full bg-neutral-900/80 text-white flex items-center justify-center hover:bg-neutral-900 transition-colors"
                title="Cancel Camera"
              >
                <X size={18} />
              </button>

              <button
                onClick={captureCameraFrame}
                className="w-16 h-16 rounded-full bg-white ring-4 ring-white/40 shadow-xl flex items-center justify-center active:scale-95 transition-transform"
                title="Capture Photo"
              >
                <div className="w-12 h-12 rounded-full border-2 border-neutral-900 bg-white" />
              </button>

              <button
                onClick={switchCamera}
                className="w-11 h-11 rounded-full bg-neutral-900/80 text-white flex items-center justify-center hover:bg-neutral-900 transition-colors"
                title="Flip Camera"
              >
                <SwitchCamera size={18} />
              </button>
            </div>
          </div>
        )}

        {/* State 2: Selected Image Preview */}
        {!isCameraActive && scannerImage && (
          <div className="relative rounded-2xl overflow-hidden bg-neutral-100 aspect-4/3 border border-neutral-200">
            <img
              src={scannerImage}
              alt="Food preview"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <button
              onClick={handleClearImage}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-neutral-900/70 hover:bg-neutral-900 text-white flex items-center justify-center transition-colors shadow-xs"
              title="Remove image"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* State 3: Drag & Drop / Upload / Camera Options when no image is selected */}
        {!isCameraActive && !scannerImage && (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className={`rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
              isDragging
                ? 'border-neutral-900 bg-neutral-50 scale-[0.99]'
                : 'border-neutral-200 hover:border-neutral-300 bg-neutral-50/50'
            }`}
          >
            <div className="w-14 h-14 rounded-2xl bg-white border border-neutral-200 shadow-2xs mx-auto flex items-center justify-center text-neutral-800 mb-4">
              <Camera size={26} strokeWidth={1.75} />
            </div>

            <h3 className="text-sm font-bold text-neutral-900">
              Take a photo or upload meal
            </h3>
            <p className="text-xs text-neutral-500 mt-1 max-w-xs mx-auto mb-6">
              Drag and drop an image file here, or choose one of the capture methods below.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={() => startCamera()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors shadow-xs cursor-pointer"
              >
                <Camera size={15} />
                Open Camera
              </button>

              <button
                onClick={openFilePicker}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-neutral-200 text-neutral-800 text-xs font-semibold hover:bg-neutral-50 transition-colors shadow-2xs cursor-pointer"
              >
                <Upload size={15} />
                Upload Image
              </button>
            </div>

            {cameraError && (
              <p className="text-[11px] text-amber-700 bg-amber-50 rounded-lg p-2 mt-4 font-medium">
                {cameraError}
              </p>
            )}
          </div>
        )}

        {/* Hidden file picker: kept mounted at all times so "Choose different
            photo" can reopen it even while an image is already selected. */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Action Button: Analyze Food */}
        {scannerImage && !isCameraActive && (
          <div className="mt-5 space-y-3">
            <button
              onClick={handleStartAnalysis}
              disabled={isAnalyzing}
              className="w-full py-3.5 px-4 rounded-2xl bg-neutral-950 text-white text-sm font-bold hover:bg-neutral-800 active:scale-[0.99] transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw size={18} className="animate-spin text-emerald-400" />
                  <span>{LOADING_STEPS[loadingStepIdx]}</span>
                </>
              ) : (
                <>
                  <Sparkles size={18} className="text-emerald-400" />
                  <span>Analyze Food Nutrition</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-between text-xs text-neutral-500 pt-1">
              <button
                onClick={openFilePicker}
                className="hover:text-neutral-900 transition-colors font-medium cursor-pointer"
              >
                Choose different photo
              </button>
              <button
                onClick={() => startCamera()}
                className="hover:text-neutral-900 transition-colors font-medium cursor-pointer"
              >
                Retake with camera
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
