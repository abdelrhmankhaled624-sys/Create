import express from "express";

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
// السيرفر هيقرأ المفتاح بأمان من متغيرات البيئة في الاستضافة
const REPLICATE_TOKEN = process.env.REPLICATE_API_TOKEN || "";
const MODEL_VERSION = "10931206-ad01-443b-853b-e0f6f7535b44";

const HTML_PAGE = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AI Video Generator | صانع الفيديو بالذكاء الاصطناعي</title>
  <style>
    :root {
      --bg: #090d1a;
      --card: #12192c;
      --primary: #8b5cf6;
      --accent: #10b981;
      --text: #f8fafc;
      --text-muted: #94a3b8;
      --border: #22314f;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }
    body { background: var(--bg); color: var(--text); padding: 16px; line-height: 1.6; }
    .app-container { max-width: 650px; margin: 0 auto; padding-bottom: 50px; }
    header, .card, .loading-box, .result-box {
      background: var(--card); border: 1px solid var(--border); border-radius: 16px; padding: 18px; margin-bottom: 16px;
    }
    header { display: flex; justify-content: space-between; align-items: center; }
    .brand h1 { font-size: 1.2rem; }
    .brand p, label { font-size: 0.82rem; color: var(--text-muted); }
    .badge {
      background: rgba(139, 92, 246, 0.15); color: #a78bfa; padding: 4px 10px;
      border-radius: 20px; font-size: 0.75rem; font-weight: bold; border: 1px solid rgba(139, 92, 246, 0.3);
    }
    .card-title { font-size: 1rem; font-weight: 700; margin-bottom: 12px; }
    .form-group { margin-bottom: 14px; }
    label { display: block; margin-bottom: 6px; font-weight: 600; }
    textarea, select {
      width: 100%; background: #080e1b; border: 1px solid var(--border);
      border-radius: 10px; color: var(--text); padding: 12px; font-size: 0.9rem; outline: none;
    }
    textarea { height: 120px; resize: vertical; }
    .btn-generate {
      width: 100%; background: linear-gradient(135deg, var(--primary), #6366f1); color: #fff;
      border: none; padding: 14px; border-radius: 10px; font-weight: bold; font-size: 1rem; cursor: pointer;
    }
    .btn-generate:disabled { background: #4b5563; cursor: not-allowed; }
    .loading-box, .result-box { display: none; text-align: center; }
    .spinner {
      width: 42px; height: 42px; border: 4px solid rgba(255,255,255,0.1);
      border-top-color: var(--primary); border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 12px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .video-wrapper { width: 100%; aspect-ratio: 16 / 9; border-radius: 10px; overflow: hidden; background: #000; }
    video { width: 100%; height: 100%; object-fit: cover; }
    .btn-download {
      display: block; text-align: center; background: var(--accent); color: #fff;
      text-decoration: none; padding: 12px; border-radius: 10px; font-weight: bold; margin-top: 12px;
    }
    .api-warning {
      display: none; background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.3);
      color: #fca5a5; padding: 12px; border-radius: 10px; font-size: 0.85rem; margin-bottom: 14px;
    }
  </style>
</head>
<body>
  <div class="app-container">
    <header>
      <div class="brand">
        <h1>🎬 مولد الفيديو بالذكاء الاصطناعي</h1>
        <p>يعمل عبر خادم خلفي لتفادي حظر CORS وحماية المفتاح</p>
      </div>
      <span class="badge">Backend</span>
    </header>

    <div class="card" id="inputCard">
      <div class="card-title">✍️ اكتب الاسكريبت المراد تحويله لفيديو</div>
      <div class="form-group">
        <label for="scriptText">صف المشهد أو اكتب السيناريو:</label>
        <textarea id="scriptText" placeholder="مثال: رائد فضاء يقف على حافة قمر متوهج..."></textarea>
      </div>
      <div class="form-group">
        <label for="aspectRatio">أبعاد الفيديو:</label>
        <select id="aspectRatio">
          <option value="16:9">أفقي 16:9 (يوتيوب / أفلام)</option>
          <option value="9:16">عمودي 9:16 (تيك توك / ريلز)</option>
        </select>
      </div>
      <button class="btn-generate" id="genBtn" onclick="generateVideo()">✨ توليد فيديو حقيقي بالذكاء الاصطناعي</button>
    </div>

    <div class="api-warning" id="apiWarning"></div>

    <div class="loading-box" id="loadingBox">
      <div class="spinner"></div>
      <h3 id="loadingStatus">جاري إرسال الطلب إلى الخادم...</h3>
      <p id="loadingSubText" style="font-size: 0.8rem; color: var(--text-muted); margin-top: 6px;">قد يستغرق التوليد من 30 ثانية إلى دقيقة...</p>
    </div>

    <div class="result-box" id="resultBox">
      <div class="card-title">🎉 الفيديو الناتج من الذكاء الاصطناعي</div>
      <div class="video-wrapper">
        <video id="outputVideo" controls autoplay loop></video>
      </div>
      <a id="downloadLink" href="#" download="ai-video.mp4" class="btn-download">📥 تحميل الفيديو النهائي</a>
    </div>
  </div>

  <script>
    async function generateVideo() {
      const script = document.getElementById("scriptText").value.trim();
      const ratio = document.getElementById("aspectRatio").value;
      const warningBox = document.getElementById("apiWarning");
      const genBtn = document.getElementById("genBtn");
      const loadingBox = document.getElementById("loadingBox");
      const loadingStatus = document.getElementById("loadingStatus");
      const loadingSubText = document.getElementById("loadingSubText");
      const resultBox = document.getElementById("resultBox");
      const outputVideo = document.getElementById("outputVideo");
      const downloadLink = document.getElementById("downloadLink");

      warningBox.style.display = "none";
      if (!script) {
        warningBox.textContent = "⚠️ يرجى كتابة اسكريبت أو وصف للمشهد!";
        warningBox.style.display = "block";
        return;
      }

      genBtn.disabled = true;
      loadingBox.style.display = "block";
      resultBox.style.display = "none";

      try {
        loadingStatus.textContent = "جاري إرسال الطلب إلى الخادم...";
        const res = await fetch("/api/predictions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: script, aspect_ratio: ratio })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || data.error || "فشل الاتصال بالخادم.");

        let prediction = data;
        loadingStatus.textContent = "الخوادم تقوم بتوليد الإطارات وتحريك المشهد...";
        while (prediction.status !== "succeeded" && prediction.status !== "failed" && prediction.status !== "canceled") {
          await new Promise((r) => setTimeout(r, 4000));
          const checkRes = await fetch("/api/predictions/" + encodeURIComponent(prediction.id));
          prediction = await checkRes.json();
          if (!checkRes.ok) throw new Error(prediction.detail || prediction.error || "فشل متابعة الحالة.");
          loadingSubText.textContent = "الحالة الحالية: " + prediction.status;
        }

        if (prediction.status === "succeeded" && prediction.output) {
          const videoUrl = Array.isArray(prediction.output) ? prediction.output[0] : prediction.output;
          outputVideo.src = videoUrl;
          downloadLink.href = videoUrl;
          loadingBox.style.display = "none";
          resultBox.style.display = "block";
          outputVideo.play().catch(() => {});
        } else {
          throw new Error(prediction.error || "فشل توليد الفيديو.");
        }
      } catch (error) {
        warningBox.textContent = "❌ خطأ: " + error.message;
        warningBox.style.display = "block";
        loadingBox.style.display = "none";
      } finally {
        genBtn.disabled = false;
      }
    }
  </script>
</body>
</html>`;

app.get("/", (req, res) => {
  res.type("html").send(HTML_PAGE);
});

app.post("/api/predictions", async (req, res) => {
  try {
    if (!REPLICATE_TOKEN) {
      return res.status(500).json({ error: "REPLICATE_API_TOKEN غير مضبوط في متغيرات البيئة" });
    }
    const { prompt, aspect_ratio } = req.body || {};
    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "prompt مطلوب" });
    }
    const upstream = await fetch("https://api.replicate.com/v1/predictions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${REPLICATE_TOKEN}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        version: MODEL_VERSION,
        input: { prompt, aspect_ratio: aspect_ratio || "16:9", duration: 4 }
      })
    });
    const data = await upstream.json();
    return res.status(upstream.status).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message || "خطأ في الاتصال بـ Replicate" });
  }
});

app.get("/api/predictions/:id", async (req, res) => {
  try {
    if (!REPLICATE_TOKEN) {
      return res.status(500).json({ error: "REPLICATE_API_TOKEN غير مضبوط في متغيرات البيئة" });
    }
    const upstream = await fetch(
      `https://api.replicate.com/v1/predictions/${encodeURIComponent(req.params.id)}`,
      { headers: { Authorization: `Bearer ${REPLICATE_TOKEN}` } }
    );
    const data = await upstream.json();
    return res.status(upstream.status).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message || "خطأ في متابعة الحالة" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
