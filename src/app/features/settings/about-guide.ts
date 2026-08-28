import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-about-guide',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <div class="p-6 bg-white rounded-xl shadow-md">
      <h2 class="text-xl font-bold mb-4 flex items-center gap-2">
        <mat-icon>help_outline</mat-icon> Guide d'installation du Scanner
      </h2>
      <ol class="list-decimal list-inside space-y-4 text-sm">
        <li>Téléchargez et installez <strong>Node.js</strong> sur l'ordinateur du scanner.</li>
        <li>Dans la console Firebase, générez une <strong>clé de compte de service</strong> (.json).</li>
        <li>Placez le fichier dans <code>C:\\RoaDental\\Agent\\serviceAccountKey.json</code>.</li>
        <li>Enregistrez le script compagnon (fourni par votre administrateur) dans <code>C:\\RoaDental\\Agent\\scanner-agent.js</code>.</li>
        <li>Ouvrez un terminal dans ce dossier et exécutez :
          <pre class="bg-slate-100 p-2 rounded mt-2">npm install firebase-admin chokidar
node scanner-agent.js</pre>
        </li>
      </ol>
    </div>
  `
})
export class AboutGuide {}
