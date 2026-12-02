
const form = document.getElementById("convertForm");
const input = document.getElementById("audioFile");
const uploadArea = document.getElementById("uploadArea");
const uploadTitle = document.getElementById("uploadTitle");
const uploadDescription = document.getElementById("uploadDescription");
const fileInfo = document.getElementById("fileInfo");
const fileName = document.getElementById("fileName");
const fileSize = document.getElementById("fileSize");
const removeFile = document.getElementById("removeFile");
const button = document.getElementById("convertButton");
const message = document.getElementById("message");
const progress = document.getElementById("progressContainer");

let selectedFile = null;

function showMessage(text, type) {
  message.hidden = false;
  message.className = "message " + type;
  message.textContent = text;
}

function formatSize(bytes) {
  return (bytes / (1024 * 1024)).toFixed(2) + " Mo";
}

input.addEventListener("change", () => {
  selectedFile = input.files[0];

  if (!selectedFile) return;

  if (selectedFile.size > 100 * 1024 * 1024) {
    showMessage("Fichier trop volumineux (100 Mo maximum).", "error");
    input.value = "";
    selectedFile = null;
    return;
  }

  fileName.textContent = selectedFile.name;
  fileSize.textContent = formatSize(selectedFile.size);

  fileInfo.hidden = false;
  uploadArea.hidden = true;
  message.hidden = true;
});

removeFile.addEventListener("click", () => {
  selectedFile = null;
  input.value = "";
  fileInfo.hidden = true;
  uploadArea.hidden = false;
  message.hidden = true;
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!selectedFile) {
    showMessage("Veuillez sélectionner un fichier audio.", "error");
    return;
  }

  const data = new FormData();
  data.append("audio", selectedFile);
  data.append("quality", document.getElementById("quality").value);

  button.disabled = true;
  button.textContent = "Conversion en cours...";
  progress.hidden = false;
  message.hidden = true;

  try {
    const response = await fetch("/api/convert", {
      method: "POST",
      body: data
    });

    if (!response.ok) {
      const result = await response.json();
      throw new Error(result.error || "Erreur de conversion.");
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "AudioBox.mp3";
    link.click();

    URL.revokeObjectURL(url);

    showMessage("Votre fichier MP3 est prêt !", "success");

  } catch (error) {
    showMessage(error.message, "error");

  } finally {
    button.disabled = false;
    button.innerHTML = 'Convertir en MP3 <span>→</span>';
    progress.hidden = true;
  }
});
