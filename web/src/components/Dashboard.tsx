import React, { useEffect, useState, useRef } from 'react';
import { Activity, Thermometer, Droplets, Droplet, Bug, Camera, Settings, RefreshCw, Play, Pause, Square, Home, Video } from 'lucide-react';

export default function Dashboard() {
  const [overview, setOverview] = useState<any>({});
  const [plants, setPlants] = useState<any[]>([]);
  const [health, setHealth] = useState<any>({});
  const [mission, setMission] = useState<any>(null);
  
  const [useWebcam, setUseWebcam] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectionIntervalRef = useRef<any>(null);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000); // Polling fallback

    // SSE
    const sse = new EventSource('/api/stream/events');
    sse.onmessage = (e) => {
      try {
        const payload = JSON.parse(e.data);
        if (payload.type === 'telemetry') {
          // Update overview partially
          setOverview((prev: any) => ({ ...prev, ...payload.data }));
        }
      } catch (err) {}
    };

    return () => {
      clearInterval(interval);
      sse.close();
    };
  }, []);

  const fetchData = async () => {
    try {
      const [ovRes, plRes, hlRes, mRes] = await Promise.all([
        fetch('/api/overview').then(r => r.json()),
        fetch('/api/plants').then(r => r.json()),
        fetch('/api/health').then(r => r.json()),
        fetch('/api/mission').then(r => r.json())
      ]);
      setOverview(ovRes);
      setPlants(plRes);
      setHealth(hlRes);
      setMission(mRes);
    } catch (e) {
      console.error('Failed to fetch data', e);
    }
  };

  const startMission = async () => {
    await fetch('/api/mission/start', { method: 'POST' });
    fetchData();
  };

  const pauseMission = async () => {
    await fetch('/api/mission/pause', { method: 'POST' });
    fetchData();
  };

  const resumeMission = async () => {
    await fetch('/api/mission/resume', { method: 'POST' });
    fetchData();
  };

  const returnHome = async () => {
    await fetch('/api/mission/return-home', { method: 'POST' });
    fetchData();
  };

  const toggleWebcam = async () => {
    if (useWebcam) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
      setUseWebcam(false);
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setUseWebcam(true);
        detectionIntervalRef.current = setInterval(processFrame, 2000);
      } catch (err) {
        console.error("Error accessing webcam", err);
        alert("Tidak dapat mengakses Webcam");
      }
    }
  };

  const processFrame = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    if (video.videoWidth === 0) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const offscreen = document.createElement('canvas');
    offscreen.width = video.videoWidth;
    offscreen.height = video.videoHeight;
    const offCtx = offscreen.getContext('2d');
    if (!offCtx) return;
    
    offCtx.drawImage(video, 0, 0, offscreen.width, offscreen.height);
    
    offscreen.toBlob(async (blob) => {
      if (!blob) return;
      const formData = new FormData();
      formData.append('file', blob, 'webcam.jpg');
      
      try {
        const res = await fetch('/api/camera/detect', {
          method: 'POST',
          body: formData
        });
        const result = await res.json();
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (result.success && result.detected && result.boxes) {
          result.boxes.forEach((b: any) => {
            const [x1, y1, x2, y2] = b.box;
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 4;
            ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
            
            ctx.fillStyle = '#ef4444';
            ctx.font = 'bold 20px sans-serif';
            ctx.fillText(`${b.label.toUpperCase()} ${(b.confidence * 100).toFixed(0)}%`, x1, y1 > 24 ? y1 - 8 : y1 + 24);
          });
        }
      } catch (err) {
        console.error("Detection error", err);
      }
    }, 'image/jpeg', 0.8);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-green-600 to-emerald-400">
            Ringkasan Sistem
          </h2>
          <p className="text-gray-500 text-sm mt-1">Status real-time dari WoodGuard 2.0</p>
        </div>
        <div className="flex gap-3 text-sm">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border shadow-sm transition-colors ${health.robot === 'online' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
            <span className="relative flex h-2.5 w-2.5">
              {health.robot === 'online' && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>}
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${health.robot === 'online' ? 'bg-green-500' : 'bg-red-500'}`}></span>
            </span>
            Robot: {health.robot || 'offline'}
          </div>
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border shadow-sm transition-colors ${health.camera === 'online' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
             <span className="relative flex h-2.5 w-2.5">
              {health.camera === 'online' && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>}
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${health.camera === 'online' ? 'bg-green-500' : 'bg-red-500'}`}></span>
            </span>
            Kamera: {health.camera || 'offline'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white/80 backdrop-blur-md p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 flex items-center gap-5 group">
          <div className="p-3.5 bg-gradient-to-br from-orange-100 to-orange-50 text-orange-600 rounded-xl group-hover:scale-110 transition-transform">
            <Thermometer size={26} />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Suhu Udara</p>
            <p className="text-3xl font-bold text-gray-900">{overview.temp_c ? `${overview.temp_c.toFixed(1)}°C` : '--'}</p>
          </div>
        </div>
        
        <div className="bg-white/80 backdrop-blur-md p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 flex items-center gap-5 group">
          <div className="p-3.5 bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600 rounded-xl group-hover:scale-110 transition-transform">
            <Droplets size={26} />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Kelembapan Udara</p>
            <p className="text-3xl font-bold text-gray-900">{overview.air_humidity_pct ? `${overview.air_humidity_pct}%` : '--'}</p>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-md p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 flex items-center gap-5 group">
          <div className="p-3.5 bg-gradient-to-br from-emerald-100 to-emerald-50 text-emerald-600 rounded-xl group-hover:scale-110 transition-transform">
            <Droplet size={26} />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Kelembapan Tanah</p>
            <p className="text-3xl font-bold text-gray-900">{overview.soil_pct ? `${overview.soil_pct.toFixed(0)}%` : '--'}</p>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-md p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 flex items-center gap-5 group">
          <div className={`p-3.5 rounded-xl group-hover:scale-110 transition-transform ${overview.pest_active ? 'bg-gradient-to-br from-red-100 to-red-50 text-red-600' : 'bg-gradient-to-br from-gray-100 to-gray-50 text-gray-600'}`}>
            <Bug size={26} />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Status Hama</p>
            <p className={`text-3xl font-bold ${overview.pest_active ? 'text-red-600 animate-pulse' : 'text-gray-900'}`}>{overview.pest_active ? 'Terdeteksi' : 'Aman'}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white/90 backdrop-blur-md p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col h-full">
          <h3 className="text-lg font-bold mb-5 flex items-center gap-2 text-gray-800">
            <Activity size={22} className="text-emerald-500" />
            Kontrol Misi
          </h3>
          <div className="bg-gray-50/80 rounded-xl p-5 mb-6 border border-gray-100 flex-1">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-gray-500">Status Saat Ini</span>
              <span className="px-3 py-1 bg-white border rounded-full text-xs font-semibold text-gray-700 shadow-sm uppercase tracking-wide">
                {mission?.state || 'Tidak Aktif'}
              </span>
            </div>
            {mission ? (
              <div className="mt-4">
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="text-gray-600 font-medium">Progres Patroli</span>
                  <span className="text-gray-900 font-bold">{mission.stations_done} / {mission.stations_total} tanaman</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5 mt-2 overflow-hidden">
                  <div className="bg-gradient-to-r from-emerald-400 to-green-500 h-2.5 rounded-full transition-all duration-500" style={{ width: `${(mission.stations_done / mission.stations_total) * 100}%` }}></div>
                </div>
              </div>
            ) : (
              <div className="mt-4 flex items-center justify-center h-20 text-gray-400 text-sm">
                Menunggu perintah dari operator...
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            {!mission ? (
              <button onClick={startMission} className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-xl font-medium hover:from-emerald-600 hover:to-green-700 shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5">
                <Play size={20} /> Mulai Patroli Otomatis
              </button>
            ) : (
              <>
                {mission.state === 'running' || mission.state === 'starting' ? (
                  <button onClick={pauseMission} className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-amber-400 to-orange-500 text-white rounded-xl font-medium hover:from-amber-500 hover:to-orange-600 shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5">
                    <Pause size={20} /> Jeda Misi
                  </button>
                ) : (
                  <button onClick={resumeMission} className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-xl font-medium hover:from-emerald-600 hover:to-green-700 shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5">
                    <Play size={20} /> Lanjutkan Misi
                  </button>
                )}
                <button onClick={returnHome} className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-gray-600 to-slate-700 text-white rounded-xl font-medium hover:from-gray-700 hover:to-slate-800 shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5">
                  <Home size={20} /> Kembali ke Pangkalan
                </button>
              </>
            )}
          </div>
        </div>

        <div className="bg-white/90 backdrop-blur-md p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col h-full max-h-[450px]">
          <h3 className="text-lg font-bold mb-5 flex items-center gap-2 text-gray-800">
            Status Tanaman
          </h3>
          <div className="space-y-3 overflow-y-auto pr-2 custom-scrollbar">
            {plants.map(plant => (
              <div key={plant.id} className="flex justify-between items-center p-4 border border-gray-100 bg-gray-50/50 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shadow-sm">
                    {plant.code}
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">{plant.name}</p>
                    <p className="text-xs font-medium text-gray-500 mt-0.5">{plant.state?.status}</p>
                  </div>
                </div>
                <div className="text-right flex flex-col items-end gap-1">
                  <div className="flex gap-1.5">
                    {plant.state?.pest_detected && (
                      <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded text-[10px] font-bold uppercase tracking-wider">Hama!</span>
                    )}
                    {plant.state?.soil_low && (
                      <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded text-[10px] font-bold uppercase tracking-wider">Kering</span>
                    )}
                    {!plant.state?.pest_detected && !plant.state?.soil_low && plant.state?.status !== 'Belum diperiksa' && (
                      <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-[10px] font-bold uppercase tracking-wider">Optimal</span>
                    )}
                  </div>
                  <span className="text-xs text-gray-400 font-medium">
                    {plant.state?.last_reading_at ? new Date(plant.state.last_reading_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Belum dicek'}
                  </span>
                </div>
              </div>
            ))}
            {plants.length === 0 && (
              <div className="text-center p-8 text-gray-400">
                Data tanaman tidak tersedia
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white/90 backdrop-blur-md p-6 rounded-2xl shadow-sm border border-gray-100 mt-8">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold flex items-center gap-2 text-gray-800">
            <Camera size={22} className="text-blue-500" />
            Kamera Live & Deteksi AI
          </h3>
          <button 
            onClick={toggleWebcam}
            className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors ${useWebcam ? 'bg-red-100 text-red-600 hover:bg-red-200' : 'bg-blue-100 text-blue-600 hover:bg-blue-200'}`}
          >
            <Video size={16} />
            {useWebcam ? 'Matikan Webcam' : 'Gunakan Webcam'}
          </button>
        </div>
        
        <div className="aspect-video bg-black rounded-xl overflow-hidden relative shadow-inner flex items-center justify-center">
          <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-contain ${useWebcam ? 'block' : 'hidden'}`}></video>
          <canvas ref={canvasRef} className={`absolute top-0 left-0 w-full h-full object-contain pointer-events-none ${useWebcam ? 'block' : 'hidden'}`}></canvas>

          {!useWebcam && (
             health.camera === 'online' ? (
              <img src="/api/camera/stream" alt="Live Camera Feed" className="w-full h-full object-contain" />
            ) : (
              <div className="text-gray-500 flex flex-col items-center">
                <Camera size={48} className="mb-2 opacity-50" />
                <p>Kamera ESP32 Offline. Klik "Gunakan Webcam" untuk uji coba AI.</p>
              </div>
            )
          )}

          {overview.pest_active && (
             <div className="absolute top-4 right-4 bg-red-600/90 backdrop-blur text-white px-4 py-2 rounded-full font-bold flex items-center gap-2 animate-pulse shadow-lg">
               <Bug size={20} />
               HAMA TERDETEKSI!
             </div>
          )}
        </div>
      </div>
    </div>
  );
}
