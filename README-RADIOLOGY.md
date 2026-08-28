# ROA Dental - Agent de Radiologie Temps Réel

L'Agent de Radiologie est un script Node.js autonome conçu pour fonctionner sur le poste de travail connecté au scanner ou à l'appareil de radiologie (généralement sous Windows).

## Installation

1. Assurez-vous d'avoir Node.js installé sur le poste de radiologie.
2. Copiez le fichier `roa-radiology-agent.mjs` sur l'ordinateur.
3. Créez un nouveau dossier pour l'agent et ouvrez un terminal :
   ```bash
   npm init -y
   npm install chokidar node-fetch form-data
   ```

## Configuration

Vous pouvez configurer l'agent via des variables d'environnement.

* `WATCH_FOLDER` : Le dossier où l'appareil dépose automatiquement les clichés (Ex: `C:\ROA\Radiology\Incoming`)
* `ROA_API_URL` : L'URL de votre serveur ROA Dental (Ex: `https://votre-domaine.com/api/radiology/upload`)

## Lancement

```bash
WATCH_FOLDER="C:\\Dossier\\Scanner" ROA_API_URL="http://ip-du-serveur:3000/api/radiology/upload" node roa-radiology-agent.mjs
```

## Fonctionnement

1. Le technicien effectue le scanner.
2. Le logiciel du scanner sauvegarde le fichier DICOM/JPG dans le `WATCH_FOLDER`.
3. L'agent détecte la fin de l'écriture du fichier (`awaitWriteFinish`).
4. L'agent envoie le fichier de manière sécurisée vers ROA Dental.
5. Si le succès est confirmé, le fichier est déplacé dans un sous-dossier `Completed`.
6. Le médecin voit immédiatement le cliché apparaître sur sa session dans ROA Dental.
