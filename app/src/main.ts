import './styles/base.css';
import { demarrer } from './app';
import { creerStockage, demanderPersistance } from './donnees/stockage';
import { enregistrerServiceWorker } from './mise-a-jour';

void demanderPersistance();
enregistrerServiceWorker();

demarrer(document.getElementById('app')!, creerStockage(localStorage));
