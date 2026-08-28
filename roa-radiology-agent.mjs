import fs from 'fs';
import path from 'path';
import chokidar from 'chokidar';
import FormData from 'form-data';
import fetch from 'node-fetch';

// Configuration (To be adapted by the clinic)
const WATCH_FOLDER = process.env.WATCH_FOLDER || 'C:\\ROA\\Radiology\\Incoming';
const ROA_API_URL = process.env.ROA_API_URL || 'http://localhost:3000/api/radiology/upload';

console.log(`[ROA Radiology Agent] Démarrage...`);
console.log(`[ROA Radiology Agent] Dossier surveillé : ${WATCH_FOLDER}`);
console.log(`[ROA Radiology Agent] URL ROA Dental : ${ROA_API_URL}`);

// Ensure the folder exists
if (!fs.existsSync(WATCH_FOLDER)) {
  console.log(`[ROA Radiology Agent] Création du dossier ${WATCH_FOLDER}`);
  fs.mkdirSync(WATCH_FOLDER, { recursive: true });
}

// Watcher instance
const watcher = chokidar.watch(WATCH_FOLDER, {
  ignored: /(^|[\/\\])\../, // ignore dotfiles
  persistent: true,
  awaitWriteFinish: {
    stabilityThreshold: 2000,
    pollInterval: 100
  }
});

// Event listeners
watcher
  .on('add', async (filePath) => {
    console.log(`[Watcher] Nouveau fichier détecté : ${filePath}`);
    await processFile(filePath);
  })
  .on('error', error => console.log(`[Watcher] Erreur: ${error}`));

async function processFile(filePath) {
  try {
    const fileName = path.basename(filePath);
    console.log(`[Process] Préparation de l'envoi pour : ${fileName}`);
    
    // Read the file
    const fileStream = fs.createReadStream(filePath);
    
    // Prepare the form data
    const form = new FormData();
    form.append('file', fileStream);
    
    // Send to ROA Dental Backend
    const response = await fetch(ROA_API_URL, {
      method: 'POST',
      body: form
    });
    
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Erreur serveur ${response.status}: ${errText}`);
    }
    
    const result = await response.json();
    console.log(`[Process] Succès: ${result.message}`);
    
    // Optionnel: Déplacer le fichier dans un dossier 'Completed'
    const completedFolder = path.join(WATCH_FOLDER, 'Completed');
    if (!fs.existsSync(completedFolder)) {
      fs.mkdirSync(completedFolder);
    }
    const newPath = path.join(completedFolder, fileName);
    fs.renameSync(filePath, newPath);
    console.log(`[Process] Fichier archivé dans : ${newPath}`);
    
  } catch (error) {
    console.error(`[Process] Échec du traitement de ${filePath}:`, error.message);
  }
}
