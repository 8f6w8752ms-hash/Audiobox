
const express = require("express");
const multer = require("multer");
const ffmpeg = require("ffmpeg-static");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

const uploadDir = "/tmp/audiobox-uploads";
const outputDir = "/tmp/audiobox-output";

fs.mkdirSync(uploadDir, { recursive: true });
fs.mkdirSync(outputDir, { recursive: true });

app.use(express.static("public"));

const allowed = [
  ".wav", ".m4a", ".aac", ".flac",
  ".ogg", ".aiff", ".mp3"
];

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 100 * 1024 * 1024 }
});

app.get("/api/status", (req, res) => {
  res.json({ status: "online" });
});

app.post("/api/convert", upload.single("audio"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Fichier manquant." });
  }

  const extension = path.extname(req.file.originalname).toLowerCase();

  if (!allowed.includes(extension)) {
    fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: "Format non autorisé." });
  }

  const quality = ["128", "192", "320"].includes(req.body.quality)
    ? req.body.quality
    : "192";

  const id = crypto.randomUUID();
  const output = path.join(outputDir, id + ".mp3");

  const process = spawn(ffmpeg, [
    "-y",
    "-i", req.file.path,
    "-vn",
    "-codec:a", "libmp3lame",
    "-b:a", quality + "k",
    output
  ]);

  let finished = false;

  function cleanup() {
    fs.unlink(req.file.path, () => {});
    fs.unlink(output, () => {});
  }

  process.on("error", () => {
    if (finished) return;
    finished = true;
    cleanup();

    if (!res.headersSent) {
      res.status(500).json({ error: "Erreur du moteur audio." });
    }
  });

  process.on("close", code => {
    if (finished) return;
    finished = true;

    fs.unlink(req.file.path, () => {});

    if (code !== 0 || !fs.existsSync(output)) {
      cleanup();
      return res.status(500).json({
        error: "La conversion a échoué."
      });
    }

    res.download(output, "AudioBox.mp3", () => {
      fs.unlink(output, () => {});
    });
  });

  res.on("close", () => {
    if (!res.writableEnded) {
      process.kill();
      cleanup();
    }
  });
});

app.listen(PORT, () => {
  console.log("AudioBox disponible sur le port " + PORT);
});
